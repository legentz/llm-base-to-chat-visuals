<script lang="ts">
	import { family, nodeById } from '#lib/data/family.js';

	/**
	 * The family tree, shared by the guided tour (which lights it up piece by piece) and the explorer
	 * (where every box is a button).
	 */
	let {
		view,
		selected,
		onselect,
		lit
	}: {
		/** Labels and edges as the Hub records them, or as the documents tell them. */
		view: 'hub' | 'docs';
		selected?: string;
		onselect?: (id: string) => void;
		/** Ids in focus; undefined = all. */
		lit?: readonly string[];
	} = $props();

	const uid = $props.id();
	const isLit = (id: string) => !lit || lit.includes(id);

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

	const edges = $derived(
		family.flatMap((n) =>
			n.parents
				.filter((p) => view === 'docs' || p.in === 'both')
				.map((p) => ({
					key: `${p.from}-${n.id}`,
					...line(nodeById.get(p.from)!, n),
					hidden: p.in === 'docs',
					active: n.id === selected || p.from === selected,
					lit: isLit(n.id) && isLit(p.from)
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
</script>

<div class="tree" bind:clientWidth={treeW}>
	<svg viewBox={`0 0 ${treeW} ${TREE_H}`} aria-hidden="true">
		<defs>
			{#each ['plain', 'active'] as k (k)}
				<marker
					id={`${uid}-${k}`}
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
				marker-end={`url(#${uid}-${e.active ? 'active' : 'plain'})`}
				class:hidden-edge={e.hidden}
				class:active={e.active}
				class:dim={!e.lit}
			/>
		{/each}
	</svg>
	{#each family as n (n.id)}
		<button
			class="node"
			class:dim={!isLit(n.id)}
			class:bright={lit && isLit(n.id)}
			style:--nc={n.color}
			style:--x={`${n.x}%`}
			style:--y={`${n.y}%`}
			aria-pressed={onselect ? selected === n.id : undefined}
			disabled={!onselect}
			onclick={() => onselect?.(n.id)}
		>
			<span class="name">{n.name}</span>
			<span class="op" class:none={view === 'hub' && !n.hub}>{label(n)}</span>
			{#if from(n)}<span class="from">from {from(n)}{n.hubExtra ?? ''}</span>{/if}
		</button>
	{/each}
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
	line,
	.node {
		transition: opacity 0.6s;
	}
	line.dim {
		opacity: 0.1;
	}
	.node.dim {
		opacity: 0.16;
	}
	.node.bright {
		box-shadow: 0 2px 10px color-mix(in srgb, var(--nc) 28%, transparent);
	}
	.node:disabled {
		cursor: default;
		color: var(--ink);
	}
	.node:disabled:hover {
		border-color: var(--line);
		border-left-color: var(--nc);
	}
</style>
