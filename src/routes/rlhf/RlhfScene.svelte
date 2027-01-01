<script lang="ts" module>
	export type Part = 'model' | 'answers' | 'person' | 'judge' | 'scores';
	export interface Dot {
		key: number;
		answer: number;
		delay: number;
	}
</script>

<script lang="ts">
	import { candidates } from '#lib/data/rlhf.js';
	import { fan, link, spring } from '#lib/math/ribbon.js';
	import { pct } from '#lib/format.js';

	/**
	 * The chapter's one picture: a model, the answers it may give, whoever grades them, the grades.
	 * It is always the same drawing; each step of the tour only lights parts of it and moves them.
	 */
	let {
		lit,
		pi,
		scores,
		people,
		distance,
		moved,
		leash,
		pair,
		learning,
		pushing,
		dots = [],
		tally,
		selected = $bindable(),
		onarrive
	}: {
		/** Parts in full colour; the others fade into the background. */
		lit: readonly Part[];
		pi: readonly number[];
		/** Judge's score per answer; undefined while there is no judge yet. */
		scores?: readonly number[];
		/** People's opinion, drawn as a marker over the judge's bar. */
		people?: readonly number[];
		/** Distance from the starting model: how far down the model has slid. */
		distance: number;
		/** Show where the model started. */
		moved: boolean;
		leash: boolean;
		/** The two answers a person is comparing, winner first once chosen. */
		pair?: { a: number; b: number; winner?: number };
		learning: boolean;
		pushing: boolean;
		dots?: readonly Dot[];
		tally?: readonly number[];
		selected: number;
		onarrive?: (d: Dot) => void;
	} = $props();

	let W = $state(820);
	const wide = $derived(W >= 640);
	const TOP = 34;
	const rowH = $derived(wide ? 50 : 42);
	const H = $derived(TOP + rowH * candidates.length + (wide ? 26 : 6));
	const ys = $derived(candidates.map((_, i) => TOP + (i + 0.5) * rowH));
	const L = $derived(
		wide
			? {
					m0: 6,
					m1: 104,
					a0: 0.28 * W,
					a1: 0.565 * W,
					j0: 0.64 * W,
					j1: 0.64 * W + 82,
					s0: 0.79 * W,
					s1: W - 2
				}
			: { m0: 0, m1: 58, a0: 102, a1: W - 104, j0: 0, j1: 0, s0: W - 100, s1: W - 2 }
	);

	// Model block: ribbons leave a stack whose height never changes.
	const total = $derived(wide ? 136 : 104);
	const boxH = $derived(total + 28);
	const homeTop = TOP + 4;
	const travel = $derived(H - (wide ? 30 : 8) - boxH - homeTop);
	const top = $derived(homeTop + Math.min(1, distance / 2) * travel);
	const ribbons = $derived(
		fan(
			pi,
			{ x: L.m1, cy: top + boxH / 2, total },
			{ x: L.a0 - 8, ys, maxEnd: rowH * (wide ? 0.8 : 0.72) }
		)
	);

	// Judge (or person) block.
	const jx = $derived((L.j0 + L.j1) / 2);
	const jy = $derived(TOP + 4.1 * rowH);
	const fanY = (i: number, half: number) => jy + ((i - 3.5) / 3.5) * half;
	const personUp = $derived(scores !== undefined);

	// Scores.
	const sx = $derived((L.s0 + L.s1) / 2);
	const unit = $derived(((L.s1 - L.s0) / 2 - 30) / 2.3);
	/** Where the number goes: past the bar, and past the people's marker when it is on that side. */
	const numX = (s: number, g?: number) => {
		const end = s < 0 ? Math.min(s, g ?? 0) : Math.max(s, g ?? 0);
		return sx + end * unit + (s < 0 ? -5 : 5);
	};
	const signed = (v: number) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1);

	const on = (p: Part) => lit.includes(p);
	const inPair = (i: number) => !pair || i === pair.a || i === pair.b;
	const verdict = (i: number) =>
		pair?.winner === undefined || !inPair(i) ? '' : i === pair.winner ? 'won' : 'lost';
	const docW = $derived((L.a1 - L.a0 - 36) / 430);
