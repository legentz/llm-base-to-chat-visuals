<script lang="ts">
	import { N, real } from '#lib/data/lora-tour.js';

	export type Part = 'frozen' | 'strips' | 'grid' | 'target';
	/**
	 * The frozen weights, the two strips and the grid they make when they cross. Every cell of the
	 * grid is one row of the left strip against one column of the top strip: hover to see which.
	 */
	let {
		lit,
		width,
		B,
		A,
		grid,
		target,
		missing,
		cell = $bindable(),
		merged = 0,
		locked = true
	}: {
		lit: readonly Part[];
		width: number;
		B: ArrayLike<number>;
		A: ArrayLike<number>;
		grid: ArrayLike<number>;
		target: ArrayLike<number>;
		missing: number;
		/** Highlighted cell of the grid, [row, column]. */
		cell?: [number, number];
		/** 0 to 1: the change slides onto the frozen weights. */
		merged?: number;
		locked?: boolean;
	} = $props();

	let W = $state(820);
	const wide = $derived(W >= 640);
	const C = $derived(wide ? 7.5 : 6);
	const S = $derived(N * C);
	const MAXW = 8;
	// Wide: frozen | strips + grid | target. Narrow: strips + grid on top, the two squares below.
	const gx = $derived(wide ? Math.max(310, W * 0.42) : 62 + (W - 62 - S) / 2);
	const gy = $derived(34 + MAXW * C + 10);
	const fx = $derived(wide ? 6 : 4);
	const fy = $derived(wide ? gy : gy + S + 62);
	const tx = $derived(wide ? W - S - 6 : W - S - 4);
	const ty = $derived(wide ? gy : fy);
	const H = $derived((wide ? gy : fy) + S + 44);
	const on = (p: Part) => lit.includes(p);

	const peak = (v: ArrayLike<number>) => Math.max(0.05, ...Array.from(v, Math.abs));
	const gmax = $derived(peak(target) * 0.8);
	const smax = 1.2;
	const fill = (v: number) => (v >= 0 ? 'var(--c-lora)' : 'var(--c-base)');
	const op = (v: number, max: number) => Math.min(1, Math.abs(v) / max);
	const big = Array.from({ length: N * N }, (_, i) => i);
	const strip = $derived(Array.from({ length: N * width }, (_, i) => i));
	/** A fixed pattern that stands for the billions of weights we never touch. */
	const texture = big.map(
		(i) => 0.18 + 0.5 * Math.abs(Math.sin(i * 12.9898) * Math.cos(i * 4.137))
	);
	const dx = $derived(merged * (fx - gx));
	const dy = $derived(merged * (fy - gy));

	function point(e: PointerEvent) {
		const box = (e.currentTarget as SVGElement).getBoundingClientRect();
		const at = (v: number, size: number) =>
			Math.max(0, Math.min(N - 1, Math.floor((v / size) * N)));
		cell = [at(e.clientY - box.top, box.height), at(e.clientX - box.left, box.width)];
	}
</script>

