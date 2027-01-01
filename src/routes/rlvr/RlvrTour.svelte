<script lang="ts">
	import { onMount } from 'svelte';
	import { cubicInOut } from 'svelte/easing';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import LossCurve from '#lib/components/LossCurve.svelte';
	import RibbonScene, {
		type Dot,
		type Geometry,
		type SceneRow
	} from '#lib/components/RibbonScene.svelte';
	import Term from '#lib/components/Term.svelte';
	import { attempts, truth } from '#lib/data/rlvr.js';
	import {
		GROUP,
		STEPS,
		STOP,
		passShare,
		ref,
		rewardsOf,
		runs,
		solvedShare,
		unlucky
	} from '#lib/data/rlvr-tour.js';
	import { link } from '#lib/math/ribbon.js';
	import { Player } from '#lib/tour.svelte.js';
	import GroupTray from './GroupTray.svelte';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'check', title: 'No opinion needed' },
		{ id: 'program', title: 'A small program decides' },
		{ id: 'group', title: 'Try eight times' },
		{ id: 'push', title: 'Beat your own average' },
		{ id: 'flat', title: 'When all eight fail' },
		{ id: 'repeat', title: 'Repeat, and it gets reliable' },
		{ id: 'lax', title: 'A careless checker' },
		{ id: 'loop', title: 'You get what you check' }
	] as const;
	type Id = (typeof steps)[number]['id'];

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	const player = new Player();
	const t = new Tween(0, { easing: cubicInOut });
	let selected = $state(0);
	let W = $state(820);
	let dots: Dot[] = $state([]);
	let key = 0;
	let tray = $state(false);

	const checker = $derived(id === 'lax' ? 'lax' : 'strict');
	const reward = $derived(rewardsOf(checker));
	const run = $derived(runs[checker]);
	/** The policy between two training steps, so that the first, single step is visible too. */
	const pi = $derived.by(() => {
		const a = Math.min(Math.floor(t.current), STEPS - 1);
		const f = t.current - a;
		return run.pi[a].map((p, i) => (1 - f) * p + f * run.pi[a + 1][i]);
	});
	const judged = $derived(index >= 1);
	const rows: SceneRow[] = $derived(
		attempts.map((a, i) => ({
			id: a.id,
			name: a.name,
			mark: judged ? (reward[i] ? 'won' : undefined) : undefined,
			color: judged ? (reward[i] ? 'var(--c-chosen)' : 'var(--c-base)') : undefined
		}))
	);
	const group = $derived(id === 'flat' ? unlucky : runs.strict.groups[0]);
	const curves = $derived([
		{
			name: 'passes the check',
			color: 'var(--c-reward)',
			values: run.pi.map((p) => 100 * passShare(p, checker))
		},
		{
			name: 'right number given',
			color: 'var(--c-chosen)',
			values: run.pi.map((p) => 100 * solvedShare(p))
		}
	]);

	function fire(samples: number[]) {
		if (!prefersReducedMotion.current)
			dots = samples.map((row, k) => ({ key: key++, row, delay: k * 90 }));
	}
	function enter(i: number) {
		const step = steps[i].id;
		selected = { check: 2, program: 3, group: 0, push: 0, flat: 2, repeat: 0, lax: 4, loop: 0 }[
			step
		];
		dots = [];
		tray = step === 'push';
		player.play(async (alive) => {
			if (step === 'check' || step === 'program') await t.set(0, { duration: 0 });
			else if (step === 'group' || step === 'flat') {
				await t.set(0, { duration: 0 });
				fire((step === 'flat' ? unlucky : runs.strict.groups[0]).samples);
				await player.wait(1100);
				if (alive()) tray = true;
				await player.wait(900);
			} else if (step === 'push') {
				await t.set(0, { duration: 0 });
				await player.wait(900);
				if (alive()) await player.slide(t, 0, 1, 1800);
			} else if (step === 'repeat') await player.slide(t, 0, STOP, 5000);
			else if (step === 'lax') await player.slide(t, 0, STEPS, 6000);
			else await t.set(STOP, { duration: 0 });
		});
	}
	onMount(() => {
		enter(0);
		return () => player.stop();
	});

	const pc = (v: number) => `${Math.round(100 * v)}%`;
	const signed = (v: number) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2);
	const read = $derived(attempts[selected]);
	/** \boxed{…} is LaTeX for a frame: draw the frame. Odd parts are what is inside it. */
	const parts = (text: string) => text.split(/\\boxed\{([^}]*)\}/);
	const passes = $derived(group.rewards.reduce((a, b) => a + b, 0));
	const avg = $derived(passes / GROUP);
	const spread = $derived(Math.sqrt(avg * (1 - avg)));
