<script lang="ts">
	import { chapters, chapterHref } from '#lib/chapters.js';
	import Cite from './Cite.svelte';

	/**
	 * Landing-page map: data and model checkpoints are nodes, techniques are edges. Edge pills link to the
	 * chapter that explains the technique. The top row names a model that really went through these
	 * stages in this order (Tülu 3 on Llama 3.1). Don't put Qwen3-8B there: it was post-trained by
	 * distillation from larger Qwen3 models. For the same reason the preference edge is DPO, not RLHF.
	 * On narrow screens the same nodes and edges are drawn as a vertical list. */
	interface Node {
		id: string;
		x: number;
		y: number;
		title: string;
		sub: string;
		color: string;
	}
	interface Edge {
		from: string;
		to: string;
		label: string;
		chapter: string;
		/** Optional label offset along the curve, as a fraction (default 0.5). */
		t?: number;
	}

	const W = 156;
	const H = 58;
	const nodes: Node[] = [
		{
			id: 'corpus',
			x: 85,
			y: 90,
			title: 'Web-scale text',
			sub: '~15T tokens',
			color: 'var(--ink-3)'
		},
		{
			id: 'base',
			x: 365,
			y: 90,
			title: 'Base model',
			sub: 'Llama 3.1 8B',
			color: 'var(--c-base)'
		},
		{
			id: 'sft',
			x: 645,
			y: 90,
			title: 'SFT model',
			sub: 'chat format',
			color: 'var(--stage-alignment)'
		},
		{
			id: 'pref',
			x: 925,
			y: 90,
			title: 'Preference-tuned',
			sub: 'chosen ≻ rejected',
			color: 'var(--stage-alignment)'
		},
		{
			id: 'instruct',
			x: 1185,
			y: 90,
			title: 'Chat model',
			sub: 'Tülu 3 8B',
			color: 'var(--c-instruct)'
		},
		{
			id: 'student',
			x: 365,
			y: 320,
			title: 'Small student',
			sub: 'copies outputs',
			color: 'var(--stage-efficiency)'
		},
		{
			id: 'abliterated',
			x: 645,
			y: 320,
			title: 'Abliterated',
			sub: '…-abliterated',
			color: 'var(--stage-derivation)'
		},
		{
			id: 'lora',
			x: 925,
			y: 320,
			title: 'Domain fine-tune',
			sub: 'LoRA adapter',
			color: 'var(--stage-efficiency)'
		},
		{
			id: 'merge',
			x: 1185,
			y: 320,
			title: 'Merged model',
			sub: 'mergekit',
			color: 'var(--stage-derivation)'
		}
	];
	const edges: Edge[] = [
		{ from: 'corpus', to: 'base', label: 'Pretraining', chapter: 'base-vs-instruct' },
		{ from: 'base', to: 'sft', label: 'SFT', chapter: 'sft' },
		{ from: 'sft', to: 'pref', label: 'DPO', chapter: 'dpo' },
		{ from: 'pref', to: 'instruct', label: 'RLVR', chapter: 'rlvr' },
		{ from: 'instruct', to: 'student', label: 'Distillation', chapter: 'distillation', t: 0.6 },
		{ from: 'instruct', to: 'abliterated', label: 'Abliteration', chapter: 'abliteration', t: 0.6 },
		{ from: 'instruct', to: 'lora', label: 'LoRA', chapter: 'lora', t: 0.6 },
		{ from: 'instruct', to: 'merge', label: 'Merging', chapter: 'merging', t: 0.45 },
		{ from: 'lora', to: 'merge', label: '', chapter: 'merging' }
	];

	const byId = new Map(nodes.map((n) => [n.id, n]));
	const chapterBySlug = new Map(chapters.map((c) => [c.slug, c]));

	/** Cubic path between node borders: horizontal for same-row nodes, vertical-ish otherwise. */
	function geometry(e: Edge) {
		const a = byId.get(e.from)!;
		const b = byId.get(e.to)!;
		let p0: [number, number], p3: [number, number], c1: [number, number], c2: [number, number];
		if (a.y === b.y) {
			const dir = Math.sign(b.x - a.x);
			p0 = [a.x + (dir * W) / 2, a.y];
			p3 = [b.x - (dir * W) / 2, b.y];
			c1 = [(p0[0] + p3[0]) / 2, p0[1]];
			c2 = c1;
		} else {
			p0 = [a.x, a.y + H / 2];
			p3 = [b.x, b.y - H / 2];
			c1 = [p0[0], p0[1] + 110];
			c2 = [p3[0], p3[1] - 110];
		}
		const t = e.t ?? 0.5;
		const u = 1 - t;
		const pt = (i: 0 | 1) =>
			u ** 3 * p0[i] + 3 * u * u * t * c1[i] + 3 * u * t * t * c2[i] + t ** 3 * p3[i];
		return {
			d: `M${p0[0]},${p0[1]} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p3[0]},${p3[1]}`,
			lx: pt(0),
			ly: pt(1)
		};
	}

	// Vertical version for phones: the main chain, then one line per derivation.
	const chain = edges.filter((e) => byId.get(e.from)!.y === 90 && byId.get(e.to)!.y === 90);
	const derived = edges.filter((e) => e.from === 'instruct');

	let hover: string | null = $state(null);
	const active = (e: Edge) => hover === e.chapter;
