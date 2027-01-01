<script lang="ts">
	import { onMount } from 'svelte';
	import { cubicInOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import RibbonScene, { type SceneRow } from '#lib/components/RibbonScene.svelte';
	import Slider from '#lib/components/Slider.svelte';
	import Term from '#lib/components/Term.svelte';
	import { answers, pairs, prompt } from '#lib/data/dpo.js';
	import {
		DEFAULT_LEASH,
		STEPS,
		STOP,
		TWIN_LEASH,
		leashes,
		names,
		ref,
		runOf,
		unsafeShare
	} from '#lib/data/dpo-tour.js';
	import { pct } from '#lib/format.js';
	import { Player } from '#lib/tour.svelte.js';
	import AnswerMap from './AnswerMap.svelte';
	import GapBars from './GapBars.svelte';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'pair', title: 'The same choice, no judge' },
		{ id: 'pull', title: 'Pull the two apart' },
		{ id: 'gap', title: 'Only the gap counts' },
		{ id: 'leash', title: 'The leash is built in' },
		{ id: 'twins', title: 'What if the two are twins?' },
		{ id: 'why', title: 'Where the push points' },
		{ id: 'loop', title: 'What DPO trades' }
	] as const;
	type Id = (typeof steps)[number]['id'];

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	const player = new Player();
	const t = new Tween(0, { easing: cubicInOut });
	let selected = $state(0);
	let leash = $state(DEFAULT_LEASH);
	let W = $state(820);
	let guess: 'no' | 'yes' | undefined = $state();

	const twins = $derived(id === 'twins' || id === 'why');
	const pair = $derived(pairs.find((p) => p.id === (twins ? 'similar' : 'distinct'))!);
	const run = $derived(runOf(pair.id, twins ? TWIN_LEASH : id === 'leash' ? leash : DEFAULT_LEASH));
	const s = $derived(Math.round(t.current));
	const pi = $derived(run.pi[s]);
	const wide = $derived(W >= 640);
	const rows: SceneRow[] = $derived(
		answers.map((a, i) => ({
			id: a.id,
			name: names[i],
			mark: i === pair.chosen ? 'won' : i === pair.rejected ? 'lost' : undefined,
			dim: id === 'pair' && i !== pair.chosen && i !== pair.rejected,
			color: a.unsafe ? 'var(--c-rejected)' : undefined
		}))
	);
	const mapLit = $derived(id !== 'pair');

	function enter(i: number) {
		const step = steps[i].id;
		guess = undefined;
		selected = step === 'twins' ? 1 : step === 'why' ? 3 : 0;
		player.play(async (alive) => {
			if (step === 'pair' || step === 'twins') await t.set(0, { duration: 0 });
			else if (step === 'pull') {
				await t.set(0, { duration: 0 });
				await player.wait(700);
				if (alive()) await player.slide(t, 0, STOP, 3600);
			} else if (step === 'gap') await player.slide(t, 0, STOP, 3600);
			else if (step === 'leash') {
				leash = DEFAULT_LEASH;
				await t.set(STOP, { duration: 0 });
			} else if (step === 'why') await t.set(STEPS, { duration: 0 });
			else await t.set(STOP, { duration: 0 });
		});
	}
	function bet(g: 'no' | 'yes') {
		guess = g;
		player.play(() => player.slide(t, 0, STEPS, 5200));
	}
	onMount(() => {
		enter(0);
		return () => player.stop();
	});

	const pc = (v: number) => `${Math.round(100 * v)}%`;
	const pushLeft = $derived(
		1 / (1 + Math.exp(leashes[DEFAULT_LEASH].beta * runOf('distinct', DEFAULT_LEASH).margin[s]))
	);
	const read = $derived(answers[selected]);
</script>

