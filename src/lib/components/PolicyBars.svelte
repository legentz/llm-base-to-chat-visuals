<script lang="ts" module>
	export interface PolicyRow {
		id: string;
		text: string;
		/** Small label after the text, e.g. "chosen". */
		tag?: string;
		/** Colour token of the bar and tag. */
		color?: string;
	}
</script>

<script lang="ts">
	import { pct, sci } from '#lib/format.js';

	/** Probability of each canned answer under the current policy, with a tick at the reference. */
	let {
		rows,
		pi,
		ref,
		label
	}: { rows: PolicyRow[]; pi: readonly number[]; ref: readonly number[]; label: string } = $props();
</script>

<ul class="policy" aria-label={label}>
	{#each rows as r, i (r.id)}
		<li style:--rc={r.color ?? 'var(--c-base)'}>
			<span class="badge">{r.id}</span>
			<span class="text"
				>{r.text}{#if r.tag}<span class="tag">{r.tag}</span>{/if}</span
			>
			<span class="num" title={sci(pi[i])}>{pct(pi[i])}</span>
			<span class="track">
				<span class="fill" style:width={`${100 * pi[i]}%`}></span>
				<span class="reftick" style:left={`${100 * ref[i]}%`}></span>
			</span>
		</li>
	{/each}
</ul>

<style>
	.policy {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	li {
		display: grid;
		grid-template-columns: 20px 1fr 52px;
		gap: 3px 8px;
		align-items: center;
		font-size: 13px;
	}
	.badge {
		display: inline-grid;
		place-items: center;
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: var(--ink);
		color: var(--bg);
		font-family: var(--mono);
		font-size: 11px;
		font-weight: 600;
	}
	.text {
		color: var(--ink-2);
		line-height: 1.35;
		overflow-wrap: anywhere;
	}
	.tag {
		margin-left: 6px;
		padding: 0 6px;
		border-radius: 999px;
		border: 1px solid var(--rc);
		color: var(--rc);
		font-size: 11px;
		font-weight: 600;
		white-space: nowrap;
	}
	.num {
		font-family: var(--mono);
		font-size: 12px;
		text-align: right;
		color: var(--ink-2);
	}
	.track {
		grid-column: 2 / 4;
		position: relative;
		height: 9px;
		background: var(--surface-2);
		border-radius: 3px;
	}
	.fill {
		display: block;
		height: 100%;
		background: var(--rc);
		border-radius: 3px;
	}
	.reftick {
		position: absolute;
		top: -2px;
		bottom: -2px;
		border-left: 2px solid var(--c-ref);
	}
</style>
