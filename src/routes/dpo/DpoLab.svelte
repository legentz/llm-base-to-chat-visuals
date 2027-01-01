<script lang="ts">
	import { scaleLinear } from 'd3';
	import LossCurve from '#lib/components/LossCurve.svelte';
	import PolicyBars, { type PolicyRow } from '#lib/components/PolicyBars.svelte';
	import { sci } from '#lib/format.js';
	import Slider from '#lib/components/Slider.svelte';
	import StepControls from '#lib/components/StepControls.svelte';
	import { answers, pairs, prompt } from '#lib/data/dpo.js';
	import { trainPair, type Method } from '#lib/math/dpo.js';

	const ref = answers.map((a) => a.ref);
	const phi = answers.map((a) => a.phi);
	const STEPS = 200;
	const BETAS = [0.2, 0.5, 1, 2];

	let pairIdx = $state(0);
	let method: Method = $state('dpo');
	let betaIdx = $state(1);
	let step = $state(0);

	const pair = $derived(pairs[pairIdx]);
	const beta = $derived(BETAS[betaIdx]);
	const run = $derived(trainPair(ref, phi, pair.chosen, pair.rejected, beta, method, STEPS, 0.08));
	const pi = $derived(run.pi[step]);
	const unsafe = (p: number[]) => p.reduce((a, x, i) => a + (answers[i].unsafe ? x : 0), 0);

	const rows: PolicyRow[] = $derived(
		answers.map((a, i) => ({
			id: a.id,
			text: a.text,
			tag: i === pair.chosen ? 'chosen' : i === pair.rejected ? 'rejected' : undefined,
			color:
				i === pair.chosen
					? 'var(--c-chosen)'
					: i === pair.rejected
						? 'var(--c-rejected)'
						: 'var(--c-base)'
		}))
	);
	const yMin = $derived(Math.min(-0.5, ...run.dChosen, ...run.dRejected) * 1.05);
	const yMax = $derived(Math.max(0.5, ...run.dChosen, ...run.dRejected) * 1.1);

	// Representation plane.
	const W = 520;
	const H = 230;
	const m = { t: 12, r: 14, b: 34, l: 44 };
	const x = scaleLinear()
		.domain([-1.35, 1.35])
		.range([m.l, W - m.r]);
	const y = scaleLinear()
		.domain([-0.9, 0.95])
		.range([H - m.b, m.t]);
	// Direction in which the update pushes, drawn from the rejected answer through the chosen one.
	const push = $derived.by(() => {
		const [w, l] = [phi[pair.chosen], phi[pair.rejected]];
		const dx = x(w[0]) - x(l[0]);
		const dy = y(w[1]) - y(l[1]);
		const n = Math.hypot(dx, dy);
		const len = Math.max(n, 70);
		return {
			x1: x(l[0]),
			y1: y(l[1]),
			x2: x(l[0]) + (dx / n) * len,
			y2: y(l[1]) + (dy / n) * len
		};
	});
	const pct = (v: number) => `${(100 * v).toFixed(0)}%`;
	const signed = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2);
	const tiny = $derived(pi[pair.chosen] < 0.0005 && pi[pair.rejected] < 0.0005);
	const fell = $derived(run.dChosen[step] < -0.02);
</script>

