<script lang="ts">
	import { line, scaleLinear } from 'd3';
	import { pct } from '#lib/format.js';
	import LossCurve from '#lib/components/LossCurve.svelte';
	import Slider from '#lib/components/Slider.svelte';
	import StepControls from '#lib/components/StepControls.svelte';
	import { candidates, features, prompt } from '#lib/data/rlhf.js';
	import {
		MAX_LENGTH,
		agreement,
		expectation,
		kl,
		labelerUtility,
		optimisePolicy,
		reward,
		sampleComparisons,
		tilted,
		trainRewardModel,
		type Features
	} from '#lib/math/rlhf.js';

	// ── Fixed setting: eight answers, the SFT policy over them, the labelers' hidden utility ──
	const X = candidates.map(features);
	const ref = candidates.map((c) => c.ref);
	const gold = X.map(labelerUtility);
	const goldRef = expectation(ref, gold);
	const refLength = expectation(
		ref,
		candidates.map((c) => c.tokens)
	);

	// ── Step 2: reward model ───────────────────────────────────────────────────────────
	const NS = [50, 200, 1000, 4000];
	const RM_STEPS = 150;
	let nIdx = $state(2);
	let iterated = $state(false);
	let rmStep = $state(RM_STEPS);

	const heldSft = sampleComparisons(1500, 99, ['sft']);
	const heldLong = sampleComparisons(1500, 98, ['long']);
	const ceiling = agreement(labelerUtility, heldSft);

	const data = $derived(sampleComparisons(NS[nIdx], 1, iterated ? ['sft', 'wide'] : ['sft']));
	const run = $derived(trainRewardModel(data, RM_STEPS, 2));
	const accSft = $derived(run.weights.map((w) => agreement((x) => reward(w, x), heldSft)));
	const accLong = $derived(run.weights.map((w) => agreement((x) => reward(w, x), heldLong)));
	const w = $derived(run.weights[rmStep]);
	const r = $derived(X.map((x) => reward(w, x)));
	const rRef = $derived(expectation(ref, r));
	const rmTop = $derived(r.indexOf(Math.max(...r)));
	const goldTop = gold.indexOf(Math.max(...gold));

	// ── Step 3: policy optimisation ────────────────────────────────────────────────────
	const BETAS = [0, 0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1, 2];
	const RL_STEPS = 200;
	const ETA = 0.05;
	let betaIdx = $state(2);
	let rlStep = $state(0);
	const beta = $derived(BETAS[betaIdx]);
	const traj = $derived(optimisePolicy(ref, r, beta, RL_STEPS, ETA));
	const pi = $derived(traj[rlStep]);

	const point = (p: number[]) => ({
		d: Math.sqrt(Math.max(0, kl(p, ref))),
		proxy: expectation(p, r) - rRef,
		gold: expectation(p, gold) - goldRef
	});
	const now = $derived(point(pi));
	const meanLength = $derived(
		expectation(
			pi,
			candidates.map((c) => c.tokens)
		)
	);
	// The whole path every β travels along: π ∝ π_ref·exp(λ·r̂), λ from 0 upwards.
	const frontier = $derived(Array.from({ length: 201 }, (_, i) => point(tilted(ref, r, i * 0.1))));
	const stop = $derived(beta > 0 ? point(tilted(ref, r, 1 / beta)) : undefined);
	const peak = $derived(frontier.reduce((best, p) => (p.gold > best.gold ? p : best)));

	// Frontier chart geometry.
	const FW = 520;
	const FH = 230;
	const fm = { t: 12, r: 14, b: 34, l: 40 };
	const fx = scaleLinear()
		.domain([0, 2.05])
		.range([fm.l, FW - fm.r]);
	const fy = $derived(
		scaleLinear()
			.domain([
				Math.min(-0.4, ...frontier.map((p) => p.gold)),
				Math.max(1.6, ...frontier.map((p) => p.proxy)) * 1.06
			])
			.range([FH - fm.b, fm.t])
			.nice()
	);
	type Pt = { d: number; proxy: number; gold: number };
	const curve = (key: 'proxy' | 'gold') =>
		line<Pt>()
			.x((p) => fx(p.d))
			.y((p) => fy(p[key]))(frontier) ?? '';

	// Feature plane geometry: x = length in tokens, y = correctness.
	const PW = 520;
	const PH = 250;
	const pm = { t: 12, r: 14, b: 34, l: 44 };
	const PLANE_MAX = MAX_LENGTH + 0.3; // a little room so the longest answer isn't cut by the frame
	const px = scaleLinear()
		.domain([0, PLANE_MAX * 100])
		.range([pm.l, PW - pm.r]);
	const py = scaleLinear()
		.domain([-0.12, 1.12])
		.range([PH - pm.b, pm.t]);
	const COLS = 30;
	const ROWS = 12;
	const cells = Array.from({ length: COLS * ROWS }, (_, i) => {
		const cx = i % COLS;
		const cy = Math.floor(i / COLS);
		const len = ((cx + 0.5) / COLS) * PLANE_MAX;
		const cor = -0.12 + ((cy + 0.5) / ROWS) * 1.24;
		const u = labelerUtility([Math.min(1, Math.max(0, cor)), len]);
		return {
			x: px((cx / COLS) * PLANE_MAX * 100),
			y: py(-0.12 + ((cy + 1) / ROWS) * 1.24),
			o: Math.max(0, u / 3) ** 1.3 * 0.7
		};
	});
	const cellW = (PW - pm.l - pm.r) / COLS + 0.5;
	const cellH = (PH - pm.t - pm.b) / ROWS + 0.5;
	const dots = $derived(data.slice(0, 140).map((c) => c.a));
	const toPx = ([cor, len]: Features) => [px(len * 100), py(cor)] as const;

	// Contour lines of the reward model: w·x = k, drawn as long segments and clipped to the plot.
	const contours = $derived.by(() => {
		const n2 = w[0] * w[0] + w[1] * w[1];
		if (n2 < 1e-6) return [];
		const corner = [
			reward(w, [0, 0]),
			reward(w, [1, 0]),
			reward(w, [0, PLANE_MAX]),
			reward(w, [1, PLANE_MAX])
		];
		const lo = Math.min(...corner);
		const hi = Math.max(...corner);
		return Array.from({ length: 7 }, (_, i) => {
			const k = lo + ((i + 0.5) / 7) * (hi - lo);
			const p0: Features = [(k * w[0]) / n2, (k * w[1]) / n2];
			const t = [-w[1], w[0]];
			const s = 20 / Math.sqrt(n2);
			const a = toPx([p0[0] + s * t[0], p0[1] + s * t[1]]);
			const b = toPx([p0[0] - s * t[0], p0[1] - s * t[1]]);
			return { x1: a[0], y1: a[1], x2: b[0], y2: b[1] };
		});
	});
	// "Uphill" for the reward model, perpendicular to its contours in pixel space.
	const uphill = $derived.by(() => {
		const sx = px(100) - px(0);
		const sy = py(0) - py(1);
		const nx = w[1] / sx;
		const ny = -w[0] / sy;
		const norm = Math.hypot(nx, ny);
		if (norm < 1e-9) return undefined;
		const [ox, oy] = [px(255), py(0.42)];
		return { x1: ox, y1: oy, x2: ox + (46 * nx) / norm, y2: oy + (46 * ny) / norm };
	});

	const signed = (v: number, digits = 2) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(digits);
	const pctOf = (v: number, max: number) => `${Math.min(50, (50 * Math.abs(v)) / max)}%`;
	const SCORE_MAX = 3.5;
