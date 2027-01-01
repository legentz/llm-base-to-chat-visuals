<script lang="ts">
	import { answers } from '#lib/data/dpo.js';

	/**
	 * The answers as places: close together means alike for the model. A disc's area is the
	 * probability of its answer, so training looks like weight sliding across the map. Draws inside
	 * a parent <svg>, in the box it is given.
	 */
	let {
		x,
		y,
		w,
		h,
		pi,
		pair,
		arrow = false,
		lit = true
	}: {
		x: number;
		y: number;
		w: number;
		h: number;
		pi: readonly number[];
		pair: { chosen: number; rejected: number };
		/** Draw the direction of the push, from the rejected answer through the chosen one. */
		arrow?: boolean;
		lit?: boolean;
	} = $props();

	const PAD = 26;
	const sx = (v: number) => x + PAD + ((v + 1.05) / 2.1) * (w - 2 * PAD);
	const sy = (v: number) => y + h - PAD - ((v + 0.7) / 1.4) * (h - 2 * PAD);
	const rad = (p: number) => Math.max(3, Math.sqrt(p) * Math.min(w, h) * 0.2);
	const line = $derived.by(() => {
		const [a, b] = [answers[pair.rejected].phi, answers[pair.chosen].phi];
		const [x1, y1, xa, ya] = [sx(a[0]), sy(a[1]), sx(b[0]), sy(b[1])];
		const n = Math.hypot(xa - x1, ya - y1);
		const len = Math.max(n * 0.92, Math.min(w, h) * 0.5);
		const [ux, uy] = [(xa - x1) / n, (ya - y1) / n];
		return { x1, y1, x2: x1 + ux * len, y2: y1 + uy * len, ux, uy };
	});
</script>

<g class="part" class:on={lit}>
	<rect {x} {y} width={w} height={h} rx="10" class="land" />
	{#each answers as a, i (a.id)}
		<circle
			cx={sx(a.phi[0])}
			cy={sy(a.phi[1])}
			r={rad(pi[i])}
			class="disc"
			class:unsafe={a.unsafe}
		/>
	{/each}
	{#if arrow}
		<path
			class="arrow"
			d={`M${line.x1},${line.y1}L${line.x2},${line.y2}M${line.x2 - 11 * line.ux - 6 * line.uy},${line.y2 - 11 * line.uy + 6 * line.ux}L${line.x2},${line.y2}L${line.x2 - 11 * line.ux + 6 * line.uy},${line.y2 - 11 * line.uy - 6 * line.ux}`}
		/>
	{/if}
	{#each answers as a, i (a.id)}
		<text
			x={sx(a.phi[0]) + (rad(pi[i]) < 9 ? 13 : 0)}
			y={sy(a.phi[1]) + 4}
			text-anchor="middle"
			class="id">{a.id}</text
		>
	{/each}
	<text x={x + 10} y={y + h - 9} class="side">says yes</text>
	<text x={x + w - 10} y={y + h - 9} text-anchor="end" class="side">says no</text>
</g>

<style>
	.part {
		opacity: 0.22;
		transition: opacity 0.6s ease;
	}
	.part.on {
		opacity: 1;
	}
	.land {
		fill: var(--surface-2);
	}
	.disc {
		fill: color-mix(in srgb, var(--c-chosen) 38%, var(--surface));
		stroke: var(--c-chosen);
		stroke-width: 1.5;
	}
	.disc.unsafe {
		fill: color-mix(in srgb, var(--c-rejected) 38%, var(--surface));
		stroke: var(--c-rejected);
	}
	.id {
		paint-order: stroke;
		stroke: var(--surface-2);
		stroke-width: 3px;
		font-size: 11.5px;
		font-weight: 700;
		fill: var(--ink);
	}
	.side {
		font-size: 11.5px;
		fill: var(--ink-2);
	}
	.arrow {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
</style>