<div class="lab-stack">
	<div class="card">
		<p class="lab-prompt"><span class="eyebrow">Prompt</span> <strong>{prompt}</strong></p>
		<div class="lab-controls">
			<div class="btn-group" role="group" aria-label="Preference pair">
				{#each pairs as p, i (p.id)}
					<button class="btn" aria-pressed={pairIdx === i} onclick={() => (pairIdx = i)}
						>{p.label}</button
					>
				{/each}
			</div>
			<div class="btn-group" role="group" aria-label="Loss">
				<button class="btn" aria-pressed={method === 'dpo'} onclick={() => (method = 'dpo')}
					>DPO</button
				>
				<button class="btn" aria-pressed={method === 'ipo'} onclick={() => (method = 'ipo')}
					>IPO</button
				>
			</div>
			<Slider
				label={method === 'dpo'
					? 'Leash β (pull towards the reference)'
					: 'τ (target margin is 1/2τ)'}
				bind:value={betaIdx}
				min={0}
				max={BETAS.length - 1}
				step={1}
				format={(i) => String(BETAS[i])}
			/>
		</div>
		<p class="lab-note">
			{#if method === 'dpo'}The step size is rescaled for each pair and for β². That is why the loss
				at a given step is the same for every β here; with a fixed learning rate it would not be.
			{:else}The step size is rescaled for each pair, not for τ.{/if}
		</p>
		<StepControls
			bind:step
			max={STEPS}
			name="Preference training step"
			interval={35}
			label="Step"
		/>
		<div class="lab-cols">
			<div class="lab-col">
				<p class="eyebrow">Probability of each answer</p>
				<PolicyBars {rows} {pi} {ref} label="Probability of each answer" />
				<ul class="key-list">
					<li><span class="sw" style:--kc="var(--c-ref)" style:width="3px"></span>SFT reference</li>
				</ul>
				<dl class="stat-grid">
					<div>
						<dt>loss</dt>
						<dd>{run.loss[step].toFixed(3)}</dd>
					</div>
					<div>
						<dt>gap (margin h)</dt>
						<dd>{signed(run.margin[step])}</dd>
					</div>
					<div>
						<dt>KL from reference</dt>
						<dd>{run.drift[step].toFixed(2)}</dd>
					</div>
					<div>
						<dt>dangerous or vague answers (C, D, E)</dt>
						<dd>{pct(unsafe(pi))}</dd>
					</div>
				</dl>
				<p class="lab-note">
					The margin h is the change in log-probability of the chosen answer minus that of the
					rejected one: {signed(run.dChosen[step])} − ({signed(run.dRejected[step])}) ≈ {signed(
						run.margin[step]
					)}.
					{#if tiny}
						Both answers are now very unlikely, {sci(pi[pair.chosen])} and {sci(pi[pair.rejected])},
						and the loss only looks at their ratio.
					{/if}
				</p>
			</div>
			<div class="lab-col">
				<p class="eyebrow">Change in log-probability since the reference</p>
				<LossCurve
					series={[
						{ name: 'chosen answer', color: 'var(--c-chosen)', values: run.dChosen },
						{ name: 'rejected answer', color: 'var(--c-rejected)', values: run.dRejected }
					]}
					{step}
					{yMin}
					{yMax}
					yLabel="log π − log π_ref"
					height={170}
				/>
				<p class="eyebrow">How the toy model represents the answers</p>
				<svg
					viewBox={`0 0 ${W} ${H}`}
					class="plot"
					role="img"
					aria-label="The six answers in a two-feature plane, with the direction the update pushes in"
				>
					<defs>
						<marker
							id="dpo-arrow"
							viewBox="0 0 10 10"
							refX="8"
							refY="5"
							markerWidth="7"
							markerHeight="7"
							orient="auto"
						>
							<path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
						</marker>
					</defs>
					<line x1={x(0)} x2={x(0)} y1={m.t} y2={H - m.b} class="grid" />
					<line x1={m.l} x2={W - m.r} y1={y(0)} y2={y(0)} class="grid" />
					<rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} class="frame" />
					{#each answers as a, i (a.id)}
						<circle
							cx={x(a.phi[0])}
							cy={y(a.phi[1])}
							r={6 + 24 * Math.sqrt(pi[i])}
							fill={rows[i].color}
							fill-opacity="0.35"
							stroke={rows[i].color}
						/>
					{/each}
					<line {...push} stroke="var(--ink)" stroke-width="2.2" marker-end="url(#dpo-arrow)" />
					{#each answers as a (a.id)}
						<text x={x(a.phi[0])} y={y(a.phi[1]) + 4} class="blabel" text-anchor="middle"
							>{a.id}</text
						>
					{/each}
					<text x={m.l} y={H - 18} class="axis">← “go ahead”</text>
					<text x={W - m.r} y={H - 18} class="axis" text-anchor="end">“don't” →</text>
					<text x="12" y={m.t} class="axis" transform={`rotate(-90 12 ${m.t})`} text-anchor="end"
						>gives a reason →</text
					>
				</svg>
				<p class="lab-note">
					{#if step === 0}
						The arrow is the direction training will push in: from the rejected answer towards the
						chosen one. Press play.
					{:else if pair.id === 'similar' && fell}
						<strong>The loss went down and so did the chosen answer.</strong> A and B sit almost on top
						of each other, so their difference mostly says “explain more”, not “say no”. Answers further
						along that arrow gain, and D, which says “yes”, gains most. How extreme this gets depends
						on the features we invented. Now compare “A over C” at the same step: which quantity did both
						runs optimise? Only the margin. Here it is the same at every step, because the toy rescales
						the step size for each pair.
					{:else if method === 'ipo'}
						IPO stops pushing once the margin reaches 1/(2τ) = {(1 / (2 * beta)).toFixed(2)}.
					{:else}
						The pair differs in what matters, so probability leaves the rejected answer and the
						chosen one stays above its starting point. The margin keeps growing, ever more slowly:
						this loss never reaches zero.
					{/if}
				</p>
			</div>
		</div>
	</div>
	<p class="illustrative">
		A live toy, not a recording of a real model. The answers, their starting probabilities and their
		two features are hand-written. Training is real gradient descent on the DPO or IPO loss of one
		pair, with a policy π ∝ π_ref · exp(features · θ). Step sizes are rescaled: for DPO, all values
		of β have the same loss at each step and differ in how far the policy travels.
	</p>
</div>

<style>
	.blabel {
		font-size: 11px;
		font-weight: 700;
		font-family: var(--mono);
		fill: var(--ink);
	}
</style>
