<script lang="ts">
	import Slider from '#lib/components/Slider.svelte';
	import {
		add,
		makeToy,
		relLoss,
		slerp,
		taskArithmetic,
		taskVector,
		ties
	} from '#lib/math/merging.js';

	const N = 48;
	const METHODS = [
		{ id: 'avg', label: 'Average' },
		{ id: 'sum', label: 'Sum' },
		{ id: 'ties', label: 'TIES' },
		{ id: 'slerp', label: 'SLERP' }
	] as const;
	type Method = (typeof METHODS)[number]['id'];
	const CONFLICTS = [0, 6, 12];

	let method: Method = $state('avg');
	let cIdx = $state(0);
	let keep = $state(0.5);

	const conflict = $derived(CONFLICTS[cIdx]);
	const toy = $derived(makeToy({ n: N, seed: 4, conflict }));
	const tauA = $derived(taskVector(toy.ftA, toy.base));
	const tauB = $derived(taskVector(toy.ftB, toy.base));
	const merged = $derived(
		method === 'avg'
			? taskArithmetic([tauA, tauB], 0.5)
			: method === 'sum'
				? taskArithmetic([tauA, tauB], 1)
				: method === 'ties'
					? ties([tauA, tauB], keep)
					: slerp(tauA, tauB, 0.5)
	);
	const learned = (tau: number[]) => {
		const theta = add(toy.base, tau);
		return [1 - relLoss(toy.A, theta, toy.base), 1 - relLoss(toy.B, theta, toy.base)];
	};
	const models = $derived([
		{ name: 'Model A', tau: tauA, color: 'var(--c-instruct)' },
		{ name: 'Model B', tau: tauB, color: 'var(--c-lora)' },
		{ name: 'Merged', tau: merged, color: 'var(--c-ref)' }
	]);
	const scores = $derived(models.map((m) => ({ ...m, s: learned(m.tau) })));
	const pct = (v: number) =>
		v < 0 ? `−${(100 * -v).toFixed(0)}%, worse than base` : `${(100 * v).toFixed(0)}%`;
	const both = $derived(scores[2].s);

	const W = 560;
	const H = 64;
	const bw = W / N;
	const scale = (v: number) => (Math.min(Math.abs(v), 2.2) / 2.2) * (H / 2 - 2);
</script>

<div class="lab-stack">
	<div class="card">
		<div class="lab-controls">
			<div class="btn-group" role="group" aria-label="Merging method">
				{#each METHODS as m (m.id)}
					<button class="btn" aria-pressed={method === m.id} onclick={() => (method = m.id)}
						>{m.label}</button
					>
				{/each}
			</div>
			<Slider
				label="Weights the two skills fight over"
				bind:value={cIdx}
				min={0}
				max={2}
				step={1}
				format={(i) => `${CONFLICTS[i]} of ${N}`}
			/>
			{#if method === 'ties'}
				<Slider
					label="Share of changes kept"
					bind:value={keep}
					min={0.2}
					max={0.8}
					step={0.1}
					format={(v) => `${(100 * v).toFixed(0)}%`}
				/>
			{/if}
		</div>
		<p class="lab-note">
			The slider sets how many weights the two skills want to move in opposite directions. At 0 they
			need different weights, but fine-tuning also nudges the other weights at random, so each model
			can end up a little better or worse at the skill it was not trained on. Try this: keep one
			method, change the number of disputed weights, and see what each skill loses.
		</p>
		<div class="lab-cols">
			<div class="lab-col">
				<p class="eyebrow">What changed in each of the {N} weights, compared with the base</p>
				{#each models as mo (mo.name)}
					<div class="strip">
						<span class="name">{mo.name}</span>
						<svg
							viewBox={`0 0 ${W} ${H}`}
							class="plot"
							role="img"
							aria-label={`Weight changes of ${mo.name}`}
						>
							{#if conflict}
								<rect x="0" y="0" width={bw * conflict} height={H} class="clash" />
							{/if}
							<line x1="0" x2={W} y1={H / 2} y2={H / 2} class="grid" />
							{#each mo.tau as v, i (i)}
								<rect
									x={i * bw + 1}
									width={bw - 2}
									y={v >= 0 ? H / 2 - scale(v) : H / 2}
									height={scale(v)}
									fill={mo.color}
								/>
							{/each}
						</svg>
					</div>
				{/each}
				{#if conflict}
					<ul class="key-list">
						<li>
							<span class="sw clash-key"></span>both skills need these weights, in opposite
							directions
						</li>
					</ul>
				{/if}
			</div>
			<div class="lab-col">
				<p class="eyebrow">How much of each skill is there</p>
				<table class="scores">
					<thead><tr><th></th><th>skill A</th><th>skill B</th></tr></thead>
					<tbody>
						{#each scores as r (r.name)}
							<tr>
								<th>{r.name}</th>
								{#each r.s as v, k (k)}
									<td>
										<span class="track"
											><span
												class="fill"
												style:width={`${100 * Math.max(0, v)}%`}
												style:background={r.color}
											></span></span
										>
										<span class="num">{pct(v)}</span>
									</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
				<p class="lab-note">
					{#if conflict === 0 && method === 'avg'}
						Averaging also halves every change, so each skill is only partly there. Try the sum.
					{:else if conflict === 0 && method === 'sum'}
						The two skills use different weights, so adding both changes keeps both. This is the
						lucky case.
					{:else if conflict === 0 && method === 'ties'}
						TIES drops each model's smallest changes. A change that survives in only one model keeps
						its full size. Keep too few and real changes are lost; keep many and the other model's
						random drift is averaged in.
					{:else if conflict === 0}
						SLERP moves along an arc instead of a straight line. The result is longer than the
						average, so more of each skill is left.
					{:else if method === 'ties'}
						TIES picks one direction per weight. Model A made the larger changes on the disputed
						weights, so where a change survives trimming, A wins and skill B pays. A weight trimmed
						in both models stays as in the base.
					{:else}
						On the disputed weights the changes partly cancel out. The result is a compromise, and
						neither skill is complete.
					{/if}
				</p>
				{#if conflict > 0}
					<p class="lab-note">
						<strong>No method here keeps both skills in full</strong> ({pct(both[0])} and {pct(
							both[1]
						)}). When two skills need opposite values of the same weight, no formula can give both.
					</p>
				{/if}
			</div>
		</div>
	</div>
	<p class="illustrative">
		A toy with {N} weights and made-up skills, not a real model. Each skill is a target for some of the
		weights; the percentage is how much of the base model's error on it is gone, and a negative one means
		that the error grew. The merging formulas are the real ones, with SLERP applied to the changes, not
		to the full weights.
	</p>
</div>

<style>
	.strip {
		display: grid;
		grid-template-columns: 62px 1fr;
		gap: 8px;
		align-items: center;
	}
	.name {
		font-size: 13px;
		font-weight: 600;
	}
	.clash {
		fill: var(--c-rejected);
		fill-opacity: 0.14;
	}
	.clash-key {
		background: var(--c-rejected);
		opacity: 0.35;
	}
	.scores {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
		table-layout: fixed;
	}
	.scores th {
		text-align: left;
		font-weight: 600;
		padding: 4px 6px 4px 0;
	}
	.scores td {
		padding: 4px 10px 4px 0;
	}
	.track {
		display: block;
		height: 9px;
		background: var(--surface-2);
		border-radius: 3px;
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: 3px;
	}
	.num {
		font-family: var(--mono);
		font-size: 12px;
		color: var(--ink-2);
	}
</style>
