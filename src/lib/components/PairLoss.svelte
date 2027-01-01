<script lang="ts">
	import { line, scaleLinear } from 'd3';
	import Slider from './Slider.svelte';

	/**
	 * −log σ(Δ) explorer: the loss of a Bradley–Terry reward model on one comparison (chapter 4),
	 * and of DPO on one preference pair (chapter 5). Δ is "score of the preferred answer minus
	 * score of the rejected one".
	 */
	let {
		deltaLabel = 'r(preferred) − r(rejected)',
		probLabel = 'P(model agrees with the labeler)',
		initial = 0.5
	}: { deltaLabel?: string; probLabel?: string; initial?: number } = $props();

	// svelte-ignore state_referenced_locally
	let delta = $state(initial);
	const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
	const p = $derived(sigmoid(delta));
	const loss = $derived(-Math.log(p));

	const W = 520;
	const H = 170;
	const gap = 44;
	const m = { t: 22, r: 8, b: 30, l: 34 };
	const pw = (W - gap) / 2;
	const xs = Array.from({ length: 101 }, (_, i) => -5 + i * 0.1);
	const panel = (offset: number, yMax: number) => {
		const x = scaleLinear()
			.domain([-5, 5])
			.range([offset + m.l, offset + pw - m.r]);
		const y = scaleLinear()
			.domain([0, yMax])
			.range([H - m.b, m.t]);
		return { x, y };
	};
	const left = panel(0, 1);
	const right = panel(pw + gap, 5);
	const probPath =
		line<number>()
			.x((d) => left.x(d))
			.y((d) => left.y(sigmoid(d)))(xs) ?? '';
	const lossPath =
		line<number>()
			.x((d) => right.x(d))
			.y((d) => right.y(-Math.log(sigmoid(d))))(xs) ?? '';
</script>

<figure class="card pairloss">
	<Slider
		label={`Δ = ${deltaLabel}`}
		bind:value={delta}
		min={-5}
		max={5}
		step={0.1}
		format={(v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1)}
	/>
	<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sigmoid of the score gap and its loss">
		{#each [{ s: left, title: `${probLabel} = σ(Δ)`, ticks: [0, 0.5, 1] }, { s: right, title: 'loss = −log σ(Δ)', ticks: [0, 2.5, 5] }] as pn (pn.title)}
			<text x={pn.s.x(-5)} y="12" class="title">{pn.title}</text>
			{#each pn.ticks as tk (tk)}
				<line x1={pn.s.x(-5)} x2={pn.s.x(5)} y1={pn.s.y(tk)} y2={pn.s.y(tk)} class="grid" />
				<text x={pn.s.x(-5) - 5} y={pn.s.y(tk) + 4} class="tick" text-anchor="end">{tk}</text>
			{/each}
			{#each [-4, -2, 0, 2, 4] as tk (tk)}
				<text x={pn.s.x(tk)} y={H - m.b + 14} class="tick" text-anchor="middle">{tk}</text>
			{/each}
			<line x1={pn.s.x(0)} x2={pn.s.x(0)} y1={m.t} y2={H - m.b} class="zero" />
			<text x={pn.s.x(0)} y={H - 2} class="tick" text-anchor="middle">Δ</text>
		{/each}
		<path d={probPath} class="curve prob" />
		<path d={lossPath} class="curve loss" />
		<circle cx={left.x(delta)} cy={left.y(p)} r="5" class="dot prob" />
		<circle cx={right.x(delta)} cy={right.y(Math.min(loss, 5))} r="5" class="dot loss" />
	</svg>
	<dl class="stats">
		<div>
			<dt>σ(Δ)</dt>
			<dd>{(100 * p).toFixed(1)}%</dd>
		</div>
		<div>
			<dt>loss</dt>
			<dd>{loss.toFixed(3)}</dd>
		</div>
		<div>
			<dt>gradient size, 1 − σ(Δ)</dt>
			<dd>{(1 - p).toFixed(3)}</dd>
		</div>
	</dl>
	<figcaption>
		{#if delta < -0.05}
			The model ranks this pair the wrong way round. The wider the gap, the closer the gradient gets
			to 1 and the closer the loss to a straight line.
		{:else if delta > 2.5}
			The model already agrees by a wide margin: almost no loss, almost no gradient. Easy pairs stop
			teaching.
		{:else}
			At a tie the loss is ln 2 ≈ 0.693. Extra margin still pays, a little less with every step.
		{/if}
	</figcaption>
</figure>

<style>
	.pairloss {
		padding: 14px 16px;
		margin: 1.5em 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.pairloss :global(.slider) {
		max-width: 360px;
	}
	svg {
		width: 100%;
		height: auto;
		font-family: var(--font);
	}
	.title {
		font-size: 11.5px;
		font-weight: 600;
		fill: var(--ink-2);
	}
	.grid {
		stroke: var(--line);
	}
	.zero {
		stroke: var(--ink-3);
		stroke-dasharray: 2 3;
	}
	.tick {
		font-size: 10.5px;
		fill: var(--ink-3);
	}
	.curve {
		fill: none;
		stroke-width: 2.2;
	}
	.curve.prob {
		stroke: var(--c-chosen);
	}
	.curve.loss {
		stroke: var(--c-rejected);
	}
	.dot {
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.dot.prob {
		fill: var(--c-chosen);
	}
	.dot.loss {
		fill: var(--c-rejected);
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
		margin: 0;
	}
	.stats div {
		background: var(--surface-2);
		border-radius: 8px;
		padding: 6px 10px;
	}
	dt {
		font-size: 11.5px;
		color: var(--ink-3);
	}
	dd {
		margin: 2px 0 0;
		font-family: var(--mono);
		font-size: 16px;
		font-weight: 600;
	}
	figcaption {
		font-size: 13px;
		color: var(--ink-3);
		min-height: 2.9em;
	}
</style>
