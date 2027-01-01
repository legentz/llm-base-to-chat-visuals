<script lang="ts" module>
	export interface SceneRow {
		id: string;
		name: string;
		/** Small grey bar under the name, 0 to 1 (e.g. the length of an answer). */
		bar?: number;
		mark?: 'won' | 'lost';
		/** Keep this row in the background even when the rows are lit. */
		dim?: boolean;
		color?: string;
	}
	export interface Dot {
		key: number;
		row: number;
		delay: number;
	}
	/** What a chapter needs to draw its own column next to the rows. */
	export interface Geometry {
		W: number;
		H: number;
		wide: boolean;
		top: number;
		rowH: number;
		/** Centre of each row. */
		ys: number[];
		/** Free area right of the rows. */
		x0: number;
		x1: number;
		/** Centre and lower edge of the model block. */
		modelX: number;
		modelBottom: number;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fan, spring } from '#lib/math/ribbon.js';
	import { pct } from '#lib/format.js';

	/**
	 * The picture most chapters share: a model and what it may say next, with ribbons as wide as the
	 * probabilities. It never changes layout; the steps of a tour light parts of it and move them.
	 */
	let {
		model,
		rows,
		p,
		heads,
		label,
		litModel = true,
		litRows = true,
		badges = true,
		mono = false,
		rowH = 50,
		split = [0.28, 0.565],
		rightNarrow = 104,
		distance = 0,
		moved = false,
		leash = false,
		dots = [],
		values,
		selected = $bindable(-1),
		clickable = true,
		onarrive,
		W = $bindable(820),
		right,
		keys
	}: {
		model: { name: string; short?: string; color: string };
		rows: readonly SceneRow[];
		p: readonly number[];
		heads: readonly [string, string];
		label: string;
		litModel?: boolean;
		litRows?: boolean;
		badges?: boolean;
		/** Row names are tokens. */
		mono?: boolean;
		rowH?: number;
		/** Left and right edge of the rows, as shares of the width (wide layout). */
		split?: readonly [number, number];
		/** Width kept for the chapter's column on a phone. */
		rightNarrow?: number;
		/** How far the model has moved from its start; 2 is the bottom of the scene. */
		distance?: number;
		moved?: boolean;
		leash?: boolean;
		dots?: readonly Dot[];
		/** Text shown instead of the percentage. */
		values?: readonly string[];
		selected?: number;
		clickable?: boolean;
		onarrive?: (d: Dot) => void;
		/** Width of the scene in pixels: bind it to move the chapter's column elsewhere on a phone. */
		W?: number;
		right?: Snippet<[Geometry]>;
		/** Extra entries of the legend. */
		keys?: Snippet;
	} = $props();

	const wide = $derived(W >= 640);
	const TOP = 34;
	const rh = $derived(wide ? rowH : Math.min(rowH, 42));
	const H = $derived(TOP + rh * rows.length + (wide ? 26 : 6));
	const ys = $derived(rows.map((_, i) => TOP + (i + 0.5) * rh));
	const L = $derived(
		wide
			? { m0: 6, m1: 104, a0: split[0] * W, a1: split[1] * W }
			: { m0: 0, m1: 58, a0: 98, a1: W - (right ? rightNarrow : 0) }
	);
	const total = $derived(Math.min(wide ? 136 : 104, rh * rows.length - 50));
	const boxH = $derived(total + 28);
	const homeTop = TOP + 4;
	const travel = $derived(Math.max(0, H - (wide ? 30 : 8) - boxH - homeTop));
	const top = $derived(homeTop + Math.min(1, distance / 2) * travel);
	const mx = $derived((L.m0 + L.m1) / 2);
	const ribbons = $derived(
		fan(
			p,
			{ x: L.m1, cy: top + boxH / 2, total },
			{ x: L.a0 - 8, ys, maxEnd: rh * (wide ? 0.8 : 0.72) }
		)
	);
	const geo: Geometry = $derived({
		W,
		H,
		wide,
		top: TOP,
		rowH: rh,
		ys,
		x0: L.a1,
		x1: W,
		modelX: mx,
		modelBottom: top + boxH
	});
	const indent = $derived(badges ? 29 : 8);
	const named = $derived(wide || L.a1 - L.a0 > 170);
	const pick = (i: number) => clickable && (selected = i);
