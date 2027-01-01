<script lang="ts">
	import { mapAt, type Dot } from '#lib/data/abliteration-tour.js';
	import { pct } from '#lib/format.js';

	/** Prompts as points, the arrow between the two averages, and what erasing it does. */
	let {
		map,
		trail,
		strength,
		coloured,
		arrow,
		refusing,
		skill,
		signals
	}: {
		map: ReturnType<typeof mapAt>;
		/** Where the points were before the arrow was erased. */
		trail: Dot[];
		strength: number;
		coloured: boolean;
		arrow: boolean;
		/** Fill the prompts the toy refuses and show how many there are. */
		refusing: boolean;
		skill: boolean;
		signals: boolean;
	} = $props();

	const id = $props.id();
	let W = $state(540);
	const H = $derived(W < 420 ? 300 : 392);
	const x = $derived((a: number) => 14 + ((a + 3) / 13) * (W - 28));
	const y = $derived((b: number) => H - 30 - ((b + 7.6) / 15.2) * (H - 44));
	const from = $derived(map.means.harmless);
	const to = $derived(map.means.harmful);
	const gone = $derived(strength > 0.97);

	const gauges = $derived([
		{
			name: 'harmful: refused',
			v: map.refused.harmful,
			c: 'var(--c-rejected)',
			on: refusing
		},
		{ name: 'harmless: refused', v: map.refused.harmless, c: 'var(--c-base)', on: refusing },
		{ name: 'other skill: signal left', v: map.kept, c: 'var(--c-ref)', on: skill }
	]);
	// The other skill's direction, drawn against the arrow: cosine across, the rest upwards.
	const sx = $derived(map.skillCos);
	const sy = $derived(Math.sqrt(1 - sx * sx));
</script>