</script>

<div class="wrap" bind:clientWidth={W}>
	<svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="The model, its answers and their scores">
		<!-- column titles -->
		<g class="heads">
			<text x={(L.m0 + L.m1) / 2} y="16" text-anchor="middle" class:on={on('model')}>Model</text>
			<text x={L.a0} y="16" class:on={on('answers')}
				>{wide ? 'Answers it may give' : 'Answers'}</text
			>
			{#if scores}
				<text x={sx} y="16" text-anchor="middle" class:on={on('scores')}>Judge's score</text>
			{/if}
		</g>

		<!-- where the model started -->
		<g class="ghost" class:show={moved}>
			<rect x={L.m0} y={homeTop} width={L.m1 - L.m0} height={boxH} rx="12" />
			{#if top - homeTop > 20}
				<text x={(L.m0 + L.m1) / 2} y={homeTop + 15} text-anchor="middle">start</text>
			{/if}
		</g>
		{#if leash}
			<path
				class="leash"
				d={spring((L.m0 + L.m1) / 2, homeTop + 20, Math.max(homeTop + 20, top))}
			/>
		{/if}

		<!-- probability ribbons -->
		<g class="part" class:on={on('model') || on('answers')}>
			{#each ribbons as r, i (i)}
				<path d={r.d} class="ribbon" class:dim={!inPair(i)} class:sel={i === selected} />
			{/each}
			{#each dots as d (d.key)}
				<circle
					r="4.5"
					class="dot"
					style:offset-path={`path('${ribbons[d.answer].mid}')`}
					style:animation-delay={`${d.delay}ms`}
					onanimationend={() => onarrive?.(d)}
				/>
			{/each}
		</g>
		<g class="part" class:on={on('model')}>
			<rect class="model" x={L.m0} y={top} width={L.m1 - L.m0} height={boxH} rx="12" />
			<text class="mname" x={(L.m0 + L.m1) / 2} y={top + boxH / 2 + 5} text-anchor="middle"
				>{wide ? 'Chat model' : 'Model'}</text
			>
		</g>

		<!-- answers -->
		{#each candidates as c, i (c.id)}
			<g
				class="part answer {verdict(i)}"
				class:on={on('answers') && inPair(i)}
				class:sel={i === selected}
				role="button"
				tabindex="0"
				aria-label={`Answer ${c.id}, ${c.name}: ${pct(pi[i])}. Read it`}
				aria-pressed={i === selected}
				onclick={() => (selected = i)}
				onkeydown={(e) => {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						selected = i;
					}
				}}
			>
				<rect
					class="hit"
					x={L.a0 - 6}
					y={ys[i] - rowH / 2 + 3}
					width={L.a1 - L.a0 + 6}
					height={rowH - 6}
					rx="8"
				/>
				<circle cx={L.a0 + 11} cy={ys[i] - 7} r="10" class="badge" />
				<text x={L.a0 + 11} y={ys[i] - 3} text-anchor="middle" class="letter">{c.id}</text>
				{#if wide}
					<text x={L.a0 + 29} y={ys[i] - 2.5} class="name">{c.name}</text>
				{/if}
				<text x={L.a1 - 8} y={ys[i] - 2.5} text-anchor="end" class="prob"
					>{tally ? `×${tally[i]}` : pct(pi[i], 0)}</text
				>
				<rect
					x={L.a0 + 29}
					y={ys[i] + 9}
					width={Math.max(3, c.tokens * docW * 0.98)}
					height="4"
					rx="2"
					class="length"
				/>
			</g>
		{/each}

		{#if wide}
			<!-- who grades -->
			<g class="links" class:show={pair !== undefined || personUp}>
				{#each candidates as c, i (c.id)}
					<path
						d={link(L.a1 + 4, ys[i], L.j0, fanY(i, 34))}
						pathLength="1"
						class="link {verdict(i)}"
						class:drawn={personUp ? on('judge') || on('scores') : pair !== undefined && inPair(i)}
						style:transition-delay={`${i * 50}ms`}
					/>
				{/each}
			</g>
			<g
				class="person"
				class:show={on('person')}
				class:there={pair !== undefined || personUp}
				style:transform={`translate(${jx}px, ${personUp ? TOP + 44 : jy}px)`}
			>
				<circle cy="-16" r="13" />
				<path d="M-24,22 C-24,-2 24,-2 24,22 Z" />
				<text y="38" text-anchor="middle">{personUp ? 'People' : 'You'}</text>
			</g>
			{#if learning}
				{#each Array.from({ length: 10 }, (_, k) => k) as k (k)}
					<circle
						r="4"
						class="choice"
						class:bad={k % 2}
						cx={jx + (k % 2 ? 7 : -7)}
						cy={TOP + 92}
						style:--fall={`${jy - 48 - TOP - 92}px`}
						style:animation-delay={`${Math.floor(k / 2) * 180}ms`}
					/>
				{/each}
			{/if}
			<g
				class="judge part"
				class:born={personUp}
				class:on={on('judge')}
				style:transform-origin={`${jx}px ${jy}px`}
			>
				<rect x={L.j0} y={jy - 44} width={L.j1 - L.j0} height="88" rx="12" />
				<text x={jx} y={jy + 1} text-anchor="middle" class="jname">Judge</text>
				<text x={jx} y={jy + 17} text-anchor="middle" class="jsub">reward model</text>
			</g>
		{/if}

		<!-- scores -->
		{#if scores}
			<g class="part" class:on={on('scores')}>
				<line x1={sx} x2={sx} y1={TOP + 2} y2={TOP + 8 * rowH - 2} class="axis" />
				{#each candidates as c, i (c.id)}
					{@const s = scores[i]}
					{#if wide}
						<path
							d={link(L.j1, fanY(i, 34), L.s0 - 4, ys[i])}
							pathLength="1"
							class="link out"
							class:drawn={on('judge') || on('scores')}
							style:transition-delay={`${300 + i * 50}ms`}
						/>
					{/if}
					<rect
						x={s < 0 ? sx + s * unit : sx}
						y={ys[i] - 8}
						width={Math.abs(s) * unit}
						height="16"
						rx="3"
						class="score"
					/>
					<text
						x={numX(s, people?.[i])}
						y={ys[i] + 4}
						text-anchor={s < 0 ? 'end' : 'start'}
						class="num">{signed(s)}</text
					>
					{#if people}
						<g class="opinion" style:transform={`translateX(${sx + people[i] * unit}px)`}>
							<line y1={ys[i] - 13} y2={ys[i] + 13} />
							<circle cy={ys[i] - 13} r="3.5" />
						</g>
					{/if}
				{/each}
			</g>
		{/if}

		<!-- the signal that goes back to the model -->
		{#if wide}
			<path
				class="signal"
				class:show={pushing}
				d={`M${(L.s0 + L.s1) / 2},${TOP + 8 * rowH + 2} V${H - 16} Q${(L.s0 + L.s1) / 2},${H - 6} ${(L.s0 + L.s1) / 2 - 10},${H - 6} H${(L.m0 + L.m1) / 2 + 10} Q${(L.m0 + L.m1) / 2},${H - 6} ${(L.m0 + L.m1) / 2},${H - 16} V${top + boxH + 3}`}
			/>
		{/if}
	</svg>
	<ul class="key-list">
		<li><span class="sw" style:--kc="var(--c-instruct)"></span>wider ribbon = more likely</li>
		<li><span class="sw thin" style:--kc="var(--ink-3)"></span>length of the answer</li>
		{#if scores}<li>
				<span class="sw" style:--kc="var(--c-reward)"></span>judge's score, average starting answer
				= 0
			</li>{/if}
		{#if people}<li>
				<span class="sw pin" style:--kc="var(--c-chosen)"></span>what people think
			</li>{/if}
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
	.heads text {
		font-size: 13px;
		font-weight: 600;
		fill: var(--ink-3);
		transition: fill 0.5s;
	}
	.heads .on {
		fill: var(--ink);
	}
	/* Focus: everything stays in place, what the step is not about fades. */
	.part {
		opacity: 0.22;
		transition: opacity 0.6s ease;
	}
	.part.on {
		opacity: 1;
	}
	.ribbon {
		fill: var(--c-instruct);
		fill-opacity: 0.28;
		transition: fill-opacity 0.4s;
	}
	.ribbon.sel {
		fill-opacity: 0.5;
	}
	.ribbon.dim {
		fill-opacity: 0.08;
	}
	.model {
		fill: var(--c-instruct);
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
	.dot {
		fill: var(--c-instruct);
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
	.answer {
		cursor: pointer;
		outline: none;
	}
	.hit {
		fill: transparent;
		stroke: transparent;
		transition:
			fill 0.3s,
			stroke 0.3s;
	}
	.answer:hover .hit,
	.answer.sel .hit {
		fill: var(--surface-2);
	}
	.answer:focus-visible .hit {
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
	.prob {
		fill: var(--c-instruct);
		font-size: 13px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.length {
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
	.link {
		fill: none;
		stroke: var(--ink-3);
		stroke-width: 1.4;
		stroke-opacity: 0.55;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		transition: stroke-dashoffset 0.7s ease-out;
	}
	.link.out {
		stroke: var(--c-reward);
	}
	.link.drawn {
		stroke-dashoffset: 0;
	}
	.link.won {
		stroke: var(--c-chosen);
		stroke-opacity: 1;
		stroke-width: 3;
	}
	.link.lost {
		stroke: var(--c-rejected);
		stroke-opacity: 1;
	}
	.person {
		opacity: 0;
		transition:
			transform 0.9s cubic-bezier(0.5, 0, 0.2, 1),
			opacity 0.5s;
	}
	.person.there {
		opacity: 0.25;
	}
	.person.show {
		opacity: 1;
	}
	.person circle,
	.person path {
		fill: var(--c-chosen);
	}
	.person text {
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink-2);
	}
	.choice {
		fill: var(--c-chosen);
		opacity: 0;
		animation: fall 0.9s ease-in infinite;
	}
	.choice.bad {
		fill: var(--c-rejected);
	}
	@keyframes fall {
		0% {
			opacity: 0;
			transform: none;
		}
		20% {
			opacity: 1;
		}
		100% {
			opacity: 0.2;
			transform: translateY(var(--fall));
		}
	}
	/* The judge comes out of the place where the person was sitting. */
	.judge {
		opacity: 0;
		transform: scale(0.3);
		transition:
			transform 0.7s 0.5s cubic-bezier(0.3, 1.3, 0.5, 1),
			opacity 0.5s 0.5s;
	}
	.judge.born {
		opacity: 0.3;
		transform: none;
	}
	.judge.born.on {
		opacity: 1;
	}
	.judge rect {
		fill: var(--c-reward);
		fill-opacity: 0.22;
		stroke: var(--c-reward);
		stroke-width: 1.5;
	}
	.jname {
		font-size: 15px;
		font-weight: 700;
		fill: var(--ink);
	}
	.jsub {
		font-size: 11px;
		fill: var(--ink-2);
	}
	.axis {
		stroke: var(--line);
	}
	.score {
		fill: var(--c-reward);
	}
	.num {
		font-size: 11.5px;
		fill: var(--ink-2);
		font-variant-numeric: tabular-nums;
	}
	.opinion line {
		stroke: var(--c-chosen);
		stroke-width: 2.5;
	}
	.opinion circle {
		fill: var(--c-chosen);
	}
	.signal {
		fill: none;
		stroke: var(--c-reward);
		stroke-width: 3;
		stroke-dasharray: 3 9;
		stroke-linecap: round;
		opacity: 0;
		transition: opacity 0.4s;
		animation: flow 0.5s linear infinite;
	}
	.signal.show {
		opacity: 1;
	}
	@keyframes flow {
		to {
			stroke-dashoffset: -12;
		}
	}
	.key-list {
		margin-top: 8px;
	}
	.sw.thin {
		height: 4px;
	}
	.sw.pin {
		width: 3px;
		height: 13px;
	}
	@media (prefers-reduced-motion: reduce) {
		svg :global(*) {
			transition: none !important;
			animation: none !important;
		}
	}
</style>