<div class="wrap" bind:clientWidth={W}>
	<svg
		viewBox={`0 0 ${W} ${H}`}
		role="img"
		aria-label="Frozen weights plus a change made by two strips"
	>
		<g class="part" class:on={on('frozen')}>
			<text x={fx + S / 2} y={fy - 12} text-anchor="middle" class="head">Original weights</text>
			<g transform={`translate(${fx},${fy})`}>
				{#each big as i (i)}
					<rect
						x={(i % N) * C}
						y={Math.floor(i / N) * C}
						width={C + 0.3}
						height={C + 0.3}
						fill="var(--c-base)"
						fill-opacity={texture[i]}
					/>
				{/each}
			</g>
			<rect x={fx} y={fy} width={S} height={S} class="frame" />
			{#if locked && merged < 0.5}
				<g transform={`translate(${fx + S / 2},${fy + S / 2})`} class="lock">
					<circle r="24" />
					<path d="M-6,-2v-4a6,6 0 0 1 12,0v4" />
					<rect x="-9" y="-2" width="18" height="13" rx="2.5" />
				</g>
			{/if}
			<text x={fx + S / 2} y={fy + S + 19} text-anchor="middle" class="note"
				>{merged >= 0.5 ? 'updated, same size' : locked ? 'frozen' : ''}</text
			>
		</g>
		{#if wide}
			<text
				x={(fx + S + gx - MAXW * C - 10) / 2}
				y={gy + S / 2 + 11}
				class="plus"
				text-anchor="middle">+</text
			>
		{/if}

		<g class="part" class:on={on('strips')}>
			<g transform={`translate(${gx - 10 - width * C},${gy})`}>
				{#each strip as i (i)}
					<rect
						x={(i % width) * C}
						y={Math.floor(i / width) * C}
						width={C + 0.3}
						height={C + 0.3}
						fill={fill(B[i])}
						fill-opacity={op(B[i], smax)}
						class:faded={cell && Math.floor(i / width) !== cell[0]}
					/>
				{/each}
				<rect width={width * C} height={S} class="frame strip" />
			</g>
			<g transform={`translate(${gx},${gy - 10 - width * C})`}>
				{#each strip as i (i)}
					<rect
						x={(i % N) * C}
						y={Math.floor(i / N) * C}
						width={C + 0.3}
						height={C + 0.3}
						fill={fill(A[i])}
						fill-opacity={op(A[i], smax)}
						class:faded={cell && i % N !== cell[1]}
					/>
				{/each}
				<rect width={S} height={width * C} class="frame strip" />
			</g>
			<text x={gx + S / 2} y="18" text-anchor="middle" class="head">Two thin strips</text>
		</g>

		<g class="part" class:on={on('grid')}>
			<g transform={`translate(${gx + dx},${gy + dy})`} opacity={1 - 0.45 * merged}>
				<rect width={S} height={S} class="paper" fill-opacity={1 - merged} />
				{#each big as i (i)}
					<rect
						x={(i % N) * C}
						y={Math.floor(i / N) * C}
						width={C + 0.3}
						height={C + 0.3}
						fill={fill(grid[i])}
						fill-opacity={op(grid[i], gmax)}
					/>
				{/each}
				<rect width={S} height={S} class="frame" />
				{#if cell}
					<path
						class="cross"
						d={`M0,${(cell[0] + 0.5) * C}H${cell[1] * C}M${(cell[1] + 0.5) * C},0V${cell[0] * C}`}
					/>
					<rect x={cell[1] * C} y={cell[0] * C} width={C} height={C} class="cell" />
				{/if}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<rect
					width={S}
					height={S}
					fill="transparent"
					onpointermove={point}
					onpointerleave={() => (cell = undefined)}
				/>
			</g>
			<text x={gx + S / 2} y={gy + S + 19} text-anchor="middle" class="note"
				>{merged > 0.5 ? '' : 'the change they make'}</text
			>
		</g>

		<g class="part" class:on={on('target')}>
			<text x={tx + S / 2} y={ty - 12} text-anchor="middle" class="head">Change we want</text>
			<g transform={`translate(${tx},${ty})`}>
				{#each big as i (i)}
					<rect
						x={(i % N) * C}
						y={Math.floor(i / N) * C}
						width={C + 0.3}
						height={C + 0.3}
						fill={fill(target[i])}
						fill-opacity={op(target[i], gmax)}
					/>
				{/each}
				<rect width={S} height={S} class="frame" />
			</g>
			<text x={tx + S / 2} y={ty + S + 19} text-anchor="middle" class="note"
				>still missing: <tspan class="num">{Math.round(100 * missing)}%</tspan></text
			>
		</g>
	</svg>
	<ul class="key-list">
		<li><span class="sw" style:--kc="var(--c-lora)"></span>raise this number</li>
		<li><span class="sw" style:--kc="var(--c-base)"></span>lower it</li>
		<li>
			A toy of {N} × {N} numbers; one real matrix is {real.side.toLocaleString('en-US')} × {real.side.toLocaleString(
				'en-US'
			)}.
		</li>
	</ul>
</div>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		font-family: var(--font);
	}
	.part {
		opacity: 0.16;
		transition: opacity 0.6s ease;
	}
	.part.on {
		opacity: 1;
	}
	.head {
		font-size: 13px;
		font-weight: 600;
		fill: var(--ink);
	}
	.note {
		font-size: 12.5px;
		fill: var(--ink-2);
	}
	.num {
		font-weight: 700;
		fill: var(--ink);
		font-variant-numeric: tabular-nums;
	}
	.plus {
		font-size: 34px;
		fill: var(--ink-2);
	}
	.paper {
		fill: var(--surface);
	}
	.frame {
		fill: none;
		stroke: var(--ink-3);
	}
	.strip {
		stroke: var(--c-lora);
		stroke-width: 1.5;
	}
	.faded {
		opacity: 0.25;
	}
	.cell {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2;
	}
	.cross {
		stroke: var(--ink);
		stroke-width: 1.2;
		stroke-dasharray: 3 3;
	}
	.lock circle {
		fill: var(--surface);
	}
	.lock path {
		fill: none;
		stroke: var(--ink);
		stroke-width: 2.5;
	}
	.lock rect {
		fill: var(--ink);
	}
</style>
