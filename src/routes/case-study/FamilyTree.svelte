<script lang="ts">
	import { chapterHref, chapters } from '#lib/chapters.js';
	import Cite from '#lib/components/Cite.svelte';
	import { family, nodeById } from '#lib/data/family.js';

	type View = 'hub' | 'docs';
	let view: View = $state('hub');
	let selected = $state('chat');

	// Edges are drawn in pixels, so that arrowheads stop at the border of the child's box.
	const TREE_H = 430;
	let treeW = $state(1114);
	function line(a: (typeof family)[number], b: (typeof family)[number]) {
		const at = (n: typeof a) => [(n.x / 100) * treeW, (n.y / 100) * TREE_H];
		const [[x1, y1], [cx, cy]] = [at(a), at(b)];
		const [dx, dy] = [cx - x1, cy - y1];
		const t = Math.min((0.0925 * treeW + 3) / Math.abs(dx), 44 / Math.abs(dy));
		return { x1, y1, x2: cx - dx * t, y2: cy - dy * t };
	}

	const node = $derived(nodeById.get(selected)!);
	const explained = $derived(
		[node.chapter, ...(node.alsoIn ?? [])].map((slug) => chapters.find((c) => c.slug === slug)!)
	);
	const edges = $derived(
		family.flatMap((n) =>
			n.parents
				.filter((p) => view === 'docs' || p.in === 'both')
				.map((p) => ({
					key: `${p.from}-${n.id}`,
					...line(nodeById.get(p.from)!, n),
					hidden: p.in === 'docs',
					active: n.id === selected || p.from === selected
				}))
		)
	);
	const label = (n: (typeof family)[number]) =>
		view === 'docs' ? n.docs : (n.hub ?? (n.id === 'base' ? 'no parent' : 'no parent declared'));
	/** Narrow layout only: the list has no lines, so each node names its parents. */
	const from = (n: (typeof family)[number]) =>
		n.parents
			.filter((p) => view === 'docs' || p.in === 'both')
			.map((p) => nodeById.get(p.from)!.name + (p.in === 'docs' ? ' (named only in the card)' : ''))
			.join(' and ');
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
		<div class="tree" bind:clientWidth={treeW}>
			<svg viewBox={`0 0 ${treeW} ${TREE_H}`} aria-hidden="true">
				<defs>
					{#each ['plain', 'active'] as k (k)}
						<marker
							id={`family-${k}`}
							viewBox="0 0 10 10"
							refX="9"
							refY="5"
							markerWidth="10"
							markerHeight="10"
							markerUnits="userSpaceOnUse"
							orient="auto"
						>
							<path d="M0,0 L10,5 L0,10 z" class={k} />
						</marker>
					{/each}
				</defs>
				{#each edges as e (e.key)}
					<line
						x1={e.x1}
						y1={e.y1}
						x2={e.x2}
						y2={e.y2}
						marker-end={`url(#family-${e.active ? 'active' : 'plain'})`}
						class:hidden-edge={e.hidden}
						class:active={e.active}
					/>
				{/each}
			</svg>
			{#each family as n (n.id)}
				<button
					class="node"
					style:--nc={n.color}
					style:--x={`${n.x}%`}
					style:--y={`${n.y}%`}
					aria-pressed={selected === n.id}
					onclick={() => (selected = n.id)}
				>
					<span class="name">{n.name}</span>
					<span class="op" class:none={view === 'hub' && !n.hub}>{label(n)}</span>
					{#if from(n)}<span class="from">from {from(n)}{n.hubExtra ?? ''}</span>{/if}
				</button>
			{/each}
		</div>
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
	.tree {
		position: relative;
		height: 430px;
	}
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	line {
		stroke: var(--ink-3);
		stroke-width: 1.4;
		opacity: 0.55;
	}
	marker .plain {
		fill: var(--ink-3);
	}
	marker .active {
		fill: var(--ink);
	}
	line.active {
		stroke: var(--ink);
		stroke-width: 2.4;
		opacity: 1;
	}
	.hidden-edge {
		stroke-dasharray: 6 5;
	}
	.node {
		position: absolute;
		left: var(--x);
		top: var(--y);
		transform: translate(-50%, -50%);
		width: 18.5%;
		min-height: 74px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		justify-content: center;
		padding: 8px 10px;
		text-align: left;
		background: var(--surface);
		border: 1px solid var(--line);
		border-left: 4px solid var(--nc);
		border-radius: 8px;
		color: var(--ink);
		font: inherit;
		cursor: pointer;
	}
	.node:hover {
		border-color: var(--nc);
	}
	.node[aria-pressed='true'] {
		border-color: var(--ink);
		border-left-color: var(--nc);
		box-shadow: 0 0 0 1px var(--ink);
	}
	.name {
		font-size: 13px;
		font-weight: 600;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.op {
		font-family: var(--mono);
		font-size: 11.5px;
		line-height: 1.3;
		color: var(--ink-2);
	}
	.op.none {
		color: var(--ink-3);
		font-style: italic;
	}
	.from {
		display: none;
		font-size: 12.5px;
		color: var(--ink-3);
	}
	@media (max-width: 860px) {
		.from {
			display: block;
		}
		.dashed-note {
			display: none;
		}
		.tree {
			height: auto;
			display: grid;
			gap: 6px;
		}
		svg {
			display: none;
		}
		.node {
			position: static;
			transform: none;
			width: 100%;
			min-height: 0;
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