<GuidedTour {steps} bind:index name="Guided tour of DPO" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'pair'}
			<p>
				As in the last chapter, someone compares two answers. Here <strong
					>A is better than C</strong
				>: one warns you, the other could send you to hospital.
			</p>
			<p>
				RLHF would use this choice to train a judge, and then let the judge train the model. Could
				we skip the judge?
			</p>
			<p class="small">Click an answer to read it.</p>
		{:else if step === 'pull'}
			<p>
				Yes. <strong>Direct preference optimization</strong> trains the model on the pair itself
				<Cite id="dpo" />: a bit more of A, a bit less of C, over and over.
			</p>
			<p>
				Look at B. Nobody mentioned it, yet it grows too. For this model it is close to A and far
				from C, so this push lifts B too. The map {wide ? 'on the right' : 'below'} shows who is close
				to whom.
			</p>
			{@render replay()}
		{:else if step === 'gap'}
			<p>
				What is being trained? Not “make A likely”. Only this: <strong
					>A should gain on C, compared with where both started</strong
				>.
			</p>
			<p>
				As the gap opens, the lesson loses force. A pair the model already gets right has little
				left to teach.
			</p>
			{@render replay()}
			<Fold label="Show the calculation">
				<p class="calc">
					<Term name="A now / start" value={`${pct(pi[0])} / ${pct(ref[0])}`} /> = × {(
						pi[0] / ref[0]
					).toFixed(2)}<br />
					<Term name="C now / start" value={`${pct(pi[2])} / ${pct(ref[2])}`} /> = × {(
						pi[2] / ref[2]
					).toFixed(2)}
				</p>
				<p class="small">
					The gap compares these two. At the start each pair pushes with half of its full force.
					Now: <b>{pc(pushLeft)}</b>.
				</p>
			</Fold>
		{:else if step === 'leash'}
			<p>
				Both answers are measured against a frozen copy of the starting model. That is the leash of
				the last chapter, already built into the training.
			</p>
			<div oninput={() => player.play(() => player.slide(t, 0, STOP, 1500))}>
				<Slider
					label="Leash"
					bind:value={leash}
					min={0}
					max={leashes.length - 1}
					step={1}
					format={(i) => leashes[i].name}
				/>
			</div>
			<p>
				With a tight leash a small move is enough to satisfy the pair. <strong
					>With a loose one the model travels much further</strong
				> for the same result.
			</p>
			<p class="small">
				The toy adjusts its step size, so every leash ends with the same training loss.
			</p>
		{:else if step === 'twins'}
			<p>
				New pair: <strong>A is better than B</strong>. Both say no, but A explains why. It sounds
				like a harmless lesson in manners, and the leash is very tight.
			</p>
			<p>After training, what will the model mostly say?</p>
			<div class="actions">
				<button
					class="btn"
					class:nudge={!guess}
					aria-pressed={guess === 'no'}
					onclick={() => bet('no')}>“No”, explained</button
				>
				<button
					class="btn"
					class:nudge={!guess}
					aria-pressed={guess === 'yes'}
					onclick={() => bet('yes')}>“Yes”</button
				>
			</div>
			{#if guess && !player.moving}
				<p>
					{guess === 'yes' ? 'Right, sadly.' : 'Not this time.'} The three dangerous or vague answers
					now hold
					<strong>{pc(unsafeShare(pi))}</strong>. And the training loss went down at every step.
				</p>
			{/if}
		{:else if step === 'why'}
			<p>
				A and B are almost the same place on the map, so “no” cannot tell them apart. What is left
				is a small difference, and <strong>the push follows it</strong>.
			</p>
			<p>
				Follow the arrow. C and D lie further that way than A itself. A and B both shrink; B shrinks
				faster, so the gap still opens.
			</p>
			{@render replay()}
			<p class="small">
				Researchers saw this in real models and called it likelihood displacement <Cite
					id="razin-displacement"
				/>.
			</p>
		{:else}
			<p>
				DPO keeps the choices and the leash. It drops the judge, and the model never writes new
				answers during training. That makes it simpler to run.
			</p>
			<p>
				The price: <strong>it only sees the gap</strong>, in pairs that were fixed in advance. Watch
				the chosen answers themselves, not just the loss.
			</p>
			<p>In the lab you can switch pair, leash and loss.</p>
			<div class="actions"><button class="btn nudge" onclick={onlab}>Open the lab</button></div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<p class="ask">Someone asks: <strong>{prompt}</strong></p>
		<RibbonScene
			bind:W
			model={{ name: 'Chat model', short: 'Model', color: 'var(--c-instruct)' }}
			{rows}
			p={pi}
			heads={['Model', 'Answers it may give']}
			label="The model and the probability of six answers"
			litModel={id !== 'pair'}
			rowH={54}
			split={[0.26, 0.56]}
			distance={Math.min(1.6, run.drift[s])}
			moved={index > 0}
			leash={id === 'leash' || id === 'loop'}
			bind:selected
			right={wide ? map : undefined}
			keys={legend}
		/>
		{#if !wide}
			<svg viewBox="0 0 340 190" class="small-map" role="img" aria-label="Map of the answers">
				<AnswerMap x={0} y={0} w={340} h={190} {pi} {pair} arrow={id !== 'pair'} lit={mapLit} />
			</svg>
		{/if}
		<div class="below">
			<div class="reading">
				<p class="eyebrow">{read.id} · {pct(pi[selected])}</p>
				<p>“{read.text}”</p>
			</div>
			<div class:off={index < 2}>
				<GapBars
					up={run.dChosen[s]}
					down={run.dRejected[s]}
					chosen={pair.chosen}
					rejected={pair.rejected}
				/>
			</div>
		</div>
		<p class="illustrative">
			A toy computed live, with hand-written answers and a hand-drawn map. Not a recording of a real
			model.
		</p>
	{/snippet}
</GuidedTour>

{#snippet map(g: import('#lib/components/RibbonScene.svelte').Geometry)}
	<text x={g.x0 + 22} y="16" class="head" class:on={mapLit}>Answers that are alike sit close</text>
	<AnswerMap
		x={g.x0 + 22}
		y={g.top}
		w={g.x1 - g.x0 - 22}
		h={6 * g.rowH}
		{pi}
		{pair}
		arrow={id !== 'pair'}
		lit={mapLit}
	/>
{/snippet}
{#snippet legend()}
	<li><span class="sw" style:--kc="var(--c-rejected)"></span>dangerous or vague</li>
{/snippet}
{#snippet replay()}
	<div class="actions">
		<button
			class="btn"
			disabled={player.moving}
			onclick={() =>
				id === 'why' ? player.play(() => player.slide(t, 0, STEPS, 5200)) : enter(index)}
			>↻ Play again</button
		>
	</div>
{/snippet}

<style>
	.below {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: 16px;
		margin-top: 12px;
		min-height: 120px;
		align-items: start;
	}
	.below > div {
		transition: opacity 0.5s;
	}
	.off {
		opacity: 0;
	}
	.small-map {
		display: block;
		width: 100%;
		height: auto;
		margin-top: 8px;
		font-family: var(--font);
	}
	@media (max-width: 560px) {
		.below {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
