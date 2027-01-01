<script lang="ts">
	import LossCurve from '#lib/components/LossCurve.svelte';
	import PolicyBars, { type PolicyRow } from '#lib/components/PolicyBars.svelte';
	import StepControls from '#lib/components/StepControls.svelte';
	import { attempts, checkers, question, solved, type Checker } from '#lib/data/rlvr.js';
	import { trainGrpo } from '#lib/math/grpo.js';

	const STEPS = 80;
	const GROUP = 8;
	const SEEDS = 8;
	const ref = attempts.map((a) => a.ref);

	let checker: Checker = $state('strict');
	let seed = $state(1);
	let step = $state(0);

	const reward = $derived(attempts.map((a) => checkers[checker](a.text)));
	const run = $derived(trainGrpo(ref, reward, { steps: STEPS, groupSize: GROUP, eta: 0.6, seed }));
	const pi = $derived(run.pi[step]);
	const group = $derived(step < STEPS ? run.groups[step] : null);
	const passRate = $derived(run.pi.map((p) => p.reduce((a, x, i) => a + x * reward[i], 0)));
	const solvedRate = $derived(
		run.pi.map((p) => p.reduce((a, x, i) => a + (solved[attempts[i].id] ? x : 0), 0))
	);
	const rows: PolicyRow[] = $derived(
		attempts.map((a, i) => ({
			id: a.id,
			text: a.text,
			tag: reward[i] ? 'checker: 1' : 'checker: 0',
			color: reward[i] ? 'var(--c-chosen)' : 'var(--c-rejected)'
		}))
	);
	const noSignal = $derived(group !== null && group.advantages.every((a) => a === 0));
	const gap = $derived(passRate[step] - solvedRate[step]);
	const pct = (v: number) => `${(100 * v).toFixed(0)}%`;
	const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
</script>

<div class="lab-stack">
	<div class="card">
		<p class="lab-prompt"><span class="eyebrow">Prompt</span> <strong>{question}</strong></p>
		<p class="lab-note">
			There are five fixed answers. Training can only move probability among them, so this shows
			what a checker rewards, not how a model discovers new reasoning.
		</p>
		<div class="lab-controls">
			<div class="btn-group" role="group" aria-label="Checker">
				<button class="btn" aria-pressed={checker === 'strict'} onclick={() => (checker = 'strict')}
					>Strict: boxed answer equals 408</button
				>
				<button class="btn" aria-pressed={checker === 'lax'} onclick={() => (checker = 'lax')}
					>Lax: “408” appears anywhere</button
				>
			</div>
			<button
				class="btn"
				onclick={() => {
					seed = (seed % SEEDS) + 1;
				}}>Other random draws ({seed}/{SEEDS})</button
			>
		</div>
		<StepControls bind:step max={STEPS} name="RL training step" interval={120} label="Step" />
		<div class="lab-cols">
			<div class="lab-col">
				<p class="eyebrow">Probability of each answer</p>
				<PolicyBars {rows} {pi} {ref} label="Probability of each answer" />
				<ul class="key-list">
					<li>
						<span class="sw" style:--kc="var(--c-ref)" style:width="3px"></span>before RL
					</li>
				</ul>
			</div>
			<div class="lab-col">
				<p class="eyebrow">One step: sample 8, check, compare with the group</p>
				{#if group}
					<ul class="group" aria-label="Sampled group with rewards and advantages">
						{#each group.samples as y, k (k)}
							{@const a = group.advantages[k]}
							<li>
								<span class="badge">{attempts[y].id}</span>
								<span class="r" class:ok={group.rewards[k] === 1}>r = {group.rewards[k]}</span>
								<span class="a" class:up={a > 0} class:down={a < 0}>A = {signed(a)}</span>
							</li>
						{/each}
					</ul>
				{/if}
				<p class="lab-note">
					{#if !group}
						Training is over: no group is sampled at the last step.
					{:else if noSignal}
						Every reward in this group is the same, so every advantage is 0 and this step teaches
						nothing.
					{:else}
						Answers above the group average (A &gt; 0) are pushed up, those below it down.
						Probabilities must add up to 1, so a rewarded answer can still lose ground to another
						that was sampled and rewarded more often.
					{/if}
				</p>
				<p class="eyebrow">Probability over training</p>
				<LossCurve
					series={[
						{ name: 'passes the checker', color: 'var(--c-reward)', values: passRate },
						{ name: 'actually answers 408', color: 'var(--c-chosen)', values: solvedRate }
					]}
					{step}
					yMin={0}
					yMax={1}
					yLabel="probability"
					height={170}
				/>
				<p class="lab-note">
					{#if checker === 'strict'}
						The strict checker rewards only A. D has the right number but not the box the prompt
						asked for, so it gets 0: correct arithmetic, incomplete instruction. That is why the two
						curves start apart.
					{:else if step > 0 && gap > 0.1}
						<strong
							>{pct(passRate[step])} pass, but only {pct(solvedRate[step])} answer the question.</strong
						> Listing candidates satisfies the lax checker, so training has no reason to drop it.
					{:else}
						The lax checker accepts E, which lists five candidates and commits to none. Press play,
						then try other random draws.
					{/if}
				</p>
			</div>
		</div>
	</div>
	<p class="illustrative">
		A live toy, not a recording of a real model. The five answers and their starting probabilities
		are hand-written. The two checkers really run on the text, groups are really sampled, and each
		step is a plain policy-gradient update with GRPO's advantages, without ratio clipping or a KL
		term. A real model generates new text at every step and learns from thousands of prompts.
	</p>
</div>

<style>
	.group {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 6px;
	}
	@media (max-width: 480px) {
		.group {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.group li {
		display: grid;
		justify-items: center;
		gap: 2px;
		padding: 7px 4px;
		background: var(--surface-2);
		border-radius: 8px;
		font-family: var(--mono);
		font-size: 12px;
		color: var(--ink-2);
	}
	.badge {
		display: inline-grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--ink);
		color: var(--bg);
		font-size: 11px;
		font-weight: 600;
	}
	.r.ok,
	.a.up {
		color: var(--c-chosen);
	}
	.a.down {
		color: var(--c-rejected);
	}
	.a {
		font-weight: 600;
	}
</style>
