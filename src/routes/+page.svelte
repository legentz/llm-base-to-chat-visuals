<script lang="ts">
	import { chapters, chapterHref, stageLabel } from '#lib/chapters.js';
	import PipelineMap from '#lib/components/PipelineMap.svelte';
</script>

<svelte:head>
	<title>LLM Base-to-Chat Visuals: from base model to chat model</title>
	<meta
		name="description"
		content="Interactive, simulated walkthrough of how base LLMs become instruct/chat models: SFT, LoRA, RLHF, DPO, RLVR, distillation, abliteration and merging."
	/>
</svelte:head>

<section class="intro">
	<p class="eyebrow">Interactive explainer</p>
	<h1>How a base LLM becomes a chat model</h1>
	<p class="lede">
		A pretrained model is trained to continue text. <strong>Post-training</strong> turns that into an
		assistant: it answers in a chat format, follows instructions, knows when to refuse and, in some recipes,
		reasons at length. Each technique here comes with a hands-on simulation and links to the primary sources.
	</p>
</section>

<section class="map-wrap">
	<p class="first">
		A <strong>checkpoint</strong> is a saved set of model weights that you can load and use. Follow an
		arrow to see how one version becomes another.
	</p>
	<PipelineMap />
</section>

<h2 class="toc-title">Chapters</h2>
<ol class="toc">
	{#each chapters as c (c.slug)}
		<li class="card" style:--stage={`var(--stage-${c.stage})`}>
			<span class="eyebrow">{String(c.n).padStart(2, '0')} · {stageLabel[c.stage]}</span>
			{#if c.ready}
				<a href={chapterHref(c.slug)}><h2>{c.title}</h2></a>
			{:else}
				<h2 class="soon">{c.title} <small>coming soon</small></h2>
			{/if}
			<p>{c.blurb}</p>
		</li>
	{/each}
</ol>

<style>
	.first {
		margin: 0 0 12px;
		color: var(--ink-2);
	}
	.intro {
		max-width: var(--maxw);
		margin: 0 auto;
		padding: 56px 16px 24px;
	}
	h1 {
		font-size: clamp(2rem, 5vw, 3.2rem);
		margin: 8px 0 12px;
		max-width: 18ch;
	}
	.lede {
		font-size: 1.2rem;
		color: var(--ink-2);
		max-width: 60ch;
	}
	.map-wrap {
		max-width: var(--maxw);
		margin: 0 auto 48px;
		padding: 0 16px;
	}
	.toc-title {
		max-width: var(--maxw);
		margin: 0 auto 16px;
		padding: 0 16px;
		font-size: 1.4rem;
	}
	.toc {
		list-style: none;
		max-width: var(--maxw);
		margin: 0 auto;
		padding: 0 16px;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
		gap: 16px;
	}
	.toc li {
		padding: 16px 18px;
		border-top: 4px solid var(--stage);
	}
	.toc h2 {
		font-size: 1.15rem;
		margin: 6px 0;
	}
	.toc a {
		color: var(--ink);
		text-decoration: none;
	}
	.toc a:hover h2 {
		text-decoration: underline;
	}
	.toc p {
		margin: 0;
		color: var(--ink-2);
		font-size: 14px;
	}
	.soon {
		color: var(--ink-3);
	}
	.soon small {
		font-size: 11px;
		font-weight: 500;
	}
</style>