</script>

<GuidedTour {steps} bind:index name="Guided tour of RLVR" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'check'}
			<p>
				Which answer about the sky is nicer? People disagree. What is 17 × 24? <strong
					>It is {truth}</strong
				>, whoever you ask.
			</p>
			<p>
				This model gets the number right about one time in five. Mostly it estimates, or slips. Can
				it learn without a judge?
			</p>
			<p class="small">Click an answer to read it.</p>
		{:else if step === 'program'}
			<p>
				A few lines of code replace the judge. They read the number in the box and compare it with
				{truth}: <strong>1 if it matches, 0 if not</strong>.
			</p>
			<p>
				Look at D. The number is right, but it is not in a box, as the question asked. It gets 0.
				The program only sees what we told it to look at.
			</p>
			<p class="small">
				This is a <strong>verifiable reward</strong>, the VR in RLVR <Cite id="tulu3" />.
			</p>
		{:else if step === 'group'}
			<p>
				Now let the model answer the same question <strong>eight times</strong>. Each dot is one
				attempt. Likely answers come up more often.
			</p>
			<p>
				The program checks all eight. Two passed: the group's average is {avg.toFixed(2)}. That
				number is about to become useful.
			</p>
			{@render replay('Send eight again')}
		{:else if step === 'push'}
			<p>
				Is a 1 good news? It depends on how often you get one. So each attempt is <strong
					>compared with its own group</strong
				>: above average pushes that answer up, below average pushes it down.
			</p>
			<p>After one group, the change is small: A goes from {pc(ref[0])} to {pc(run.pi[1][0])}.</p>
			{@render replay()}
			<p class="small">This recipe is called GRPO <Cite id="deepseekmath" />.</p>
			<Fold label="Show the calculation">
				<p class="calc">
					(<Term name="passed" value="1" /> − <Term name="average" value={avg.toFixed(2)} />) /
					<Term name="spread" value={spread.toFixed(2)} /> =
					<b>{signed((1 - avg) / spread)}</b><br />
					(<Term name="failed" value="0" /> − <Term name="average" value={avg.toFixed(2)} />) /
					<Term name="spread" value={spread.toFixed(2)} /> =
					<b>{signed(-avg / spread)}</b>
				</p>
				<p class="small">The spread is the standard deviation of the eight rewards.</p>
			</Fold>
		{:else if step === 'flat'}
			<p>
				With other luck, all eight fail. Nobody is above average, nobody is below. <strong
					>There is nothing to learn from this group</strong
				>, and the ribbons don't move.
			</p>
			<p>
				The same happens when all eight pass. Questions that are far too hard or far too easy teach
				nothing here.
			</p>
			{@render replay()}
		{:else if step === 'repeat'}
			<p>
				Go back to the first group and carry on: {STOP} groups of eight, one after another. A takes over.
			</p>
			<p>
				D fades too, although {truth} is right. So
				<strong>part of what the model learns is the format</strong>.
			</p>
			<p class="small">
				The toy can only choose among answers it already had. Whether RL teaches real models
				anything new is an open debate; the article covers it.
			</p>
			{@render replay()}
		{:else if step === 'lax'}
			<p>
				Suppose we had been lazy: pass if “{truth}” appears <em>anywhere</em>. Now E passes. It
				lists five numbers and picks none.
			</p>
			<p>
				The pass rate climbs to {pc(passShare(runs.lax.pi[STEPS], 'lax'))}. Real answers drop below
				where they started. <strong>The model did exactly what we rewarded.</strong>
			</p>
			{@render replay()}
			<p class="small">Other random draws end elsewhere, but passing always runs far ahead.</p>
		{:else}
			<p>
				Attempt, check, compare with your own average, repeat. No people and no judge, <strong
					>as long as a check exists</strong
				>.
			</p>
			<p>
				Math and code have checks. A kind reply or a good poem does not. And where a check has a
				gap, training may find it.
			</p>
			<p>In the lab, switch the checker and try other random draws.</p>
			<div class="actions"><button class="btn nudge" onclick={onlab}>Open the lab</button></div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<p class="ask">
			Someone asks: <strong>What is 17 × 24? Put the final answer in a box.</strong>
		</p>
		<RibbonScene
			bind:W
			model={{ name: 'Chat model', short: 'Model', color: 'var(--c-instruct)' }}
			{rows}
			p={pi}
			heads={['Model', 'Answers it may give']}
			label="The model and the probability of five answers"
			litModel={id !== 'program'}
			rowH={54}
			split={[0.26, 0.6]}
			rightNarrow={76}
			{dots}
			bind:selected
			{right}
		/>
		<div class="below">
			<div class="reading">
				<p class="eyebrow">{read.id} · {read.name}</p>
				<p>
					“{#each parts(read.text) as part, i (i)}{#if i % 2}<span class="boxed">{part}</span
							>{:else}{part}{/if}{/each}”
				</p>
			</div>
			{#if index >= 5}
				<div class="chart">
					<LossCurve
						series={curves}
						step={Math.round(t.current)}
						yLabel="% of answers"
						xLabel="groups of eight"
						yMax={100}
						height={150}
						format={(v) => `${Math.round(v)}%`}
					/>
				</div>
			{:else if tray}
				{#key id === 'flat'}
					<GroupTray {group} stage={id === 'push' || id === 'flat' ? 'push' : 'rewards'} />
				{/key}
			{/if}
		</div>
		<p class="illustrative">
			A toy computed live: hand-written answers with assigned starting chances. The two checkers are
			real code that reads the text. Not a recording of a real model.
		</p>
	{/snippet}
</GuidedTour>

{#snippet right(g: Geometry)}
	{@const cx = g.x0 + (g.x1 - g.x0) * 0.48}
	{@const cy = (g.ys[0] + g.ys[4]) / 2}
	{@const vx = g.wide ? g.x1 - 26 : g.x0 + 44}
	<text x={vx} y="16" text-anchor="middle" class="head" class:on={judged}
		>{g.wide ? 'Verdict' : 'Check'}</text
	>
	<g class="part" class:on={judged}>
		{#if g.wide}
			{#each g.ys as y, i (i)}
				<path class="wire" d={link(g.x0 + 4, y, cx - 62, cy)} />
				<path class="wire" class:ok={reward[i]} d={link(cx + 62, cy, vx - 17, y)} />
			{/each}
			<rect x={cx - 62} y={cy - 38} width="124" height="76" rx="10" class="box" />
			<text x={cx} y={cy - 15} text-anchor="middle" class="bname">Checker</text>
			<text x={cx} y={cy + 5} text-anchor="middle" class="rule"
				>{checker === 'lax' ? 'does the text' : 'is the box'}</text
			>
			<text x={cx} y={cy + 22} text-anchor="middle" class="rule"
				>{checker === 'lax' ? `contain ${truth}?` : `equal to ${truth}?`}</text
			>
		{/if}
		{#each g.ys as y, i (i)}
			<circle cx={vx} cy={y} r="14" class="verdict" class:ok={reward[i]} />
			<text x={vx} y={y + 5} text-anchor="middle" class="bit">{reward[i]}</text>
		{/each}
	</g>
{/snippet}
{#snippet replay(label = '↻ Play again')}
	<div class="actions">
		<button class="btn" disabled={player.moving} onclick={() => enter(index)}>{label}</button>
	</div>
{/snippet}

<style>
	.below {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
		gap: 16px;
		margin-top: 12px;
		min-height: 168px;
		align-items: start;
	}
	.boxed {
		padding: 0 5px;
		border: 1.5px solid var(--ink-2);
		color: var(--ink);
	}
	.wire {
		fill: none;
		stroke: var(--ink-3);
		stroke-width: 1.4;
		opacity: 0.6;
	}
	.wire.ok {
		stroke: var(--c-chosen);
		stroke-width: 2.2;
		opacity: 1;
	}
	.box {
		fill: var(--surface);
		stroke: var(--ink);
		stroke-width: 1.5;
	}
	.bname {
		font-size: 13.5px;
		font-weight: 700;
		fill: var(--ink);
	}
	.rule {
		font-family: var(--mono);
		font-size: 11.5px;
		fill: var(--ink-2);
	}
	.verdict {
		fill: color-mix(in srgb, var(--c-rejected) 16%, var(--surface));
		stroke: var(--c-rejected);
		stroke-width: 1.5;
		transition:
			fill 0.5s,
			stroke 0.5s;
	}
	.verdict.ok {
		fill: var(--c-chosen);
		stroke: var(--c-chosen);
	}
	.bit {
		font-family: var(--mono);
		font-size: 14px;
		font-weight: 700;
		fill: var(--ink);
	}
	@media (max-width: 640px) {
		.below {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
