<script lang="ts">
	import Slider from '#lib/components/Slider.svelte';
	import { groupAdvantages } from '#lib/math/grpo.js';

	const G = 8;
	let k = $state(1);
	const rewards = $derived(Array.from({ length: G }, (_, i) => (i < k ? 1 : 0)));
	const rows = $derived(
		(['std', 'mean'] as const).map((norm) => {
			const a = groupAdvantages(rewards, norm);
			return {
				norm,
				label: norm === 'std' ? '(r − mean) / std, as in GRPO' : 'r − mean, as in Dr. GRPO',
				right: k > 0 ? a[0] : null,
				wrong: k < G ? a[G - 1] : null
			};
		})
	);
	const MAX = Math.sqrt(G - 1);
	const show = (v: number | null) =>
		v === null ? 'none' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
</script>

<figure class="card figure-card">
	<div class="lab-controls">
		<Slider
			label="Correct answers in a group of 8"
			bind:value={k}
			min={0}
			max={G}
			step={1}
			format={(v) => `${v}/8`}
		/>
	</div>
	{#each rows as r (r.norm)}
		<div class="row">
			<p>{r.label}</p>
			{#each [{ n: 'each correct', v: r.right, c: 'var(--c-chosen)' }, { n: 'each wrong', v: r.wrong, c: 'var(--c-rejected)' }] as b (b.n)}
				<div class="bar">
					<span>{b.n}</span>
					<span class="track"
						><span
							class="fill"
							style:background={b.c}
							style:width={`${(100 * Math.abs(b.v ?? 0)) / MAX}%`}
						></span></span
					>
					<span class="num">{show(b.v)}</span>
				</div>
			{/each}
		</div>
	{/each}
	<figcaption>
		{#if k === 0 || k === G}
			All rewards are equal. There is nothing to compare, and the advantages are zero in both
			versions.
		{:else}
			Bar length is the size of the advantage. Dividing by the standard deviation enlarges the
			updates most when almost every answer is right or almost every answer is wrong. This figure
			uses the population standard deviation; some libraries use the sample one, which gives
			slightly smaller values.
		{/if}
	</figcaption>
</figure>

<style>
	.row p {
		margin: 0 0 4px;
		font-size: 14px;
		font-weight: 600;
	}
	.bar {
		display: grid;
		grid-template-columns: 90px 1fr 50px;
		gap: 8px;
		align-items: center;
		font-size: 13px;
		color: var(--ink-2);
	}
	.track {
		height: 9px;
		background: var(--surface-2);
		border-radius: 3px;
	}
	.fill {
		display: block;
		height: 100%;
		border-radius: 3px;
	}
	.num {
		font-family: var(--mono);
		font-size: 12px;
		text-align: right;
	}
</style>
