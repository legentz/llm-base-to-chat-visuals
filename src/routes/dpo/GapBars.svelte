<script lang="ts">
	import { answers } from '#lib/data/dpo.js';

	/** What DPO really trains: how far apart two changes are, not where either of them goes. */
	let {
		up,
		down,
		chosen,
		rejected
	}: { up: number; down: number; chosen: number; rejected: number } = $props();

	const W = 320;
	const MAX = 7.5;
	const x = (v: number) => 236 + (Math.max(-MAX, Math.min(1, v)) / MAX) * 160;
	const times = (v: number) => {
		const f = Math.exp(v);
		return f >= 1 ? `× ${f.toFixed(1)}` : `÷ ${(1 / f).toFixed(1 / f < 10 ? 1 : 0)}`;
	};
	const bars = $derived([
		{ v: up, id: answers[chosen].id, color: 'var(--c-chosen)', y: 30 },
		{ v: down, id: answers[rejected].id, color: 'var(--c-rejected)', y: 60 }
	]);
</script>

<svg
	viewBox={`0 0 ${W} 112`}
	role="img"
	aria-label={`Change since the start: ${bars.map((b) => `${b.id} ${times(b.v)}`).join(', ')}`}
>
	<text x={x(0)} y="12" text-anchor="middle" class="note">start</text>
	<line x1={x(0)} x2={x(0)} y1="17" y2="78" class="zero" />
	{#each bars as b (b.id)}
		<rect
			x={Math.min(x(0), x(b.v))}
			y={b.y - 8}
			width={Math.abs(x(b.v) - x(0))}
			height="16"
			rx="3"
			fill={b.color}
		/>
		<text
			x={b.v < 0 ? x(b.v) - 6 : x(b.v) + 6}
			y={b.y + 4}
			text-anchor={b.v < 0 ? 'end' : 'start'}
			class="val">{b.id} {times(b.v)}</text
		>
	{/each}
	<path class="gap" d={`M${x(down)},86v6H${x(up)}v-6`} />
	<text x={(x(up) + x(down)) / 2} y="107" text-anchor="middle" class="val">the gap</text>
</svg>

<style>
	svg {
		width: 100%;
		max-width: 380px;
		height: auto;
		font-family: var(--font);
	}
	.note {
		font-size: 11px;
		fill: var(--ink-3);
	}
	.zero {
		stroke: var(--ink-3);
	}
	.val {
		font-size: 12px;
		font-weight: 600;
		fill: var(--ink);
		font-variant-numeric: tabular-nums;
	}
	.gap {
		fill: none;
		stroke: var(--ink);
		stroke-width: 1.5;
	}
</style>
