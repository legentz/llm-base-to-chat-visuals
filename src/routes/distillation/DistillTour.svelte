<script lang="ts">
	import { onMount } from 'svelte';
	import { cubicInOut, linear } from 'svelte/easing';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import LossCurve from '#lib/components/LossCurve.svelte';
	import RibbonScene, { type Geometry, type SceneRow } from '#lib/components/RibbonScene.svelte';
	import Term from '#lib/components/Term.svelte';
	import { candidates, context, feedback } from '#lib/data/distill.js';
	import {
		SAMPLES,
		STEPS,
		distance,
		runs,
		student0,
		targets,
		teacher,
		type Signal
	} from '#lib/data/distill-tour.js';
	import { pct } from '#lib/format.js';
	import { fan } from '#lib/math/ribbon.js';
	import { Player } from '#lib/tour.svelte.js';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'student', title: 'A small model, a shaky guess' },
		{ id: 'teacher', title: 'A bigger one knows more' },
		{ id: 'one', title: 'Copy one word' },
		{ id: 'many', title: 'Copy many words' },
		{ id: 'all', title: 'Or copy the doubts too' },
		{ id: 'own', title: 'Or correct its own text' },
		{ id: 'loop', title: 'Learning from a model' }
	] as const;
	type Id = (typeof steps)[number]['id'];

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	const player = new Player();
	const t = new Tween(0, { easing: cubicInOut });
	/** What the teacher hands over, as ribbons: its probabilities, or the words it has said. */
	const given = new Tween([...teacher], { easing: linear });
	let W = $state(820);
	let dots: { key: number; row: number; delay: number }[] = $state([]);
	let key = 0;

	const signal: Signal = $derived(id === 'one' ? 'one' : id === 'many' ? 'many' : 'all');
	const p = $derived(index < 2 ? student0 : runs[signal][Math.round(t.current)]);
	const rows: SceneRow[] = candidates.map((c, i) => ({ id: String(i), name: c.token }));
	const shown = $derived(index >= 1);

	const LINES: { id: Signal; name: string; color: string }[] = [
		{ id: 'one', name: 'one word', color: 'var(--c-rejected)' },
		{ id: 'many', name: `${SAMPLES} words`, color: 'var(--c-reward)' },
		{ id: 'all', name: 'all the doubts', color: 'var(--c-chosen)' }
	];
	const curves = $derived(
		LINES.filter((_, i) => i <= index - 2).map((l) => ({
			name: l.name,
			color: l.color,
			values: distance(l.id)
		}))
	);

	function say(shares: readonly number[], n: number, gap: number) {
		if (prefersReducedMotion.current) return;
		const words = shares.flatMap((s, i) => Array(Math.round(s * n)).fill(i) as number[]);
		// Interleave, so that the words do not leave sorted by kind.
		dots = words.map((row, k) => ({ key: key++, row, delay: ((k * 23) % words.length) * gap }));
	}
	function enter(i: number) {
		const step = steps[i].id;
		dots = [];
		player.play(async (alive) => {
			if (step === 'student' || step === 'teacher') {
				t.set(0, { duration: 0 });
				await given.set([...teacher], { duration: 0 });
			} else if (step === 'one' || step === 'many' || step === 'all') {
				await t.set(0, { duration: 0 });
				given.set([...targets[step]], { duration: player.ms(700) });
				if (step !== 'all') say(targets[step], step === 'one' ? 1 : SAMPLES, 22);
				await player.wait(step === 'many' ? 2400 : 1300);
				if (alive()) await player.slide(t, 0, STEPS, 4200);
			} else {
				given.set([...teacher], { duration: 0 });
				await t.set(STEPS, { duration: 0 });
			}
		});
	}
	onMount(() => {
		enter(0);
		return () => player.stop();
	});

	const pc = (v: number) => `${Math.round(100 * v)}%`;
	const capital = 0;
</script>

