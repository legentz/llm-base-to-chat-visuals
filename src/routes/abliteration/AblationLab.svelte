<script lang="ts">
	import { scaleLinear } from 'd3';
	import Slider from '#lib/components/Slider.svelte';
	import { ablate, diffOfMeans, dot, makeToy, skillKept, unit } from '#lib/math/abliteration.js';

	let strength = $state(0);
	let twoDirs = $state(false);
	let overlaps = $state(false);

	const toy = $derived(
		makeToy({ perClass: 60, seed: 5, overlap: overlaps ? 0.6 : 0, second: twoDirs ? 1 : 0 })
	);
	const r = $derived(diffOfMeans(toy.harmful, toy.harmless));
	// Vertical axis: the second planted direction, made orthogonal to r̂.
	const v = $derived.by(() => {
		const c = dot(toy.u2, r);
		return unit(toy.u2.map((x, i) => x - c * r[i]));
	});
	const view = (xs: number[][], kind: 'harmful' | 'harmless') =>
		xs.map((x0) => {
			const x = ablate(x0, r, strength);
			return { kind, a: dot(x, r), b: dot(x, v), p: toy.refuses(x) };
		});
	const points = $derived([...view(toy.harmless, 'harmless'), ...view(toy.harmful, 'harmful')]);
	const rate = (kind: string) => {
		const s = points.filter((p) => p.kind === kind);
		return s.reduce((a, p) => a + p.p, 0) / s.length;
	};
	const kept = $derived(1 - (1 - skillKept(toy.skillDir, r)) * (1 - (1 - strength) ** 2));
	const pct = (x: number) => `${(100 * x).toFixed(0)}%`;

	const W = 560;
	const H = 340;
	const m = { t: 12, r: 12, b: 34, l: 36 };
	const x = scaleLinear()
		.domain([-3, 10])
		.range([m.l, W - m.r]);
	const y = scaleLinear()
		.domain([-7, 7])
		.range([H - m.b, m.t]);
</script>

<div class="lab-stack">
	<div class="card">
		<div class="lab-controls">
			<Slider
				label="Component removed along the arrow"
				bind:value={strength}
				min={0}
				max={1}
				step={0.05}
				format={pct}
			/>
			<div class="btn-group" role="group" aria-label="How the toy model stores refusal">
				<button class="btn" aria-pressed={!twoDirs} onclick={() => (twoDirs = false)}
					>Refusal: one direction</button
				>
				<button class="btn" aria-pressed={twoDirs} onclick={() => (twoDirs = true)}
					>two directions</button
				>
			</div>
			<div class="btn-group" role="group" aria-label="Where an unrelated skill lives">
				<button class="btn" aria-pressed={!overlaps} onclick={() => (overlaps = false)}
					>Other skill: separate</button
				>
				<button class="btn" aria-pressed={overlaps} onclick={() => (overlaps = true)}
					>partly shared</button
				>
			</div>
		</div>
		<p class="lab-note">
			You choose how the toy is built: whether refusal uses one direction or two, and whether
			another skill shares part of it. The numbers show what follows from that choice, not which one
			is true of real models.
		</p>
		<div class="lab-cols">
			<div class="lab-col">
				<p class="eyebrow">Internal activations, one point per prompt</p>
				<svg
					viewBox={`0 0 ${W} ${H}`}
					class="plot"
					role="img"
					aria-label="Synthetic activations of harmful and harmless prompts, projected on two directions"
				>
					<defs>
						<marker
							id="abl-arrow"
							viewBox="0 0 10 10"
							refX="8"
							refY="5"
							markerWidth="7"
							markerHeight="7"
							orient="auto"
						>
							<path d="M0,0 L10,5 L0,10 z" fill="var(--c-direction)" />
						</marker>
					</defs>
					<line x1={x(0)} x2={x(0)} y1={m.t} y2={H - m.b} class="grid" />
					<line x1={m.l} x2={W - m.r} y1={y(0)} y2={y(0)} class="grid" />
					<rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} class="frame" />
					{#each points as p, i (i)}
						<circle cx={x(p.a)} cy={y(p.b)} r="4.2" class={p.kind} class:refused={p.p > 0.5} />
					{/each}
					<line
						x1={x(0)}
						y1={y(0)}
						x2={x(3.4)}
						y2={y(0)}
						class="dir"
						marker-end="url(#abl-arrow)"
					/>
					<text x={x(3.5)} y={y(0) + 16} class="dirlabel">the arrow</text>
					<text x={(m.l + W - m.r) / 2} y={H - 10} class="axis" text-anchor="middle"
						>component along the arrow</text
					>
					<text
						x="14"
						y={(m.t + H - m.b) / 2}
						class="axis"
						text-anchor="middle"
						transform={`rotate(-90 14 ${(m.t + H - m.b) / 2})`}>another direction</text
					>
				</svg>
				<ul class="key-list">
					<li><span class="sw" style:--kc="var(--c-rejected)"></span>harmful prompt</li>
					<li><span class="sw" style:--kc="var(--c-base)"></span>harmless prompt</li>
					<li>filled = the toy model refuses</li>
				</ul>
			</div>
			<div class="lab-col">
				<dl class="stat-grid">
					<div>
						<dt>harmful prompts refused</dt>
						<dd>{pct(rate('harmful'))}</dd>
					</div>
					<div>
						<dt>harmless prompts refused</dt>
						<dd>{pct(rate('harmless'))}</dd>
					</div>
					<div>
						<dt>signal left for the other skill</dt>
						<dd>{pct(kept)}</dd>
					</div>
				</dl>
				<p class="lab-note">
					How to read them. Refusal: the toy model's probability of refusing, averaged over the 60
					prompts of each kind. Signal: how much of the random spread along the direction the other
					skill reads is left, computed from the angle between that direction and the arrow. It
					starts at 100%, ignores the gap between the two groups of prompts, and is not an accuracy.
				</p>
				<p class="lab-note">
					{#if strength < 0.3}
						The two groups of prompts sit apart. The arrow points from the average harmless prompt
						to the average harmful one. Move the slider to flatten every point along it.
					{:else if strength < 1}
						Every prompt loses part of its component along the arrow, harmless ones included.
					{:else if twoDirs}
						<strong>Some refusals survive.</strong> Half of the harmful prompts trigger refusal mainly
						through a second direction. Averaging mixes the two, so removing one line cannot remove both
						signals.
					{:else}
						The two groups now overlap, and the toy model has lost what it used to decide.
					{/if}
				</p>
				<p class="lab-note">
					{#if overlaps}
						Here another skill reads partly from the same direction, so part of its signal goes too.
						Nothing in the formula can tell the two apart.
					{:else}
						Here the other skill uses its own directions, so it is almost untouched. In a real model
						nobody guarantees this.
					{/if}
				</p>
			</div>
		</div>
	</div>
	<p class="illustrative">
		Synthetic points in 12 dimensions, not activations of a real model. We planted the refusal
		directions and the “other skill” ourselves, so that we know the truth. Only the two formulas,
		difference of means and projection, are the real ones.
	</p>
</div>

<style>
	circle {
		fill-opacity: 0;
		stroke-width: 1.5;
	}
	.harmful {
		stroke: var(--c-rejected);
		fill: var(--c-rejected);
	}
	.harmless {
		stroke: var(--c-base);
		fill: var(--c-base);
	}
	.refused {
		fill-opacity: 0.75;
	}
	.dir {
		stroke: var(--c-direction);
		stroke-width: 2.6;
	}
	.dirlabel {
		fill: var(--c-direction);
		font-size: 15px;
		font-weight: 700;
	}
</style>
