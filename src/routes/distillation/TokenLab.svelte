<script lang="ts">
	import LossCurve from '#lib/components/LossCurve.svelte';
	import Slider from '#lib/components/Slider.svelte';
	import StepControls from '#lib/components/StepControls.svelte';
	import { candidates, context } from '#lib/data/distill.js';
	import { empirical, trainStudent } from '#lib/math/distill.js';
	import { kl } from '#lib/math/rlhf.js';
	import { softmax } from '#lib/math/sampling.js';

	const STEPS = 150;
	const LR = 0.5;
	const SEED = 1;
	const zT = candidates.map((c) => c.teacher);
	const zS = candidates.map((c) => c.student);
	const teacher = softmax(zT);

	type Signal = 'one' | 'many' | 'soft';
	const SIGNALS: { id: Signal; label: string; name: string; color: string }[] = [
		{ id: 'one', label: '1 sampled token', name: '1 token', color: 'var(--c-rejected)' },
		{ id: 'many', label: '64 sampled tokens', name: '64 tokens', color: 'var(--c-reward)' },
		{ id: 'soft', label: 'All probabilities', name: 'probabilities', color: 'var(--c-chosen)' }
	];
	let signal: Signal = $state('one');
	let T = $state(1);
	let step = $state(0);

	const target = $derived({
		one: empirical(teacher, 1, SEED),
		many: empirical(teacher, 64, SEED),
		soft: softmax(zT, T)
	});
	const runs = $derived({
		one: trainStudent(target.one, zS, STEPS, LR),
		many: trainStudent(target.many, zS, STEPS, LR),
		soft: trainStudent(target.soft, zS, STEPS, LR, T)
	});
	const student = $derived(runs[signal][step]);
	const curves = $derived(
		SIGNALS.map((s) => ({
			name: s.name,
			color: s.color,
			values: runs[s.id].map((p) => kl(teacher, p))
		}))
	);
	const pct = (v: number) => (v > 0 && v < 0.0005 ? '<0.1%' : `${(100 * v).toFixed(1)}%`);
</script>

<div class="lab-stack">
	<div class="card">
		<p class="lab-prompt"><span class="eyebrow">Context</span> <strong>{context} …</strong></p>
		<div class="lab-controls">
			<div class="btn-group" role="group" aria-label="What the student gets from the teacher">
				{#each SIGNALS as s (s.id)}
					<button class="btn" aria-pressed={signal === s.id} onclick={() => (signal = s.id)}
						>{s.label}</button
					>
				{/each}
			</div>
			{#if signal === 'soft'}
				<Slider
					label="Temperature T (training only)"
					bind:value={T}
					min={1}
					max={4}
					step={0.5}
					format={(v) => v.toFixed(1)}
				/>
			{/if}
		</div>
		<StepControls bind:step max={STEPS} name="Student training step" interval={50} label="Step" />
		<div class="lab-cols">
			<div class="lab-col">
				<p class="eyebrow">Next-token probabilities</p>
				<ul class="tokens">
					{#each candidates as c, i (c.token)}
						<li>
							<span class="tok">{c.token}</span>
							<span class="bars">
								<span class="bar"
									><i class="t" style:width={`${100 * teacher[i]}%`}></i><em>{pct(teacher[i])}</em
									></span
								>
								<span class="bar"
									><i class="g" style:width={`${100 * target[signal][i]}%`}></i><em
										>{pct(target[signal][i])}</em
									></span
								>
								<span class="bar"
									><i class="s" style:width={`${100 * student[i]}%`}></i><em>{pct(student[i])}</em
									></span
								>
							</span>
						</li>
					{/each}
				</ul>
				<ul class="key-list">
					<li><span class="sw" style:--kc="var(--c-ref)"></span>teacher</li>
					<li><span class="sw" style:--kc="var(--c-reward)"></span>training target</li>
					<li><span class="sw" style:--kc="var(--c-instruct)"></span>student</li>
				</ul>
			</div>
			<div class="lab-col">
				<p class="eyebrow">Distance from the teacher, KL(teacher ‖ student)</p>
				<LossCurve series={curves} {step} yMin={0} yMax={1.2} yLabel="KL (nats)" height={190} />
				<p class="lab-note">
					{#if signal === 'one'}
						The teacher wrote one continuation, “{candidates[target.one.indexOf(1)].token}”. Trained
						on it alone, the student becomes certain. It never learns that the teacher also gave
						“located” a fair chance and “banana” almost none.
					{:else if signal === 'many'}
						Many samples from the same context approximate the teacher's distribution, and the
						student gets close to it. But they are 64 samples of this one sentence: change a word
						and you need new ones. In real text a context rarely repeats, so most positions are seen
						once.
					{:else if T === 1}
						With all the probabilities, one position teaches the whole distribution, including which
						wrong answers are almost right.
					{:else}
						T = {T.toFixed(1)} flattens the target, so unlikely tokens weigh more in the loss. Teacher
						and student are both softened in training; the bars show the student at T = 1, as it would
						be used.
					{/if}
				</p>
			</div>
		</div>
	</div>
	<p class="illustrative">
		A live toy, not a recording of a real model. The tokens and the teacher's and student's starting
		scores are hand-written. The sampling and the training (gradient descent on cross-entropy at one
		single position) are real.
	</p>
</div>

<style>
	.tokens {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.tokens li {
		display: grid;
		grid-template-columns: 82px 1fr;
		gap: 10px;
		align-items: center;
	}
	.tok {
		font-family: var(--mono);
		font-size: 13px;
	}
	.bars {
		display: grid;
		gap: 2px;
	}
	.bar {
		display: grid;
		grid-template-columns: 1fr;
		position: relative;
		height: 11px;
		background: var(--surface-2);
		border-radius: 2px;
		margin-right: 52px;
	}
	.bar i {
		display: block;
		height: 100%;
		border-radius: 2px;
	}
	.bar em {
		position: absolute;
		right: -52px;
		width: 48px;
		text-align: right;
		font-style: normal;
		font-family: var(--mono);
		font-size: 11px;
		line-height: 11px;
		color: var(--ink-3);
	}
	.t {
		background: var(--c-ref);
	}
	.g {
		background: var(--c-reward);
	}
	.s {
		background: var(--c-instruct);
	}
</style>
