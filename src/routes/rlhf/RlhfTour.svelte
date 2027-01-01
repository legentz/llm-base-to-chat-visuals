<script lang="ts">
	import { onMount } from 'svelte';
	import { linear, cubicInOut } from 'svelte/easing';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import Slider from '#lib/components/Slider.svelte';
	import { pct } from '#lib/format.js';
	import { candidates, prompt } from '#lib/data/rlhf.js';
	import {
		COMPARISONS,
		DEFAULT_LEASH,
		JUDGE_ROUNDS,
		PAIR,
		PUSH_FAR,
		PUSH_GOOD,
		UPDATES,
		finalScores,
		indexOf,
		judgeScores,
		judgeWeights,
		leashes,
		outcome,
		people,
		policyAt,
		pushAfter,
		ref,
		wouldPrefer
	} from '#lib/data/rlhf-tour.js';
	import OutcomeChart from './OutcomeChart.svelte';
	import RlhfScene, { type Dot, type Part } from './RlhfScene.svelte';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'answers', title: 'One question, many answers' },
		{ id: 'choose', title: 'Someone picks the better one' },
		{ id: 'judge', title: 'Many choices train a judge' },
		{ id: 'alone', title: 'The judge works alone' },
		{ id: 'push', title: 'Good scores pull the model' },
		{ id: 'blind', title: 'Then it finds a blind spot' },
		{ id: 'leash', title: 'A leash keeps it close' },
		{ id: 'loop', title: 'The whole loop' }
	] as const;
	type Id = (typeof steps)[number]['id'];
	const LIT: Record<Id, Part[]> = {
		answers: ['model', 'answers'],
		choose: ['answers', 'person'],
		judge: ['person', 'judge', 'scores'],
		alone: ['answers', 'judge', 'scores'],
		push: ['model', 'answers', 'scores'],
		blind: ['model', 'answers', 'scores'],
		leash: ['model', 'answers', 'scores'],
		loop: ['model', 'answers', 'person', 'judge', 'scores']
	};
	/** Answer shown in the reading panel when a step opens. */
	const READ: Record<Id, string> = {
		answers: 'B',
		choose: 'B',
		judge: 'C',
		alone: 'H',
		push: 'C',
		blind: 'H',
		leash: 'C',
		loop: 'C'
	};

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	let selected = $state(indexOf('B'));

	// Two numbers move everything: how long the judge has trained and how hard the model was pushed.
	const round = new Tween(0, { easing: linear });
	const push = new Tween(0, { easing: cubicInOut });
	let moving = $state(false);
	let visit = 0;
	const ms = (t: number) => (prefersReducedMotion.current ? 0 : t);

	async function slide(tween: Tween<number>, from: number, to: number, duration: number) {
		await tween.set(from, { duration: 0 });
		await tween.set(to, { duration: ms(duration) });
	}

	const pi = $derived(policyAt(push.current));
	const now = $derived(outcome(push.current));
	const scores = $derived(index < 2 ? undefined : judgeScores(round.current));
	const weights = $derived(judgeWeights(JUDGE_ROUNDS));
	const meanScore = $derived(
		weights[0] * candidates[0].correct + (weights[1] * candidates[0].tokens) / 100 - finalScores[0]
	);

	// Step 1: ask the model and watch which answer comes out.
	let dots: Dot[] = $state([]);
	let tally = $state(candidates.map(() => 0));
	const asked = $derived(tally.reduce((a, b) => a + b, 0));
	let nextKey = 0;
	function draw() {
		let u = Math.random();
		for (let i = 0; i < ref.length; i++) if ((u -= ref[i]) < 0) return i;
		return ref.length - 1;
	}
	function ask(n: number, gap = 45) {
		for (let k = 0; k < n; k++) {
			const answer = draw();
			if (prefersReducedMotion.current) tally[answer] += 1;
			else dots.push({ key: nextKey++, answer, delay: k * gap });
			if (n === 1) selected = answer;
		}
	}
	function arrive(d: Dot) {
		tally[d.answer] += 1;
		dots = dots.filter((x) => x.key !== d.key);
	}

	// Step 2: the reader's own comparison.
	const [pa, pb] = PAIR.map(indexOf);
	let winner: number | undefined = $state();
	const agree = $derived(winner === undefined ? 0 : wouldPrefer(winner, winner === pa ? pb : pa));

	// Step 7: the leash.
	let leashIdx = $state(DEFAULT_LEASH);
	const leash = $derived(leashes[leashIdx]);
	const leashed = () => pushAfter(leashes[leashIdx].beta, UPDATES);

	async function enter(i: number) {
		const me = ++visit;
		const step = steps[i].id;
		selected = indexOf(READ[step]);
		dots = [];
		moving = true;
		if (step === 'answers') {
			tally = candidates.map(() => 0);
			push.set(0, { duration: 0 });
			ask(12, 160);
		} else if (step === 'choose') {
			winner = undefined;
			push.set(0, { duration: 0 });
		} else if (step === 'judge') {
			push.set(0, { duration: 0 });
			await round.set(0, { duration: 0 });
			await new Promise((done) => setTimeout(done, ms(1300)));
			if (me === visit) await slide(round, 0, JUDGE_ROUNDS, 4200);
		} else {
			round.set(JUDGE_ROUNDS, { duration: 0 });
			if (step === 'alone') push.set(0, { duration: 0 });
			if (step === 'push') await slide(push, 0, PUSH_GOOD, 4000);
			if (step === 'blind') await slide(push, PUSH_GOOD, PUSH_FAR, 5500);
			if (step === 'leash') {
				leashIdx = DEFAULT_LEASH;
				await slide(push, PUSH_FAR, 0, 1100);
				if (me === visit) await slide(push, 0, leashed(), 3200);
			}
			if (step === 'loop')
				push.set(pushAfter(leashes[DEFAULT_LEASH].beta, UPDATES), { duration: 0 });
		}
		if (me === visit) moving = false;
	}
	async function tighten() {
		const me = ++visit;
		moving = true;
		await push.set(leashed(), { duration: ms(900) });
		if (me === visit) moving = false;
	}
	onMount(() => {
		enter(0);
		return () => void visit++;
	});

	const pc = (v: number) => `${Math.round(100 * v)}%`;
	const sg = (v: number) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2);
	const [B, H] = ['B', 'H'].map(indexOf);
	const read = $derived(candidates[selected]);
