<script lang="ts">
	import { chapterHref } from '#lib/chapters.js';
	import ChapterShell from '#lib/components/ChapterShell.svelte';
	import Cite from '#lib/components/Cite.svelte';
	import LabFold from '#lib/components/LabFold.svelte';
	import FamilyTour from './FamilyTour.svelte';
	import FamilyTree from './FamilyTree.svelte';

	let lab: LabFold;
</script>

<ChapterShell slug="case-study">
	{#snippet hero()}
		<FamilyTour onlab={() => lab.open()} />
		<LabFold
			bind:this={lab}
			hint="Open each of the nine models: what the Hub says, what the documents say, and what nobody says."
		>
			<FamilyTree />
		</LabFold>
	{/snippet}

	<h2 id="how-a-family-tree-is-made">How a family tree is made</h2>
	<p>
		Model hubs show which model comes from which. On Hugging Face the information comes from the
		model card: whoever uploads a model can name its parent, or several parents for a merge. The Hub
		infers one of four relations, adapter, merge, quantized or finetune, unless the uploader sets it
		<Cite id="hf-model-cards" />.
	</p>
	<p>
		So the tree is a set of declarations. It is very useful, and it can be incomplete or coarse.
		Switch between the two views in the explorer above to compare the Hub's labels with what the
		documents say. Three differences are worth a closer look.
	</p>

	<h2 id="three-things-the-labels-hide">Three things the labels hide</h2>
	<h3 id="a-missing-parent">A missing parent</h3>
	<p>
		DeepSeek-R1-0528-Qwen3-8B declares no parent. In the Hub's view it starts a family of its own.
		Its card, however, says in plain text that it was made by post-training Qwen3-8B-Base on the
		chain-of-thought of a much larger model <Cite id="r1-0528-qwen3-8b" />. No label means “not
		declared”, not “made from scratch”.
	</p>
	<h3 id="finetune-as-a-catch-all">“Finetune” as a catch-all</h3>
	<p>
		Qwen3-8B, a safety classifier and an abliterated model carry the same label. The first was
		distilled from larger models <Cite id="qwen3" />, the second trained with SFT on labelled
		examples
		<Cite id="qwen3guard" />, and the third, according to its card, had its weights edited to remove
		a refusal direction. Three different chapters of this site, one word on the Hub.
	</p>
	<h3 id="a-merge-with-a-training-run-inside">A merge with a training run inside</h3>
	<p>
		The Cantonese model is filed as a merge of Qwen3-8B-Base and Qwen3-8B. Averaging those two would
		add nothing new about Cantonese or Hong Kong. The important step came before: the base was
		pretrained further on 784 million tokens of Cantonese and Hong Kong text, and that intermediate
		model is not among the declared parents <Cite id="cantonese-chat-vector" />.
	</p>

	<h2 id="licences-and-numbers">Licences and numbers</h2>
	<p>
		A derived model may declare a different licence from its parents, or none. The Qwen models here
		are under Apache 2.0, the DeepSeek model declares MIT, and mergekit-105 declares nothing at all
		<Cite id="mergekit-105-card" />. If you plan to use a model, read the terms of its parents too.
	</p>
	<p>
		Download counts need the same care. They count requests for certain files in the repository, not
		people <Cite id="hf-downloads" />. We left them out.
	</p>

	<h2 id="how-to-read-a-model-card">How to read a model card</h2>
	<p>After ten chapters you have the questions to ask. Many cards answer only some of them.</p>
	<ol>
		<li>
			Is it a <a href={chapterHref('base-vs-instruct')}>base or a chat model</a>? Look for the chat
			template and the training stage, not only for “instruct” in the name.
		</li>
		<li>
			Is it a full model or a <a href={chapterHref('lora')}>LoRA adapter</a>? An adapter needs its
			exact base model.
		</li>
		<li>
			What was it trained on: <a href={chapterHref('sft')}>written examples</a>,
			<a href={chapterHref('rlhf')}>human preferences</a> with or
			<a href={chapterHref('dpo')}>without a reward model</a>, or
			<a href={chapterHref('rlvr')}>checkable rewards</a>?
		</li>
		<li>
			Did another model write the data or act as the <a href={chapterHref('distillation')}
				>teacher</a
			>? Then look at that model's licence and terms as well.
		</li>
		<li>
			Was it <a href={chapterHref('abliteration')}>edited</a> or
			<a href={chapterHref('merging')}>merged</a>? Ask for an evaluation after the change, not only
			of the parents.
		</li>
		<li>Who measured the scores it reports, and can someone else repeat the test?</li>
	</ol>

	<h2 id="from-base-to-chat-and-beyond">From base to chat, and beyond</h2>
	<p>
		We started with a model that only continues text. The steps in this guide turn it into an
		assistant, make it cheaper to adapt, pass its abilities on, and take some of them away again.
		None of these steps is magic. Each is a loss, a dataset or a bit of linear algebra, with a cost
		that someone should measure. When a card does not say what was done, or what it cost, that is
		information too.
	</p>
</ChapterShell>
