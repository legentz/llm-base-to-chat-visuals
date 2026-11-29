<script lang="ts">
	import { line, scaleLinear } from 'd3';
	import Slider from '#lib/components/Slider.svelte';
	import { clippedSurrogate } from '#lib/math/rlhf.js';

	const EPS = [0.1, 0.2, 0.3];
	let eIdx = $state(1);
	let ratio = $state(1.35);
	let positive = $state(true);
	const eps = $derived(EPS[eIdx]);
	const adv = $derived(positive ? 1 : -1);
	const value = $derived(clippedSurrogate(ratio, adv, eps));
	const flat = $derived(positive ? ratio > 1 + eps : ratio < 1 - eps);

	const W = 520;
	const H = 210;
	const m = { t: 12, r: 14, b: 34, l: 40 };
	const x = scaleLinear()
		.domain([0, 2])
		.range([m.l, W - m.r]);
	const y = scaleLinear()
		.domain([-2, 2])
		.range([H - m.b, m.t]);
	const xs = Array.from({ length: 201 }, (_, i) => i * 0.01);
	const path = (f: (rho: number) => number) =>
		line<number>()
			.x((d) => x(d))
			.y((d) => y(f(d)))(xs) ?? '';
</script>

<figure class="card clip">
	<div class="controls">
		<Slider
			label="probability ratio ρ = π_new / π_old"
			bind:value={ratio}
			min={0}
			max={2}
			step={0.01}
			format={(v) => v.toFixed(2)}
		/>
		<Slider
			label="clip range ε"
			bind:value={eIdx}
			min={0}
			max={EPS.length - 1}
			step={1}
			format={(i) => String(EPS[i])}
		/>
		<div class="group" role="group" aria-label="Sign of the advantage">
			<button class="btn" aria-pressed={positive} onclick={() => (positive = true)}
				>A &gt; 0 (better than expected)</button
			>
			<button class="btn" aria-pressed={!positive} onclick={() => (positive = false)}
				>A &lt; 0 (worse)</button
			>
		</div>
	</div>
	<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="PPO clipped objective against the ratio">
		<rect
			x={x(1 - eps)}
			y={m.t}
			width={x(1 + eps) - x(1 - eps)}
			height={H - m.t - m.b}
			class="band"
		/>
		{#each [-2, -1, 0, 1, 2] as tk (tk)}
			<line x1={m.l} x2={W - m.r} y1={y(tk)} y2={y(tk)} class="grid" class:zero={tk === 0} />
			<text x={m.l - 6} y={y(tk) + 4} class="tick" text-anchor="end">{tk}</text>
		{/each}
		{#each [0, 0.5, 1, 1.5, 2] as tk (tk)}
			<text x={x(tk)} y={H - m.b + 14} class="tick" text-anchor="middle">{tk}</text>
		{/each}
		<text x={(m.l + W - m.r) / 2} y={H - 4} class="axis" text-anchor="middle"
			>ρ (1 = the policy that collected the data)</text
		>
		<text x={x(1)} y={m.t + 10} class="tick" text-anchor="middle">1 ± ε</text>
		<path d={path((rho) => rho * adv)} class="raw" />
		<path d={path((rho) => clippedSurrogate(rho, adv, eps))} class="clipped" />
		<circle cx={x(ratio)} cy={y(value)} r="5.5" class="dot" />
	</svg>
	<ul class="legend">
		<li><span class="sw raw"></span>unclipped ρ · A</li>
		<li><span class="sw clipped"></span>PPO objective for this sample (A = {adv})</li>
	</ul>
	<figcaption>
		{#if flat}
			<strong>Flat: zero gradient.</strong> The policy has already moved more than ε in the direction
			this sample favours, so the sample stops pushing.
		{:else}
			<strong>Sloped: the sample still pushes.</strong>
			{positive
				? 'Raising the probability of this action is rewarded, up to ρ = 1 + ε.'
				: 'Lowering the probability of this action is rewarded, down to ρ = 1 − ε.'}
			A move in the harmful direction is never clipped, so it is always penalised in full.
		{/if}
	</figcaption>
</figure>

<style>
	.clip {
		padding: 14px 16px;
		margin: 1.5em 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 20px;
		align-items: flex-end;
	}
	.group {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	svg {
		width: 100%;
		height: auto;
		font-family: var(--font);
	}
	.band {
		fill: var(--c-ref);
		fill-opacity: 0.12;
	}
	.grid {
		stroke: var(--line);
	}
	.grid.zero {
		stroke: var(--ink-3);
	}
	.tick,
	.axis {
		font-size: 11px;
		fill: var(--ink-3);
	}
	.raw {
		fill: none;
		stroke: var(--ink-3);
		stroke-width: 1.5;
		stroke-dasharray: 4 4;
	}
	.clipped {
		fill: none;
		stroke: var(--c-instruct);
		stroke-width: 2.6;
	}
	.dot {
		fill: var(--c-instruct);
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.legend {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 3px 14px;
		font-size: 12px;
		color: var(--ink-2);
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.sw {
		width: 16px;
		border-top: 2.5px solid var(--c-instruct);
	}
	.sw.raw {
		border-top: 2px dashed var(--ink-3);
	}
	figcaption {
		font-size: 13px;
		color: var(--ink-3);
		min-height: 2.9em;
	}
</style>