</script>

<figure class="map card">
	<svg viewBox="0 0 1280 400" role="group" aria-labelledby="map-title">
		<title id="map-title">
			Post-training pipeline: base model to chat model, plus community derivations
		</title>
		<defs>
			<marker
				id="arrow"
				viewBox="0 0 10 10"
				refX="9"
				refY="5"
				markerWidth="7"
				markerHeight="7"
				orient="auto-start-reverse"
			>
				<path d="M0,0 L10,5 L0,10 z" fill="var(--ink-3)" />
			</marker>
		</defs>

		<text class="row-label" x="10" y="30">Core pipeline (what the lab does)</text>
		<text class="row-label" x="10" y="390">Derivations (what the community does)</text>
		<line x1="10" x2="1270" y1="205" y2="205" class="divider" />

		{#each edges as e (e.from + e.to)}
			{@const g = geometry(e)}
			<path d={g.d} class="edge" class:active={active(e)} marker-end="url(#arrow)" />
			<path d={g.d} class="flow" class:active={active(e)} />
		{/each}

		{#each nodes as n (n.id)}
			<g transform={`translate(${n.x - W / 2},${n.y - H / 2})`}>
				<rect width={W} height={H} rx="10" class="node" style:--nc={n.color} />
				<rect width="6" height={H} rx="3" fill={n.color} />
				<text x="16" y="25" class="ntitle">{n.title}</text>
				<text x="16" y="43" class="nsub">{n.sub}</text>
			</g>
		{/each}

		{#each edges.filter((e) => e.label) as e (e.label)}
			{@const g = geometry(e)}
			{@const ch = chapterBySlug.get(e.chapter)!}
			{@const w = e.label.length * 7 + 38}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<g
				transform={`translate(${g.lx - w / 2},${g.ly - 13})`}
				onmouseenter={() => (hover = e.chapter)}
				onmouseleave={() => (hover = null)}
			>
				{#if ch.ready}
					<a href={chapterHref(ch.slug)} aria-label={`Chapter ${ch.n}: ${ch.title}`}>
						<rect width={w} height="26" rx="13" class="pill ready" class:active={active(e)} />
						<text x="12" y="17" class="pnum">{String(ch.n).padStart(2, '0')}</text>
						<text x="30" y="17" class="plabel">{e.label}</text>
					</a>
				{:else}
					<rect width={w} height="26" rx="13" class="pill" />
					<text x="12" y="17" class="pnum">{String(ch.n).padStart(2, '0')}</text>
					<text x="30" y="17" class="plabel soon">{e.label}</text>
				{/if}
			</g>
		{/each}
	</svg>

	{#snippet box(n: Node)}
		<span class="vnode" style:--nc={n.color}
			><strong>{n.title}</strong> <span class="mono">{n.sub}</span></span
		>
	{/snippet}
	{#snippet step(e: Edge)}
		{@const ch = chapterBySlug.get(e.chapter)!}
		<span class="vstep"
			><span aria-hidden="true">↓</span>
			<a href={chapterHref(ch.slug)}
				><span class="mono">{String(ch.n).padStart(2, '0')}</span> {e.label}</a
			></span
		>
	{/snippet}
	<div class="vertical">
		<p class="eyebrow">Core pipeline (what the lab does)</p>
		<ol>
			<li>{@render box(byId.get(chain[0].from)!)}</li>
			{#each chain as e (e.to)}
				<li>{@render step(e)}{@render box(byId.get(e.to)!)}</li>
			{/each}
		</ol>
		<p class="eyebrow">Derivations of the chat model (what the community does)</p>
		<ul>
			{#each derived as e (e.to)}
				<li>{@render step(e)}{@render box(byId.get(e.to)!)}</li>
			{/each}
		</ul>
	</div>

	<figcaption>
		The first box is data, the others are model checkpoints, and arrows are techniques: click one to
		open its chapter. The top row follows Tülu 3, which applied SFT, then DPO, then RLVR to Llama
		3.1 base models <Cite id="tulu3" />. The other classic way to learn from preferences, a reward
		model with reinforcement learning, is <a href={chapterHref('rlhf')}>chapter 4</a>. Other labs
		order, repeat or skip these stages: the smaller Qwen3 models, for example, were post-trained by
		distillation from larger ones <Cite id="qwen3" />. The bottom row shows typical derivations. A
		distilled student learns from the chat model's outputs but starts from its own base weights, and
		LoRA can be used at any training stage.
	</figcaption>
</figure>

<style>
	.vertical {
		display: none;
	}
	.vertical ol,
	.vertical ul {
		list-style: none;
		margin: 8px 0 18px;
		padding: 0;
		display: grid;
		gap: 4px;
	}
	.vertical li {
		display: grid;
		gap: 4px;
	}
	.vnode {
		padding: 8px 12px;
		border: 1px solid var(--line);
		border-left: 5px solid var(--nc);
		border-radius: 8px;
		font-size: 15px;
	}
	.vnode .mono {
		font-size: 12.5px;
		color: var(--ink-3);
	}
	.vstep {
		display: flex;
		align-items: center;
		gap: 8px;
		padding-left: 14px;
		color: var(--ink-3);
	}
	.vstep a {
		padding: 6px 12px;
		border: 1px solid var(--ink-3);
		border-radius: 999px;
		color: var(--ink);
		font-size: 14px;
		font-weight: 600;
		text-decoration: none;
	}
	@media (max-width: 720px) {
		.map > svg {
			display: none;
		}
		.vertical {
			display: block;
		}
	}
	.map {
		margin: 0;
		padding: 12px;
		overflow-x: auto;
	}
	svg {
		display: block;
		width: 100%;
		min-width: 640px;
		height: auto;
		font-family: var(--font);
	}
	.row-label {
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		fill: var(--ink-3);
	}
	.divider {
		stroke: var(--line);
		stroke-dasharray: 4 4;
	}
	.node {
		fill: var(--surface);
		stroke: var(--line);
	}
	.ntitle {
		font-size: 14px;
		font-weight: 600;
		fill: var(--ink);
	}
	.nsub {
		font-size: 11.5px;
		fill: var(--ink-3);
		font-family: var(--mono);
	}
	.edge {
		fill: none;
		stroke: var(--line);
		stroke-width: 2;
		transition: stroke 0.2s;
	}
	.edge.active {
		stroke: var(--ink-2);
	}
	.flow {
		fill: none;
		stroke: var(--c-instruct);
		stroke-width: 2;
		stroke-dasharray: 3 14;
		opacity: 0.55;
		animation: flow 1.6s linear infinite;
	}
	.flow.active {
		opacity: 1;
	}
	@keyframes flow {
		to {
			stroke-dashoffset: -34;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flow {
			animation: none;
		}
	}
	.pill {
		fill: var(--surface-2);
		stroke: var(--line);
	}
	.pill.ready {
		fill: var(--surface);
		stroke: var(--ink-3);
		cursor: pointer;
	}
	.pill.active {
		fill: var(--ink);
	}
	.pill.active ~ text,
	a:hover .plabel,
	a:hover .pnum {
		fill: var(--bg);
	}
	a:hover .pill {
		fill: var(--ink);
	}
	.pnum {
		font-size: 10px;
		font-family: var(--mono);
		fill: var(--ink-3);
	}
	.plabel {
		font-size: 12.5px;
		font-weight: 600;
		fill: var(--ink);
	}
	.plabel.soon {
		fill: var(--ink-3);
	}
	figcaption {
		margin-top: 8px;
		font-size: 13px;
		color: var(--ink-3);
	}
</style>
