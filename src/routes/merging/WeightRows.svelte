<script lang="ts">
	import { CLASH, N } from '#lib/data/merging-tour.js';

	export interface Row {
		id: string;
		name: string;
		color: string;
		tau: number[];
		/** Faint bars behind the current ones: what was there before trimming. */
		ghost?: number[];
		skills: [number, number];
		lit: boolean;
	}
	/** Three models as rows: what changed in each weight, and how much of each skill that gives. */
	let { rows, clash }: { rows: Row[]; clash: boolean } = $props();

	let W = $state(480);
	const H = 100;
	const bw = $derived(W / N);
	const size = (v: number) => (Math.min(Math.abs(v), 2.2) / 2.2) * (H / 2 - 3);
	const names = ['skill A', 'skill B'];
	const say = (v: number) => `${v < -0.005 ? '−' : ''}${Math.abs(100 * v).toFixed(0)}%`;
</script>

<div class="rows">
	{#each rows as r, i (r.id)}
		<div class="row" class:on={r.lit}>
			<span class="name" style:color={r.color}>{r.name}</span>
			{#if i === 0}
				<div class="bars" bind:clientWidth={W}>{@render bars(r)}</div>
			{:else}
				<div class="bars">{@render bars(r)}</div>
			{/if}
			<dl>
				{#each r.skills as v, k (k)}
					<div>
						<dt>{names[k]}</dt>
						<dd>
							<span class="track"
								><span style:width={`${100 * Math.max(0, v)}%`} style:background={rows[k].color}
								></span></span
							>
							<b>{say(v)}</b>
						</dd>
					</div>
				{/each}
			</dl>
		</div>
	{/each}
</div>

{#snippet bars(r: Row)}
	<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Change in each weight: ${r.name}`}>
		<rect x="0" y="0" width={W} height={H} rx="6" class="paper" />
		<rect x="0" y="0" width={bw * CLASH} height={H} class="clash" class:on={clash} />
		<line x1="0" x2={W} y1={H / 2} y2={H / 2} />
		{#if r.ghost}
			{#each r.ghost as v, i (i)}
				<rect
					x={i * bw + 1}
					width={Math.max(1, bw - 2)}
					y={v >= 0 ? H / 2 - size(v) : H / 2}
					height={size(v)}
					fill={r.color}
					fill-opacity="0.16"
				/>
			{/each}
		{/if}
		{#each r.tau as v, i (i)}
			<rect
				x={i * bw + 1}
				width={Math.max(1, bw - 2)}
				y={v >= 0 ? H / 2 - size(v) : H / 2}
				height={size(v)}
				fill={r.color}
			/>
		{/each}
	</svg>
{/snippet}

<style>
	.rows {
		display: grid;
		gap: 12px;
	}
	.row {
		display: grid;
		grid-template-columns: 74px minmax(0, 1fr) 190px;
		gap: 12px;
		align-items: center;
		opacity: 0.14;
		transition: opacity 0.6s;
	}
	.row.on {
		opacity: 1;
	}
	.name {
		font-weight: 600;
		font-size: 14px;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
	}
	.paper {
		fill: var(--surface-2);
	}
	line {
		stroke: var(--ink-3);
		opacity: 0.6;
	}
	.clash {
		fill: var(--c-rejected);
		opacity: 0;
		transition: opacity 0.6s;
	}
	.clash.on {
		opacity: 0.16;
	}
	dl {
		margin: 0;
		display: grid;
		gap: 8px;
	}
	dl div {
		display: grid;
		grid-template-columns: 46px 1fr;
		gap: 8px;
		align-items: center;
	}
	dt {
		font-size: 12.5px;
		color: var(--ink-2);
	}
	dd {
		margin: 0;
		display: grid;
		grid-template-columns: 1fr 44px;
		gap: 8px;
		align-items: center;
	}
	b {
		font-size: 13.5px;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.track {
		height: 10px;
		border-radius: 5px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.track span {
		display: block;
		height: 100%;
	}
	@media (max-width: 640px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
			gap: 6px;
		}
	}
</style>
