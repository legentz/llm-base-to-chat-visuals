<script lang="ts">
	import { line, scaleLinear } from 'd3';
	import Slider from '#lib/components/Slider.svelte';
	import { dpoLoss, ipoLoss } from '#lib/math/dpo.js';

	const OPTS = [0.2, 0.3, 0.5, 1];
	let idx = $state(1);
	const b = $derived(OPTS[idx]);
	const W = 520;
	const H = 200;
	const m = { t: 12, r: 12, b: 34, l: 34 };
	const x = scaleLinear()
		.domain([-4, 8])
		.range([m.l, W - m.r]);
	const y = scaleLinear()
		.domain([0, 3])
		.range([H - m.b, m.t]);
	const xs = Array.from({ length: 241 }, (_, i) => -4 + i * 0.05);
	const path = (f: (h: number) => number) =>
		line<number>()
			.x((d) => x(d))
			.y((d) => y(f(d)))(xs.filter((d) => f(d) <= 3)) ?? '';
	const target = $derived(1 / (2 * b));
</script>

<figure class="card figure-card">
	<div class="lab-controls">
		<Slider
			label="β for DPO, τ for IPO"
			bind:value={idx}
			min={0}
			max={OPTS.length - 1}
			step={1}
			format={(i) => String(OPTS[i])}
		/>
	</div>
	<svg viewBox={`0 0 ${W} ${H}`} class="plot" role="img" aria-label="DPO and IPO loss by margin">
		{#each [0, 1, 2, 3] as tk (tk)}
			<line x1={m.l} x2={W - m.r} y1={y(tk)} y2={y(tk)} class="grid" />
			<text x={m.l - 6} y={y(tk) + 4} class="tick" text-anchor="end">{tk}</text>
		{/each}
		{#each [-4, -2, 0, 2, 4, 6, 8] as tk (tk)}
			<text x={x(tk)} y={H - m.b + 14} class="tick" text-anchor="middle">{tk}</text>
		{/each}
		<text x={(m.l + W - m.r) / 2} y={H - 4} class="axis" text-anchor="middle"
			>margin h (log-ratio of chosen − log-ratio of rejected)</text
		>
		<line x1={x(target)} x2={x(target)} y1={m.t} y2={H - m.b} class="target" />
		<path d={path((h) => dpoLoss(h, b))} class="dpo" />
		<path d={path((h) => ipoLoss(h, b))} class="ipo" />
	</svg>
	<ul class="key-list">
		<li><span class="sw" style:--kc="var(--c-chosen)"></span>DPO: −log σ(βh)</li>
		<li><span class="sw" style:--kc="var(--c-ref)"></span>IPO: (h − 1/(2τ))²</li>
	</ul>
	<figcaption>
		DPO rewards every bit of extra margin, however small the gain. IPO has a target, here {target.toFixed(
			2
		)}, and pulls the margin back if it overshoots.
	</figcaption>
</figure>

<style>
	path {
		fill: none;
		stroke-width: 2.2;
	}
	.dpo {
		stroke: var(--c-chosen);
	}
	.ipo {
		stroke: var(--c-ref);
	}
	.target {
		stroke: var(--c-ref);
		stroke-dasharray: 3 4;
	}
</style>