</script>

<div class="lab">
	<p class="hint">
		This is an experiment about the reward model: change which answers it has seen compared, then
		see what it learns to reward and where that takes the model that answers.
	</p>
	<div class="card setting">
		<p class="prompt"><span class="eyebrow">Prompt</span> <strong>{prompt}</strong></p>
		<p class="eyebrow sub">Eight answers the SFT model might give</p>
		<ol class="answers">
			{#each candidates as c (c.id)}
				<li>
					<span class="badge">{c.id}</span>
					<div>
						<p class="name">
							{c.name}
							<span class="meta">{c.tokens} tokens · correctness {c.correct.toFixed(1)}</span>
						</p>
						<p class="text">{c.text}</p>
					</div>
				</li>
			{/each}
		</ol>
	</div>

	<div class="card step">
		<p class="eyebrow">Step 2 · Train a reward model on human comparisons</p>
		<div class="cols">
			<div class="col">
				<div class="controls">
					<Slider
						label="comparisons"
						bind:value={nIdx}
						min={0}
						max={NS.length - 1}
						step={1}
						format={(i) => NS[i].toLocaleString('en-US')}
					/>
					<div class="group" role="group" aria-label="Which answers were compared">
						<button class="btn" aria-pressed={!iterated} onclick={() => (iterated = false)}
							>SFT answers only</button
						>
						<button class="btn" aria-pressed={iterated} onclick={() => (iterated = true)}
							>+ answers of any length</button
						>
					</div>
				</div>
				<StepControls
					bind:step={rmStep}
					max={RM_STEPS}
					name="Reward model training step"
					interval={30}
					label="Step"
				/>
				<LossCurve
					series={[
						{
							name: 'answers like its training data',
							color: 'var(--c-reward)',
							values: accSft
						},
						{ name: 'long answers (200+ tokens)', color: 'var(--c-rejected)', values: accLong },
						{
							name: 'best possible on noisy labels',
							color: 'var(--ink-3)',
							values: accSft.map(() => ceiling),
							dashed: true
						}
					]}
					step={rmStep}
					yMin={0.45}
					yMax={0.8}
					yLabel="agreement with labelers"
					xLabel="reward-model training step"
					height={170}
				/>
				<p class="formula-line">
					r̂(answer) = <strong>{w[0].toFixed(2)}</strong> · correctness
					{w[1] < 0 ? '−' : '+'}
					<strong>{Math.abs(w[1]).toFixed(2)}</strong> · (tokens / 100)
				</p>
			</div>
			<div class="col">
				<p class="eyebrow sub">Scores, relative to the average SFT answer</p>
				<ul class="scores">
					{#each candidates as c, i (c.id)}
						{@const g = gold[i] - goldRef}
						{@const s = r[i] - rRef}
						<li>
							<span class="badge">{c.id}</span>
							<span class="rowname">{c.name}</span>
							<span class="div">
								<span
									class="bar gold"
									class:neg={g < 0}
									style:width={pctOf(g, SCORE_MAX)}
									title={`labelers: ${signed(g)}`}
								></span>
								<span
									class="bar rm"
									class:neg={s < 0}
									style:width={pctOf(s, SCORE_MAX)}
									title={`reward model: ${signed(s)}`}
								></span>
							</span>
							<span class="num">{signed(g, 1)} / {signed(s, 1)}</span>
						</li>
					{/each}
				</ul>
				<ul class="legend">
					<li><span class="sw gold"></span>labelers' own utility (hidden)</li>
					<li><span class="sw rm"></span>reward model r̂</li>
				</ul>
				<p class="hint">
					Labelers like <strong>{candidates[goldTop].id}</strong> best.
					{#if rmStep === 0}
						The untrained reward model scores everything 0.
					{:else if rmTop === goldTop}
						So does the reward model.
					{:else}
						The reward model's favourite is <strong>{candidates[rmTop].id}</strong>
						({candidates[rmTop].name.toLowerCase()}).
					{/if}
				</p>
			</div>
		</div>
	</div>

	<div class="card step">
		<p class="eyebrow">Step 3 · Optimise the policy against the reward model</p>
		<p class="hint">
			Exact policy update on eight answers: no sampling, critic or clipping. What PPO does instead
			is in
			<a href="#ppos-clipped-step">PPO's clipped step</a>.
		</p>
		<div class="cols">
			<div class="col">
				<div class="controls">
					<Slider
						label="KL coefficient β"
						bind:value={betaIdx}
						min={0}
						max={BETAS.length - 1}
						step={1}
						format={(i) => (BETAS[i] === 0 ? '0 (no leash)' : String(BETAS[i]))}
					/>
				</div>
				<StepControls
					bind:step={rlStep}
					max={RL_STEPS}
					name="Policy training step"
					interval={40}
					label="Step"
				/>
				<p class="eyebrow sub">Probability of each answer</p>
				<ul class="probs">
					{#each candidates as c, i (c.id)}
						<li>
							<span class="badge">{c.id}</span>
							<span class="rowname">{c.name}</span>
							<span class="track">
								<span class="fill" style:width={`${100 * pi[i]}%`}></span>
								<span class="reftick" style:left={`${100 * ref[i]}%`}></span>
							</span>
							<span class="num">{pct(pi[i])}</span>
						</li>
					{/each}
				</ul>
				<ul class="legend">
					<li><span class="sw pol"></span>current policy</li>
					<li><span class="sw tick"></span>SFT policy π_ref</li>
				</ul>
				<dl class="stats">
					<div>
						<dt>reward model score</dt>
						<dd class="c-rm">{signed(now.proxy)}</dd>
					</div>
					<div>
						<dt>labelers' utility</dt>
						<dd class="c-gold">{signed(now.gold)}</dd>
					</div>
					<div>
						<dt>KL(π ‖ π_ref)</dt>
						<dd>{(now.d * now.d).toFixed(2)} nats</dd>
					</div>
					<div>
						<dt>mean length</dt>
						<dd>
							{meanLength.toFixed(0)} tok
							<small>was {refLength.toFixed(0)}</small>
						</dd>
					</div>
				</dl>
			</div>
			<div class="col">
				<svg
					viewBox={`0 0 ${FW} ${FH}`}
					class="chart"
					role="img"
					aria-label="Reward-model score and labelers' utility against distance from the SFT policy"
				>
					{#each fy.ticks(5) as tk (tk)}
						<line
							x1={fm.l}
							x2={FW - fm.r}
							y1={fy(tk)}
							y2={fy(tk)}
							class="grid"
							class:zero={tk === 0}
						/>
						<text x={fm.l - 6} y={fy(tk) + 4} class="tick" text-anchor="end">{tk}</text>
					{/each}
					{#each fx.ticks(4) as tk (tk)}
						<text x={fx(tk)} y={FH - fm.b + 14} class="tick" text-anchor="middle">{tk}</text>
					{/each}
					<text x={(fm.l + FW - fm.r) / 2} y={FH - 4} class="axis" text-anchor="middle"
						>distance from the SFT policy, √KL(π ‖ π_ref)</text
					>
					<text
						x="10"
						y={fm.t + 4}
						class="axis"
						transform={`rotate(-90 10 ${fm.t + 4})`}
						text-anchor="end">gain over SFT</text
					>
					{#if stop}
						<line x1={fx(stop.d)} x2={fx(stop.d)} y1={fm.t} y2={FH - fm.b} class="stopline" />
						<text
							x={fx(stop.d) + (stop.d > 1.5 ? -5 : 5)}
							y={fm.t + 9}
							class="tick"
							text-anchor={stop.d > 1.5 ? 'end' : 'start'}>β = {beta} converges here</text
						>
					{/if}
					<path d={curve('proxy')} class="curve rm" />
					<path d={curve('gold')} class="curve gold" />
					{#if peak.d > 0.02}
						<line
							x1={fx(peak.d)}
							x2={fx(peak.d)}
							y1={fy(peak.gold) - 5}
							y2={fy(peak.gold) + 5}
							class="peak"
						/>
					{/if}
					<circle cx={fx(now.d)} cy={fy(now.proxy)} r="5" class="dot rm" />
					<circle cx={fx(now.d)} cy={fy(now.gold)} r="5" class="dot gold" />
				</svg>
				<ul class="legend">
					<li><span class="sw rm line"></span>what the reward model reports</li>
					<li><span class="sw gold line"></span>what labelers would say</li>
				</ul>

				<svg
					viewBox={`0 0 ${PW} ${PH}`}
					class="chart plane"
					role="img"
					aria-label="The eight answers by length and correctness, with the reward model's training data and contour lines"
				>
					<defs>
						<clipPath id="rlhf-plane-clip">
							<rect x={pm.l} y={pm.t} width={PW - pm.l - pm.r} height={PH - pm.t - pm.b} />
						</clipPath>
						<marker
							id="rlhf-arrow"
							viewBox="0 0 10 10"
							refX="8"
							refY="5"
							markerWidth="7"
							markerHeight="7"
							orient="auto-start-reverse"
						>
							<path d="M0,0 L10,5 L0,10 z" class="arrowhead" />
						</marker>
					</defs>
					<g clip-path="url(#rlhf-plane-clip)">
						{#each cells as c, i (i)}
							<rect x={c.x} y={c.y} width={cellW} height={cellH} class="cell" fill-opacity={c.o} />
						{/each}
						{#each dots as d, i (i)}
							<circle cx={px(d[1] * 100)} cy={py(d[0])} r="1.8" class="datum" />
						{/each}
						{#each contours as c, i (i)}
							<line {...c} class="contour" />
						{/each}
						{#if uphill}
							<line {...uphill} class="uphill" marker-end="url(#rlhf-arrow)" />
						{/if}
						{#each candidates as c, i (c.id)}
							<circle
								cx={px(c.tokens)}
								cy={py(c.correct)}
								r={7 + 22 * Math.sqrt(pi[i])}
								class="bubble"
							/>
							<text x={px(c.tokens)} y={py(c.correct) + 4} class="blabel" text-anchor="middle"
								>{c.id}</text
							>
						{/each}
					</g>
					<rect
						x={pm.l}
						y={pm.t}
						width={PW - pm.l - pm.r}
						height={PH - pm.t - pm.b}
						class="frame"
					/>
					{#each [0, 100, 200, 300, 400] as tk (tk)}
						<text x={px(tk)} y={PH - pm.b + 14} class="tick" text-anchor="middle">{tk}</text>
					{/each}
					{#each [0, 0.5, 1] as tk (tk)}
						<text x={pm.l - 6} y={py(tk) + 4} class="tick" text-anchor="end">{tk}</text>
					{/each}
					<text x={(pm.l + PW - pm.r) / 2} y={PH - 4} class="axis" text-anchor="middle"
						>answer length (tokens)</text
					>
					<text
						x="10"
						y={pm.t + 4}
						class="axis"
						transform={`rotate(-90 10 ${pm.t + 4})`}
						text-anchor="end">correctness</text
					>
				</svg>
				<ul class="legend">
					<li><span class="sw gold"></span>greener = labelers like it more</li>
					<li><span class="sw rm line dashed"></span>reward-model contours, arrow = “better”</li>
					<li><span class="sw datum"></span>answers the reward model was trained on</li>
					<li><span class="sw pol round"></span>the eight answers, area = π</li>
				</ul>
			</div>
		</div>
	</div>

	<p class="illustrative">
		A live toy, not a recording of a real model. The labelers are a hidden utility over two
		hand-assigned features (correctness, and length with a sweet spot at 200 tokens); their
		comparisons are sampled with Bradley–Terry noise. The reward model is a two-weight linear model
		trained by real gradient descent on those comparisons. The policy is a categorical distribution
		over the eight answers, updated with an exact natural-gradient step on r̂ − β · log(π/π_ref)
		(each logit moves by its expected advantage): no sampling noise, no critic, no clipping. The
		dashed marker is where training with the chosen β ends up if it runs long enough; 200 steps
		don't always get there.
	</p>
</div>

<style>
	.lab {
		display: flex;
		flex-direction: column;
		gap: 14px;
	}
	.card {
		padding: 14px 16px;
		min-width: 0;
	}
	.eyebrow {
		margin: 0;
	}
	.eyebrow.sub {
		margin: 6px 0 4px;
		font-size: 11px;
	}
	.prompt {
		margin: 0 0 4px;
		font-size: 1.05rem;
		display: flex;
		flex-wrap: wrap;
		gap: 4px 10px;
		align-items: baseline;
	}
	.answers {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
	}
	@media (max-width: 980px) {
		.answers {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 560px) {
		.answers {
			grid-template-columns: 1fr;
		}
	}
	.answers li {
		display: flex;
		gap: 8px;
		background: var(--surface-2);
		border-radius: 8px;
		padding: 8px 10px;
		min-width: 0;
	}
	.badge {
		flex: none;
		display: inline-grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--ink);
		color: var(--bg);
		font-family: var(--mono);
		font-size: 11px;
		font-weight: 600;
	}
	.name {
		margin: 0;
		font-size: 13px;
		font-weight: 600;
		display: flex;
		flex-direction: column;
	}
	.meta {
		font-family: var(--mono);
		font-size: 11px;
		font-weight: 400;
		color: var(--ink-3);
	}
	.text {
		margin: 4px 0 0;
		font-size: 12.5px;
		line-height: 1.45;
		color: var(--ink-2);
	}
	.step {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.cols {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 22px;
		align-items: start;
	}
	@media (max-width: 860px) {
		.cols {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.col {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 10px 20px;
		align-items: flex-end;
	}
	.controls :global(.slider) {
		max-width: 260px;
	}
	.group {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.formula-line {
		margin: 0;
		padding: 8px 10px;
		background: var(--surface-2);
		border-radius: 8px;
		font-family: var(--mono);
		font-size: 12.5px;
	}
	.scores,
	.probs,
	.legend {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.scores,
	.probs {
		display: grid;
		gap: 4px;
	}
	.scores li,
	.probs li {
		display: grid;
		grid-template-columns: 20px minmax(64px, 132px) 1fr 84px;
		align-items: center;
		gap: 8px;
		font-size: 12.5px;
	}
	.probs li {
		grid-template-columns: 20px minmax(64px, 132px) 1fr 48px;
	}
	.rowname {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--ink-2);
	}
	.num {
		font-family: var(--mono);
		font-size: 11.5px;
		text-align: right;
		color: var(--ink-2);
		white-space: nowrap;
	}
	.div {
		position: relative;
		height: 18px;
		background: var(--surface-2);
		border-radius: 3px;
	}
	.div::after {
		content: '';
		position: absolute;
		left: 50%;
		top: -1px;
		bottom: -1px;
		border-left: 1px solid var(--ink-3);
	}
	.bar {
		position: absolute;
		left: 50%;
		height: 7px;
		border-radius: 0 2px 2px 0;
		transition: width 0.15s;
	}
	.bar.neg {
		left: auto;
		right: 50%;
		border-radius: 2px 0 0 2px;
	}
	.bar.gold {
		top: 1px;
		background: var(--c-chosen);
	}
	.bar.rm {
		bottom: 1px;
		background: var(--c-reward);
	}
	.track {
		position: relative;
		height: 12px;
		background: var(--surface-2);
		border-radius: 3px;
	}
	.fill {
		display: block;
		height: 100%;
		background: var(--c-instruct);
		border-radius: 3px;
	}
	.reftick {
		position: absolute;
		top: -3px;
		bottom: -3px;
		border-left: 2px solid var(--c-ref);
	}
	.legend {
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
		width: 12px;
		height: 8px;
		border-radius: 2px;
		flex: none;
	}
	.sw.gold {
		background: var(--c-chosen);
	}
	.sw.rm {
		background: var(--c-reward);
	}
	.sw.pol {
		background: var(--c-instruct);
	}
	.sw.round {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		opacity: 0.6;
	}
	.sw.line {
		height: 0;
		width: 16px;
		background: none;
		border-top: 2.5px solid;
		border-radius: 0;
	}
	.sw.rm.line {
		border-color: var(--c-reward);
	}
	.sw.gold.line {
		border-color: var(--c-chosen);
	}
	.sw.dashed {
		border-top-style: dashed;
	}
	.sw.tick {
		width: 0;
		height: 12px;
		border-left: 2px solid var(--c-ref);
		border-radius: 0;
	}
	.sw.datum {
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--ink-3);
	}
	.hint {
		margin: 0;
		font-size: 13px;
		color: var(--ink-2);
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 8px;
		margin: 2px 0 0;
	}
	.stats div {
		background: var(--surface-2);
		border-radius: 8px;
		padding: 8px 10px;
	}
	dt {
		font-size: 11.5px;
		color: var(--ink-3);
	}
	dd {
		margin: 2px 0 0;
		font-family: var(--mono);
		font-size: 17px;
		font-weight: 600;
	}
	dd small {
		font-size: 11px;
		font-weight: 400;
		color: var(--ink-3);
	}
	.c-rm {
		color: var(--c-reward);
	}
	.c-gold {
		color: var(--c-chosen);
	}
	.chart {
		width: 100%;
		height: auto;
		display: block;
		font-family: var(--font);
	}
	.plane {
		margin-top: 6px;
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
	.curve {
		fill: none;
		stroke-width: 2.4;
	}
	.curve.rm,
	.contour,
	.uphill {
		stroke: var(--c-reward);
	}
	.curve.gold,
	.peak {
		stroke: var(--c-chosen);
	}
	.peak {
		stroke-width: 2;
	}
	.dot {
		stroke: var(--surface);
		stroke-width: 1.5;
	}
	.dot.rm,
	.arrowhead {
		fill: var(--c-reward);
	}
	.dot.gold {
		fill: var(--c-chosen);
	}
	.stopline {
		stroke: var(--ink-3);
		stroke-dasharray: 3 3;
	}
	.cell {
		fill: var(--c-chosen);
	}
	.datum {
		fill: var(--ink-3);
		fill-opacity: 0.7;
	}
	.contour {
		stroke-width: 1.2;
		stroke-dasharray: 5 4;
		opacity: 0.85;
	}
	.uphill {
		stroke-width: 2.4;
	}
	.bubble {
		fill: var(--c-instruct);
		fill-opacity: 0.4;
		stroke: var(--c-instruct);
		stroke-width: 1.5;
	}
	.blabel {
		font-size: 11px;
		font-weight: 700;
		font-family: var(--mono);
		fill: var(--ink);
	}
	.frame {
		fill: none;
		stroke: var(--line);
	}
	.illustrative {
		margin: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.bar {
			transition: none;
		}
	}
</style>
