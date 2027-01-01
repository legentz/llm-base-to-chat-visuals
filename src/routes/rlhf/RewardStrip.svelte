<script lang="ts">
	import Slider from '#lib/components/Slider.svelte';
	import TokenChip from '#lib/components/TokenChip.svelte';
	import { stripScore, stripTokens } from '#lib/data/rlhf.js';
	import { tokenRewards } from '#lib/math/rlhf.js';

	const BETAS = [0, 0.02, 0.05, 0.1, 0.2, 0.5];
	let bIdx = $state(4);
	const beta = $derived(BETAS[bIdx]);

	const logPi = stripTokens.map((t) => Math.log(t.pi));
	const logRef = stripTokens.map((t) => Math.log(t.ref));
	const logRatio = logPi.map((lp, i) => lp - logRef[i]);
	const sumRatio = logRatio.reduce((a, b) => a + b, 0);
	const rewards = $derived(tokenRewards(logPi, logRef, stripScore, beta));
	const total = $derived(rewards.reduce((a, b) => a + b, 0));

	const PX = 42; // pixels per unit of reward
	const signed = (v: number) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2);
</script>

<figure class="card strip">
	<Slider
		label="KL coefficient β"
		bind:value={bIdx}
		min={0}
		max={BETAS.length - 1}
		step={1}
		format={(i) => String(BETAS[i])}
	/>
	<ol class="tokens">
		{#each stripTokens as t, i (i)}
			{@const last = i === stripTokens.length - 1}
			{@const rw = rewards[i]}
			<li title={`π = ${t.pi}, π_ref = ${t.ref}, log(π/π_ref) = ${signed(logRatio[i])}`}>
				<TokenChip token={t.text} variant="output" color="var(--c-instruct)" />
				<span class="ratio">{signed(logRatio[i])}</span>
				<span class="plot">
					<span
						class="bar"
						class:rm={last}
						class:neg={rw < 0}
						style:height={`${Math.min(rw < 0 ? 34 : 66, Math.abs(rw) * PX)}px`}
					></span>
				</span>
				<span class="val" class:rmv={last}>{signed(rw)}</span>
			</li>
		{/each}
	</ol>
	<p class="rowlabels">
		<span>middle row: log π/π_ref for that token</span>
		<span>bars and bottom row: its reward r<sub>t</sub></span>
	</p>
	<dl class="stats">
		<div>
			<dt>reward model score (last token)</dt>
			<dd class="c-rm">{signed(stripScore)}</dd>
		</div>
		<div>
			<dt>KL penalty, −β · Σ log π/π_ref</dt>
			<dd class="c-ref">{signed(-beta * sumRatio)}</dd>
		</div>
		<div>
			<dt>return of the whole answer</dt>
			<dd>{signed(total)}</dd>
		</div>
	</dl>
	<figcaption class="illustrative">
		Illustrative probabilities for one 11-token answer (assigned by hand, not measured). The sum of
		the log-ratios over a sampled answer, here {sumRatio.toFixed(2)} nats, is a one-sample estimate of
		KL(π ‖ π_ref). A single token can have a negative log-ratio (the full stop here): only the expectation
		over answers sampled from π is guaranteed to be non-negative.
	</figcaption>
</figure>

<style>
	.strip {
		padding: 14px 16px;
		margin: 1.5em 0;
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.strip :global(.slider) {
		max-width: 300px;
	}
	.tokens {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		gap: 2px;
		overflow-x: auto;
		padding-bottom: 4px;
	}
	li {
		flex: none;
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 44px;
	}
	.ratio,
	.val {
		font-family: var(--mono);
		font-size: 10.5px;
		color: var(--ink-3);
	}
	.val {
		color: var(--c-ref);
		font-weight: 600;
	}
	.val.rmv {
		color: var(--c-reward);
	}
	/* Zero line sits 66px from the top; bars grow up (positive) or down (negative) from it. */
	.plot {
		position: relative;
		width: 100%;
		height: 100px;
		background: linear-gradient(var(--ink-3), var(--ink-3)) 0 66px / 100% 1px no-repeat;
	}
	.bar {
		position: absolute;
		left: 30%;
		width: 40%;
		bottom: 34px;
		background: var(--c-ref);
		border-radius: 2px 2px 0 0;
		transition: height 0.2s;
	}
	.bar.neg {
		bottom: auto;
		top: 66px;
		border-radius: 0 0 2px 2px;
	}
	.bar.rm {
		background: var(--c-reward);
	}
	.rowlabels {
		margin: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 2px 16px;
		font-size: 12px;
		color: var(--ink-3);
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
		margin: 0;
	}
	@media (max-width: 560px) {
		.stats {
			grid-template-columns: 1fr;
		}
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
	.c-rm {
		color: var(--c-reward);
	}
	.c-ref {
		color: var(--c-ref);
	}
	figcaption {
		margin: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.bar {
			transition: none;
		}
	}
</style>