<GuidedTour {steps} bind:index name="Guided tour of distillation" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'student'}
			<p>
				A model writes one word (strictly, one token) at a time, choosing among candidates. This
				small one, the
				<strong>student</strong>, has to finish a sentence about Australia.
			</p>
			<p>
				It leans towards Sydney, a famous city but not the capital. Canberra, the right answer, gets
				{pc(student0[capital])}.
			</p>
		{:else if step === 'teacher'}
			<p>
				A larger model, the <strong>teacher</strong>, reads the same sentence. It gives Canberra
				{pc(teacher[capital])}.
			</p>
			<p>
				Look at the rest, too. It finds Sydney a plausible mistake and banana absurd. <strong
					>Its doubts carry information</strong
				>. Can the small model learn all this, without going back to the books?
			</p>
		{:else if step === 'one'}
			<p>
				The simplest lesson: the teacher says one word, and the student trains on it. It works, in a
				way. Canberra wins.
			</p>
			<p>
				But look at the curve. The student comes close to the teacher and then <strong
					>runs past it</strong
				>. One word cannot say “probably”, so it learns “certainly”.
			</p>
			{@render replay()}
		{:else if step === 'many'}
			<p>
				Ask the teacher {SAMPLES} times instead. Now and then it says Sydney, or Melbourne. The mix of
				words starts to show its doubts, and the student ends up much closer.
			</p>
			<p>
				This is ordinary fine-tuning, as in chapter 2, <strong
					>with a model writing the examples</strong
				>.
			</p>
			{@render replay()}
		{:else if step === 'all'}
			<p>
				If you can look inside the teacher, skip the sampling: <strong
					>hand over all its percentages at once</strong
				>. One lesson now says more than {SAMPLES} words did.
			</p>
			<p>This is the classic form of distillation <Cite id="hinton-kd" />.</p>
			{@render replay()}
			<Fold label="Show the calculation">
				<p class="small">
					For each word, training adds up the teacher's share times how surprised the student is:
				</p>
				<p class="calc">
					{#each [0, 1] as i (i)}<Term
							name={`teacher: ${candidates[i].token}`}
							value={pct(teacher[i], 0)}
						/> ×
						<Term name="surprise" value={(-Math.log(p[i])).toFixed(2)} /> +
					{/each}…
				</p>
				<p class="small">
					The surprise is −log of the student's own share. The sum is smallest when the two sets of
					percentages are the same.
				</p>
			</Fold>
		{:else if step === 'own'}
			<p>
				So far the teacher did the talking. In use, the student continues <em>its own</em> text,
				slips included. So let the student write, and
				<strong>let the teacher comment on every word</strong>.
			</p>
			<p>
				Below, another question. A checker would only say “wrong” at the end. The teacher points at
				the slip: it expected 68.
			</p>
			<p class="small">This is on-policy distillation <Cite id="gkd" />.</p>
		{:else}
			<p>
				A word, many words, or all the doubts: the more the teacher shows, the closer the student
				gets in this toy.
			</p>
			<p>
				Two limits. You need a teacher that is already better. And <strong
					>the student is trained to copy whatever the teacher says</strong
				>, right or wrong.
			</p>
			<p>In the lab, compare the three lessons step by step.</p>
			<div class="actions"><button class="btn nudge" onclick={onlab}>Open the lab</button></div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<p class="ask">Finish the sentence: <strong>{context} …</strong></p>
		<RibbonScene
			bind:W
			model={{ name: 'Student', color: 'var(--c-instruct)', short: 'Student' }}
			{rows}
			{p}
			heads={[
				W >= 640 ? 'Small model' : 'Small',
				W >= 640 ? 'Next word, for the student' : 'Next word'
			]}
			label="The student and the probability of six next words"
			litModel={id !== 'own'}
			litRows={id !== 'own'}
			badges={false}
			mono
			rowH={50}
			split={[0.25, 0.53]}
			rightNarrow={104}
			clickable={false}
			{right}
			{keys}
		/>
		<div class="below">
			{#if id === 'own'}
				<div class="own">
					<p class="eyebrow">What is 17 × 24? The student writes, the teacher rates each piece</p>
					<div class="row">
						{#each feedback as f, k (k)}
							<span class="tok" class:low={f.teacher < 0.1} style:--k={k}>
								{f.token.replace(/\\boxed\{(.*)\}/, '$1')}<small>{pc(f.teacher)}</small>
							</span>
						{/each}
						<span class="end">a checker would say: <b>0</b></span>
					</div>
				</div>
			{:else if curves.length}
				<div class="chart">
					<LossCurve
						series={curves}
						step={Math.round(t.current)}
						yLabel="distance"
						xLabel="training steps (distance from the teacher: lower is closer)"
						yMax={1}
						height={150}
						format={(v) => v.toFixed(2)}
					/>
				</div>
			{/if}
		</div>
		<p class="illustrative">
			A toy computed live, with six hand-picked words and assigned starting chances. Not values read
			from a real model.
		</p>
	{/snippet}
</GuidedTour>

{#snippet right(g: Geometry)}
	{@const mw = g.wide ? 98 : 44}
	{@const mx = g.x1 - mw / 2}
	{@const total = Math.min(g.wide ? 136 : 104, g.rowH * 6 - 50)}
	{@const cy = g.top + 4 + (total + 28) / 2}
	{@const x = g.x0 + (g.wide ? 58 : 6)}
	{@const ribbons = fan(
		given.current,
		{ x: g.x1 - mw, cy, total },
		{ x, ys: g.ys, maxEnd: g.rowH * (g.wide ? 0.8 : 0.72) }
	)}
	{@const on = shown && id !== 'own'}
	<text x={mx} y="16" text-anchor="middle" class="head" class:on>{g.wide ? 'Large model' : ''}</text
	>
	<g class="part" class:on class:gone={!shown}>
		{#each ribbons as r, i (i)}
			<path d={r.d} class="from-teacher" />
			{#if g.wide && given.current[i] > 0}
				<text x={g.x0 + 12} y={g.ys[i] + 4.5} class="share">{pct(given.current[i], 0)}</text>
			{/if}
		{/each}
		{#each dots as d (d.key)}
			<circle
				r="4.5"
				class="dot teacher-dot"
				style:offset-path={`path('${ribbons[d.row].mid}')`}
				style:animation-delay={`${d.delay}ms`}
			/>
		{/each}
		<rect x={g.x1 - mw} y={g.top + 4} width={mw} height={total + 28} rx="12" class="teacher" />
		<text
			x={mx}
			y={cy + 5}
			text-anchor="middle"
			class="tname"
			transform={g.wide ? undefined : `rotate(90 ${mx} ${cy})`}>Teacher</text
		>
	</g>
{/snippet}
{#snippet keys()}
	<li><span class="sw" style:--kc="var(--c-ref)"></span>what the teacher hands over</li>
{/snippet}
{#snippet replay()}
	<div class="actions">
		<button class="btn" disabled={player.moving} onclick={() => enter(index)}>↻ Play again</button>
	</div>
{/snippet}

<style>
	.from-teacher {
		fill: var(--c-ref);
		fill-opacity: 0.28;
	}
	.teacher {
		fill: var(--c-ref);
	}
	.dot.teacher-dot {
		fill: var(--c-ref);
	}
	.tname {
		fill: var(--surface);
		font-size: 14px;
		font-weight: 700;
	}
	.share {
		fill: var(--c-ref);
		font-size: 13px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.part.gone {
		opacity: 0.08;
	}
	.below {
		margin-top: 12px;
		min-height: 186px;
	}
	.chart {
		max-width: 520px;
	}
	.own {
		padding: 12px 14px;
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.own .eyebrow {
		margin: 0 0 10px;
		font-size: 11px;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		align-items: center;
	}
	.tok {
		display: inline-grid;
		justify-items: center;
		padding: 5px 12px;
		border: 1.5px solid var(--c-chosen);
		border-radius: 8px;
		background: var(--surface);
		font-family: var(--mono);
		font-size: 15px;
		animation: in 0.45s both;
		animation-delay: calc(500ms + var(--k) * 380ms);
	}
	.tok small {
		font: 600 11.5px var(--font);
		color: var(--ink-2);
	}
	.tok.low {
		border-color: var(--c-rejected);
		background: color-mix(in srgb, var(--c-rejected) 16%, var(--surface));
	}
	.end {
		margin-left: 8px;
		font-size: 13px;
		color: var(--ink-2);
	}
	@keyframes in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tok {
			animation: none;
		}
	}
</style>
