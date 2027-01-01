<script lang="ts">
	import { chapterHref, chapters } from '#lib/chapters.js';
	import Cite from '#lib/components/Cite.svelte';
	import { nodeById } from '#lib/data/family.js';
	import Tree from './Tree.svelte';

	type View = 'hub' | 'docs';
	let view: View = $state('hub');
	let selected = $state('chat');

	const node = $derived(nodeById.get(selected)!);
	const explained = $derived(
		[node.chapter, ...(node.alsoIn ?? [])].map((slug) => chapters.find((c) => c.slug === slug)!)
	);
	const parentNames = $derived(
		node.parents
			.filter((p) => p.in === 'both')
			.map((p) => nodeById.get(p.from)!.name)
			.join(' and ')
	);
</script>

<div class="lab-stack">
	<div class="card">
		<div class="lab-controls">
			<div class="btn-group" role="group" aria-label="Source of the labels">
				<button class="btn" aria-pressed={view === 'hub'} onclick={() => (view = 'hub')}
					>What the Hub records</button
				>
				<button class="btn" aria-pressed={view === 'docs'} onclick={() => (view = 'docs')}
					>What the documents say</button
				>
			</div>
		</div>
		<Tree {view} {selected} onselect={(id) => (selected = id)} />
		<p class="lab-note dashed-note">
			Arrows go from a parent to the model derived from it.
			{#if view === 'docs'}
				Dashed: a parent named only in the card's text, not in the Hub metadata.
			{/if}
		</p>
	</div>
	<div class="card detail" aria-live="polite">
		<h3>
			{node.name}{#if node.card}&nbsp;<Cite id={node.card} />{/if}
		</h3>
		<dl>
			<div>
				<dt>On the Hub</dt>
				<dd>
					{#if node.hub}
						“{node.hub}” of {parentNames}{node.hubExtra ?? ''}
					{:else if node.id === 'base'}
						no parent: this is where the family starts
					{:else}
						<strong>no parent declared</strong>, so the Hub does not connect it to Qwen3-8B-Base
					{/if}
				</dd>
			</div>
			<div>
				<dt>In the documents</dt>
				<dd>
					{node.known}{#each node.cites as c (c)}&nbsp;<Cite id={c} />{/each}
				</dd>
			</div>
			{#if node.roles}
				<div>
					<dt>Starting weights</dt>
					<dd>{node.roles.weights}</dd>
				</div>
				<div>
					<dt>Training examples</dt>
					<dd>{node.roles.examples}</dd>
				</div>
			{/if}
			<div>
				<dt>Not stated</dt>
				<dd>{node.unknown}</dd>
			</div>
			<div>
				<dt>Licence</dt>
				<dd>{node.licence}</dd>
			</div>
			<div>
				<dt>Explained in</dt>
				<dd>
					{#each explained as c, i (c.slug)}{#if i},&nbsp;{/if}<a href={chapterHref(c.slug)}
							>Chapter {c.n}, {c.title}</a
						>{/each}
				</dd>
			</div>
		</dl>
	</div>
	<p class="illustrative">
		Nine real repositories, chosen to illustrate several chapters of this site. The family has many
		more. Metadata and cards were read on 1 January 2027 and may have changed since.
	</p>
</div>

<style>
	@media (max-width: 860px) {
		.dashed-note {
			display: none;
		}
	}
	h3 {
		margin: 0;
		font-size: 1.05rem;
	}
	dl {
		margin: 0;
		display: grid;
		gap: 8px;
	}
	dl > div {
		display: grid;
		grid-template-columns: 130px 1fr;
		gap: 12px;
	}
	dt {
		font-size: 13px;
		color: var(--ink-3);
	}
	dd {
		margin: 0;
		font-size: 15px;
		color: var(--ink-2);
	}
	@media (max-width: 560px) {
		dl > div {
			grid-template-columns: 1fr;
			gap: 0;
		}
	}
</style>