</script>

<div class="wrap" bind:clientWidth={W} style:--mc={model.color}>
	<svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={label}>
		<text x={mx} y="16" text-anchor="middle" class="head" class:on={litModel}>{heads[0]}</text>
		<text x={L.a0} y="16" class="head" class:on={litRows}>{heads[1]}</text>

		<g class="ghost" class:show={moved}>
			<rect x={L.m0} y={homeTop} width={L.m1 - L.m0} height={boxH} rx="12" />
			{#if top - homeTop > 20}
				<text x={mx} y={homeTop + 15} text-anchor="middle">start</text>
			{/if}
		</g>
		{#if leash}
			<path class="leash" d={spring(mx, homeTop + 20, Math.max(homeTop + 20, top))} />
		{/if}

		<g class="part" class:on={litModel || litRows}>
			{#each ribbons as r, i (i)}
				<path
					d={r.d}
					class="ribbon"
					class:dim={rows[i].dim}
					class:sel={i === selected}
					style:--rc={rows[i].color}
				/>
			{/each}
			{#each dots as d (d.key)}
				<circle
					r="4.5"
					class="dot"
					style:offset-path={`path('${ribbons[d.row].mid}')`}
					style:animation-delay={`${d.delay}ms`}
					onanimationend={() => onarrive?.(d)}
				/>
			{/each}
		</g>
		<g class="part" class:on={litModel}>
			<rect class="model" x={L.m0} y={top} width={L.m1 - L.m0} height={boxH} rx="12" />
			<text class="mname" x={mx} y={top + boxH / 2 + 5} text-anchor="middle"
				>{wide ? model.name : (model.short ?? 'Model')}</text
			>
		</g>

		{#each rows as c, i (i)}
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<g
				class="part row {c.mark ?? ''}"
				class:on={litRows && !c.dim}
				class:sel={i === selected}
				class:clickable
				role={clickable ? 'button' : 'img'}
				tabindex={clickable ? 0 : undefined}
				aria-label={`${badges ? c.id + ', ' : ''}${c.name}: ${values?.[i] ?? pct(p[i])}`}
				aria-pressed={clickable ? i === selected : undefined}
				onclick={() => pick(i)}
				onkeydown={(e) => {
					if (clickable && (e.key === 'Enter' || e.key === ' ')) {
						e.preventDefault();
						pick(i);
					}
				}}
			>
				{#if c.name || badges}
					{@const y = ys[i] + (c.bar === undefined ? 7 : 0)}
					<rect
						class="hit"
						x={L.a0 - 6}
						y={ys[i] - rh / 2 + 2}
						width={L.a1 - L.a0 + 6}
						height={rh - 4}
						rx="8"
					/>
					{#if badges}
						<circle cx={L.a0 + 11} cy={y - 7} r="10" class="badge" />
						<text x={L.a0 + 11} y={y - 3} text-anchor="middle" class="letter">{c.id}</text>
					{/if}
					{#if named || !badges}
						<text x={L.a0 + indent} y={y - 2.5} class="name" class:mono>{c.name}</text>
					{/if}
					<text x={L.a1 - 8} y={y - 2.5} text-anchor="end" class="prob"
						>{values?.[i] ?? pct(p[i], 0)}</text
					>
					{#if c.bar !== undefined}
						<rect
							x={L.a0 + indent}
							y={ys[i] + 9}
							width={Math.max(3, c.bar * (L.a1 - L.a0 - indent - 8))}
							height="4"
							rx="2"
							class="bar"
						/>
					{/if}
				{/if}
			</g>
		{/each}

		{#if right}{@render right(geo)}{/if}
	</svg>
	<ul class="key-list">
		<li><span class="sw" style:--kc={model.color}></span>wider ribbon = more likely</li>
		{#if keys}{@render keys()}{/if}
	</ul>
</div>

<style>
	.wrap {
		width: 100%;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		font-family: var(--font);
		overflow: visible;
	}
	/* Focus: everything stays in place, what the step is not about fades. Shared with `right`. */
	svg :global(.head) {
		font-size: 13px;
		font-weight: 600;
		fill: var(--ink-3);
		transition: fill 0.5s;
	}
	svg :global(.head.on) {
		fill: var(--ink);
	}
	svg :global(.part) {
		opacity: 0.22;
		transition: opacity 0.6s ease;
	}
	svg :global(.part.on) {
		opacity: 1;
	}
	.ribbon {
		fill: var(--rc, var(--mc));
		fill-opacity: 0.28;
		transition:
			fill-opacity 0.4s,
			fill 0.4s;
	}
	.ribbon.sel {
		fill-opacity: 0.5;
	}
	.ribbon.dim {
		fill-opacity: 0.08;
	}
	.model {
		fill: var(--mc);
		transition: fill 0.5s;
	}
	.mname {
		fill: var(--surface);
		font-size: 14px;
		font-weight: 700;
	}
	.ghost {
		opacity: 0;
		transition: opacity 0.5s;
	}
	.ghost.show {
		opacity: 1;
	}
	.ghost rect {
		fill: none;
		stroke: var(--c-ref);
		stroke-width: 1.5;
		stroke-dasharray: 5 4;
	}
	.ghost text {
		font-size: 12px;
		fill: var(--c-ref);
	}
	.leash {
		fill: none;
		stroke: var(--c-ref);
		stroke-width: 2.5;
		stroke-linejoin: round;
	}
	svg :global(.dot) {
		fill: var(--mc);
		stroke: var(--surface);
		stroke-width: 1.5;
		offset-rotate: 0deg;
		offset-distance: 0%;
		opacity: 0;
		animation: travel 0.9s cubic-bezier(0.45, 0.05, 0.4, 1) forwards;
	}
	@keyframes travel {
		0% {
			offset-distance: 0%;
			opacity: 1;
		}
		92% {
			opacity: 1;
		}
		100% {
			offset-distance: 100%;
			opacity: 0;
		}
	}
	.row {
		outline: none;
	}
	.clickable {
		cursor: pointer;
	}
	.hit {
		fill: transparent;
		stroke: transparent;
		transition:
			fill 0.3s,
			stroke 0.3s;
	}
	.clickable:hover .hit,
	.sel .hit {
		fill: var(--surface-2);
	}
	.row:focus-visible .hit {
		stroke: var(--focus);
		stroke-width: 2;
	}
	.badge {
		fill: var(--ink);
		transition: fill 0.4s;
	}
	.letter {
		fill: var(--bg);
		font-size: 11px;
		font-weight: 700;
	}
	.name {
		fill: var(--ink);
		font-size: 13.5px;
		font-weight: 600;
	}
	.name.mono {
		font-family: var(--mono);
		font-size: 13px;
		font-weight: 500;
		white-space: pre;
	}
	.prob {
		fill: var(--mc);
		font-size: 13px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.bar {
		fill: var(--ink-3);
		opacity: 0.55;
	}
	.won .badge {
		fill: var(--c-chosen);
	}
	.lost .badge {
		fill: var(--c-rejected);
	}
	.won .hit {
		stroke: var(--c-chosen);
	}
	.lost .hit {
		stroke: var(--c-rejected);
	}
	.key-list {
		margin-top: 8px;
	}
	@media (prefers-reduced-motion: reduce) {
		svg,
		svg :global(*) {
			transition: none !important;
			animation: none !important;
		}
	}
</style>