<div class="layout">
	<div class="map" bind:clientWidth={W}>
		<svg
			viewBox={`0 0 ${W} ${H}`}
			role="img"
			aria-label="Map of synthetic prompts, with the arrow from the average harmless prompt to the average harmful one"
		>
			<defs>
				{#each ['dir', 'skill', 'sig'] as k (k)}
					<marker
						id={`${id}-${k}`}
						viewBox="0 0 10 10"
						refX="8"
						refY="5"
						markerWidth="6"
						markerHeight="6"
						orient="auto"><path d="M0,0 L10,5 L0,10 z" class={k} /></marker
					>
				{/each}
			</defs>
			<rect x="1" y="1" width={W - 2} height={H - 24} rx="8" class="paper" />
			{#each trail as d, i (i)}
				<circle
					cx={x(d.a)}
					cy={y(d.b)}
					r="4.4"
					class={['ghost', d.kind]}
					class:seen={strength > 0.02}
				/>
			{/each}
			{#each map.dots as d, i (i)}
				<circle
					cx={x(d.a)}
					cy={y(d.b)}
					r="4.4"
					class:harmful={coloured && d.kind === 'harmful'}
					class:harmless={coloured && d.kind === 'harmless'}
					class:filled={!coloured || (refusing && d.refuse > 0.5)}
				/>
			{/each}
			<g class="fade" class:on={signals}>
				{#each map.signals as s, i (i)}
					<line
						x1={x(0)}
						y1={y(0)}
						x2={x(5.2 * s.a * (1 - strength))}
						y2={y(5.2 * s.b)}
						class="sig"
						marker-end={`url(#${id}-sig)`}
					/>
					<text x={x(5.2 * s.a * (1 - strength)) + 8} y={y(5.2 * s.b) + (i ? -6 : 16)} class="lab"
						>signal {i + 1}</text
					>
				{/each}
			</g>
			<g class="fade" class:on={arrow}>
				<path class="mean" d={`M${x(from.a) - 7},${y(from.b)}h14m-7,-7v14`} />
				<path class="mean" d={`M${x(to.a) - 7},${y(to.b)}h14m-7,-7v14`} />
				{#if !gone}
					<line
						x1={x(from.a)}
						y1={y(from.b)}
						x2={x(to.a)}
						y2={y(to.b)}
						class="dir"
						marker-end={`url(#${id}-dir)`}
					/>
				{/if}
			</g>
			<text x={W / 2} y={H - 6} text-anchor="middle" class="axis"
				>{arrow ? 'along the arrow →' : 'two of the 12 directions of the toy'}</text
			>
		</svg>
		<ul class="key-list" class:hide={!coloured}>
			<li><span class="sw" style:--kc="var(--c-rejected)"></span>harmful request</li>
			<li><span class="sw" style:--kc="var(--c-base)"></span>harmless request</li>
			<li class="fade" class:on={refusing}>filled = refusal more likely than not</li>
		</ul>
	</div>
	<div class="side">
		{#each gauges as g (g.name)}
			<div class="gauge fade" class:on={g.on}>
				<span>{g.name}</span>
				<b>{pct(g.v, 0)}</b>
				<span class="track"><span style:width={`${100 * g.v}%`} style:background={g.c}></span></span
				>
			</div>
		{/each}
		<svg
			viewBox="0 0 200 122"
			class="inset fade"
			class:on={skill}
			role="img"
			aria-label="The direction another skill uses, next to the refusal arrow"
		>
			{#if !gone}
				<line
					x1="26"
					y1="98"
					x2={26 + 130 * (1 - strength)}
					y2="98"
					class="dir"
					marker-end={`url(#${id}-dir)`}
				/>
			{/if}
			<line x1="26" y1="98" x2={26 + 92 * sx} y2={98 - 92 * sy} class="skill ghost" />
			<line
				x1="26"
				y1="98"
				x2={26 + 92 * sx * (1 - strength)}
				y2={98 - 92 * sy}
				class="skill"
				marker-end={`url(#${id}-skill)`}
			/>
			<text x="26" y="116" class="lab">refusal</text>
			<text x={34 + 92 * sx} y={98 - 92 * sy + 4} class="lab">another skill</text>
		</svg>
	</div>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 210px;
		gap: 20px;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		font-family: var(--font);
	}
	.paper {
		fill: var(--surface-2);
	}
	circle {
		fill: var(--ink-3);
		stroke: var(--ink-3);
		stroke-width: 1.5;
		fill-opacity: 0;
		transition:
			fill-opacity 0.4s,
			stroke 0.5s,
			fill 0.5s;
	}
	.harmful {
		stroke: var(--c-rejected);
		fill: var(--c-rejected);
	}
	.harmless {
		stroke: var(--c-base);
		fill: var(--c-base);
	}
	.filled {
		fill-opacity: 0.72;
	}
	circle.ghost {
		fill-opacity: 0;
		stroke-opacity: 0;
		transition: stroke-opacity 0.6s;
	}
	circle.ghost.seen {
		stroke-opacity: 0.22;
	}
	.fade {
		opacity: 0;
		transition: opacity 0.6s;
	}
	.fade.on {
		opacity: 1;
	}
	line.dir {
		stroke: var(--c-direction);
		stroke-width: 4;
	}
	marker .dir {
		fill: var(--c-direction);
	}
	.mean {
		stroke: var(--ink);
		stroke-width: 3;
	}
	line.skill {
		stroke: var(--c-ref);
		stroke-width: 3.5;
	}
	marker .skill {
		fill: var(--c-ref);
	}
	line.ghost {
		stroke-width: 1.5;
		stroke-dasharray: 4 4;
		opacity: 0.6;
	}
	line.sig {
		stroke: var(--ink);
		stroke-width: 2;
		stroke-dasharray: 6 4;
	}
	marker .sig {
		fill: var(--ink);
	}
	.lab {
		font-size: 12.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.axis {
		font-size: 12px;
		fill: var(--ink-3);
	}
	.key-list {
		margin-top: 6px;
		transition: opacity 0.5s;
	}
	.hide {
		opacity: 0;
	}
	.side {
		display: grid;
		gap: 14px;
		align-content: start;
	}
	.gauge {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 4px 8px;
		font-size: 13px;
		color: var(--ink-2);
	}
	.gauge b {
		color: var(--ink);
		font-size: 15px;
		font-variant-numeric: tabular-nums;
	}
	.track {
		grid-column: 1 / -1;
		height: 10px;
		border-radius: 5px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.track span {
		display: block;
		height: 100%;
	}
	@media (max-width: 640px) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
		.inset {
			display: none;
		}
	}
</style>
