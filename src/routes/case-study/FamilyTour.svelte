<script lang="ts">
	import { onMount } from 'svelte';
	import Cite from '#lib/components/Cite.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import { focus } from '#lib/data/family-tour.js';
	import { Player } from '#lib/tour.svelte.js';
	import Tree from './Tree.svelte';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'root', title: 'One base model' },
		{ id: 'chat', title: 'Its chat sibling' },
		{ id: 'crowd', title: 'Then everyone joins in' },
		{ id: 'label', title: 'One word, three stories' },
		{ id: 'missing', title: 'A parent missing from the label' },
		{ id: 'merge', title: 'Training hidden in a merge' },
		{ id: 'loop', title: 'Now you can read the label' }
	] as const;
	type Id = (typeof steps)[number]['id'];

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	const player = new Player();
	let view: 'hub' | 'docs' = $state('docs');
	/** Steps that compare the two sources start from the Hub and then turn the labels over. */
	const compares = (step: Id) => step === 'label' || step === 'missing' || step === 'merge';

	function enter(i: number) {
		const step = steps[i].id;
		view = compares(step) ? 'hub' : 'docs';
		player.play(async (alive) => {
			if (!compares(step)) return;
			// A change of labels, not a movement: it waits also for readers who asked for less motion.
			await new Promise((done) => setTimeout(done, 2600));
			if (alive()) view = 'docs';
		});
	}
	function show(next: 'hub' | 'docs') {
		player.stop();
		view = next;
	}
	onMount(() => {
		enter(0);
		return () => player.stop();
	});
</script>

<GuidedTour {steps} bind:index name="Guided tour of a model family" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'root'}
			<p>
				Time to use everything on real models. This family starts with <strong>Qwen3-8B-Base</strong
				>, pretrained on 36 trillion tokens <Cite id="qwen3-8b-base-card" />.
			</p>
			<p>It is the text continuer of chapter 1: it knows a lot, and it is not an assistant.</p>
		{:else if step === 'chat'}
			<p>
				Its makers turned it into <strong>Qwen3-8B</strong>, which you can talk to. Their report
				says that it learned from larger Qwen3 models <Cite id="qwen3" />.
			</p>
			<p>That is distillation, chapter 7: first the teacher's texts, then its probabilities.</p>
		{:else if step === 'crowd'}
			<p>
				The weights are public, so anyone can build on them. Its makers did too. Here are nine
				models out of many more, and <strong>you have met almost every operation</strong>.
			</p>
			<p>
				An adapter (chapter 3), a safety classifier (2), an abliterated version (8), two merges (9),
				another distillation (7), and a compressed copy.
			</p>
		{:else if step === 'label'}
			<p>
				Model hubs label these links. Three of our models carry the same one: <strong
					>“finetune”</strong
				>. Watch what their documents say instead.
			</p>
			<p>
				One learned from larger models <Cite id="qwen3" />, one was trained on labelled examples <Cite
					id="qwen3guard"
				/>. The third, by its own card, had its weights edited. Three chapters, one word.
			</p>
			{@render views()}
		{:else if step === 'missing'}
			<p>
				DeepSeek-R1-0528-Qwen3-8B shows no parent, as if it came from nowhere. Its own card says
				that it was made from Qwen3-8B-Base, with text by a much larger model <Cite
					id="r1-0528-qwen3-8b"
				/>.
			</p>
			<p>
				The tree is made of declarations. <strong>No label means “not declared”</strong>, not “made
				from scratch”.
			</p>
			{@render views()}
		{:else if step === 'merge'}
			<p>
				This model for Cantonese is filed as a merge of two others. That sounds like a simple mix.
			</p>
			<p>
				The label leaves out a step: <strong>the base was first trained further</strong>, on 784
				million tokens of Cantonese and Hong Kong text <Cite id="cantonese-chat-vector" />. By the
				authors' own test, the gain was mostly in knowledge of the culture.
			</p>
			{@render views()}
		{:else}
			<p>
				Behind each name there is a recipe, and you know the steps. So ask: <strong
					>what did it start from, what was done, and who measured it?</strong
				>
			</p>
			<p>When a card does not say, that is information too.</p>
			<p>In the explorer, open each model and see what is known and what is not.</p>
			<div class="actions">
				<button class="btn nudge" onclick={onlab}>Open the explorer</button>
			</div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<p class="ask">
			{#if view === 'hub'}What the <strong>Hub</strong> records{:else}What the
				<strong>documents</strong> say{/if}
		</p>
		<Tree {view} lit={focus[id]} />
		<p class="illustrative">
			Real repositories. Metadata and cards were read on 1 January 2027 and may have changed since.
			Arrows go from a parent to the model made from it; dashed = named only in the card's text.
		</p>
	{/snippet}
</GuidedTour>

{#snippet views()}
	<div class="actions">
		<button class="btn" aria-pressed={view === 'hub'} onclick={() => show('hub')}>The Hub</button>
		<button class="btn" aria-pressed={view === 'docs'} onclick={() => show('docs')}
			>The documents</button
		>
	</div>
{/snippet}