</script>

<GuidedTour {steps} bind:index name="Guided tour of RLHF" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'answers'}
			<p>
				Ask a model the same question again and the answer can change. Each ribbon is an answer it
				may give: <strong>the wider the ribbon, the more often it comes up</strong>.
			</p>
			<p>It already knows how to chat. Now we want it to prefer its better answers.</p>
			<div class="actions">
				<button class="btn nudge" onclick={() => ask(1)}>Ask once</button>
				<button class="btn" onclick={() => ask(50)}>Ask 50 times</button>
			</div>
			<p class="small">
				Asked {asked}
				{asked === 1 ? 'time' : 'times'}. Click an answer to read it.
			</p>
		{:else if step === 'choose'}
			<p>
				Writing the ideal answer is hard. Saying which of two is better is usually easier. Your
				turn: <strong>which one would you rather get?</strong>
			</p>
			<div class="choices">
				{#each [pa, pb] as i (i)}
					<button
						class="choice"
						class:won={winner === i}
						class:lost={winner !== undefined && winner !== i}
						aria-pressed={winner === i}
						onclick={() => ((winner = i), (selected = i))}
					>
						<b>{candidates[i].id}</b>
						{candidates[i].text}
					</button>
				{/each}
			</div>
			{#if winner !== undefined}
				<p class="small">
					In this toy, {Math.round(100 * agree)} people in 100 would side with you. People don't always
					agree, and that is normal.
				</p>
			{/if}
		{:else if step === 'judge'}
			<p>
				People can't grade every answer. So <strong
					>a second model, the judge, learns from their choices</strong
				>: here, {COMPARISONS.toLocaleString('en-US')} of them, on answers like the ones the model usually
				writes.
			</p>
			<p>
				It starts by scoring everything the same. Round after round, it learns to score winners
				above losers, as far as people's noisy choices allow. Its real name is <strong
					>reward model</strong
				>
				<Cite id="instructgpt" />.
			</p>
			<p class="small">Training round {Math.round(round.current)} of {JUDGE_ROUNDS}</p>
			<Fold label="Show the calculation">
				<p class="small">A bigger gap between two scores means a surer prediction:</p>
				<p class="calc">
					{@render term('score of B', sg(judgeScores(round.current)[pa]))} −
					{@render term('score of F', sg(judgeScores(round.current)[pb]))} → B wins
					<b
						>{pc(
							1 / (1 + Math.exp(judgeScores(round.current)[pb] - judgeScores(round.current)[pa]))
						)}</b
					> of the time
				</p>
			</Fold>
		{:else if step === 'alone'}
			<p>
				Now it can score any answer with no person in the room. It likes the clear explanation, C,
				and dislikes the confident mistake, D. So far, so good.
			</p>
			<p>
				But look at the last row. <strong>The top score goes to H</strong>, the longest answer.
				Click it and read it. Keep it in mind.
			</p>
			<Fold label="Show the calculation">
				<p class="small">This judge only looks at two things, correctness and length:</p>
				<p class="calc">
					{@render term('correct', `${weights[0].toFixed(2)} × ${read.correct}`)} +
					{@render term('length / 100', `${weights[1].toFixed(2)} × ${read.tokens / 100}`)} −
					{@render term('average', meanScore.toFixed(2))} ≈ <b>{sg(finalScores[selected])}</b>
				</p>
				<p class="small">Answer {read.id}. Click another one to see its sum.</p>
			</Fold>
		{:else if step === 'push'}
			<p>
				The model answers, the judge scores, and <strong
					>answers that beat the model's current average become more likely</strong
				>. Then again, and again. This is the reinforcement learning part.
			</p>
			<p>Watch the ribbons: the wrong answers dry up. The judge is happier, and so are people.</p>
			{@render replay()}
			<Fold label="Show the calculation">
				<p class="small">
					Each answer's chance is multiplied by a factor that grows with its score:
				</p>
				<p class="calc">
					{@render term('B at the start', pc(ref[B]))} × e^({@render term(
						'push',
						push.current.toFixed(1)
					)} × {@render term('score', finalScores[B].toFixed(2))})
				</p>
				<p class="small">
					Then all eight are shrunk together so that they add up to 100%. B is now at <b
						>{pc(pi[B])}</b
					>.
				</p>
			</Fold>
		{:else if step === 'blind'}
			<p>
				Keep going, and almost everything flows into <strong>H: 430 tokens of padding</strong>. The
				judge keeps cheering. People like the result less than at the start.
			</p>
			<p>
				Why? The judge had never seen answers this long. From shorter ones it learned “longer is
				better”, and the model took it at its word.
			</p>
			{@render replay()}
			<p class="small">
				In one study, language models showed a similar rise and fall, with a larger reward model
				playing the part of the people. Most still ended above their start <Cite
					id="rm-overoptimization"
				/>.
			</p>
			<Fold label="Show the calculation">
				<p class="calc">
					{@render term('H at the start', pc(ref[H]))} × e^({@render term(
						'push',
						push.current.toFixed(1)
					)} × {@render term('score', finalScores[H].toFixed(2))}) → <b>{pc(pi[H])}</b>
				</p>
			</Fold>
		{:else if step === 'leash'}
			<p>
				Start again. This time <strong>every step away from the original model costs points</strong
				>. The model still improves, but it stops before padding takes over.
			</p>
			<div class="slide" oninput={tighten}>
				<Slider
					label="Leash"
					bind:value={leashIdx}
					min={0}
					max={leashes.length - 1}
					step={1}
					format={(i) => leashes[i].name}
				/>
			</div>
			<p class="small">Too tight and it barely learns. Too loose and it runs off to H.</p>
			<Fold label="Show the calculation">
				<p class="small">What answer H is really worth to the model now:</p>
				<p class="calc">
					{@render term('score', finalScores[H].toFixed(2))} −
					{@render term('leash', String(leash.beta))} × log({@render term('now', pct(pi[H]))} / {@render term(
						'start',
						pct(ref[H])
					)}) ≈
					<b>{sg(finalScores[H] - leash.beta * Math.log(pi[H] / ref[H]))}</b>
				</p>
			</Fold>
		{:else}
			<p>
				People compare. A judge learns their taste. The model follows the judge. A leash stops it
				from following too far.
			</p>
			<p>
				That is <strong>RLHF</strong>: reinforcement learning from human feedback. The judge is only
				as good as the choices it has seen.
			</p>
			<p>In the lab you decide which answers people compared, and see what goes wrong.</p>
			<div class="actions"><button class="btn nudge" onclick={onlab}>Open the lab</button></div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<p class="ask">Someone asks: <strong>{prompt}</strong></p>
		<RlhfScene
			lit={LIT[id]}
			{pi}
			{scores}
			people={index >= 5 ? people : undefined}
			distance={now.distance}
			moved={index >= 4}
			leash={id === 'leash' || id === 'loop'}
			pair={id === 'choose' ? { a: pa, b: pb, winner } : undefined}
			learning={id === 'judge' && moving}
			pushing={(index >= 4 && moving) || id === 'loop'}
			{dots}
			tally={id === 'answers' ? tally : undefined}
			bind:selected
			onarrive={arrive}
		/>
		<div class="below" class:two={index >= 4}>
			<div class="reading">
				<p class="eyebrow">{read.id} · {read.name} · {read.tokens} tokens</p>
				<p>“{read.text}”</p>
			</div>
			{#if index >= 4}
				<OutcomeChart push={push.current} whole={index >= 6} />
			{/if}
		</div>
		<p class="illustrative">
			A toy computed live, with hand-written answers and simulated people. Not a recording of a real
			model.
		</p>
	{/snippet}
</GuidedTour>

{#snippet term(name: string, value: string)}<span class="term"
		><span>{value}</span><i>{name}</i></span
	>{/snippet}
{#snippet replay()}
	<div class="actions">
		<button class="btn" disabled={moving} onclick={() => enter(index)}>↻ Play again</button>
	</div>
{/snippet}

<style>
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 12px;
	}
	.btn:disabled {
		opacity: 0.45;
		cursor: default;
	}
	p.small {
		font-size: 13.5px;
		margin-bottom: 8px;
	}
	.nudge {
		border-color: var(--c-instruct);
		animation: nudge 1.8s ease-out infinite;
	}
	@keyframes nudge {
		from {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--c-instruct) 55%, transparent);
		}
		70%,
		to {
			box-shadow: 0 0 0 10px transparent;
		}
	}
	.choices {
		display: grid;
		gap: 8px;
		margin-bottom: 12px;
	}
	.choice {
		text-align: left;
		padding: 10px 12px;
		border: 1.5px solid var(--line);
		border-radius: var(--radius);
		background: var(--surface);
		font-size: 14px;
		line-height: 1.45;
		transition:
			border-color 0.3s,
			background 0.3s;
	}
	.choice:hover {
		border-color: var(--ink-3);
	}
	.choice.won {
		border-color: var(--c-chosen);
		background: color-mix(in srgb, var(--c-chosen) 12%, var(--surface));
	}
	.choice.lost {
		border-color: var(--c-rejected);
	}
	.calc {
		font-family: var(--mono);
		font-size: 13px !important;
		line-height: 2.9 !important;
	}
	.term {
		display: inline-grid;
		justify-items: center;
		vertical-align: top;
		line-height: 1.3;
		padding: 7px 5px 3px;
		border-radius: 6px;
		background: var(--surface-2);
		color: var(--ink);
	}
	.term i {
		font: 10.5px var(--font);
		color: var(--ink-2);
	}
	.ask {
		margin: 0 0 8px;
		font-size: 1.05rem;
		color: var(--ink-2);
	}
	.ask strong {
		color: var(--ink);
	}
	.below {
		display: grid;
		gap: 16px;
		margin: 12px 0 8px;
		min-height: 150px;
		align-items: start;
	}
	.below.two {
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
	}
	.reading {
		padding: 10px 14px;
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.reading p {
		margin: 0;
		font-size: 14px;
		color: var(--ink-2);
	}
	.reading .eyebrow {
		font-size: 11px;
		margin-bottom: 4px;
	}
	.illustrative {
		margin: 0;
	}
	@media (max-width: 640px) {
		.below.two {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.nudge {
			animation: none;
		}
	}
</style>
