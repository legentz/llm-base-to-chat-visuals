<script lang="ts">
	import { attempts } from '#lib/data/rlvr.js';
	import type { GroupStep } from '#lib/math/grpo.js';

	/** Eight answers to the same question, side by side: what each got and which way it pushes. */
	let { group, stage }: { group: GroupStep; stage: 'answers' | 'rewards' | 'push' } = $props();
	const passes = $derived(group.rewards.reduce((a, b) => a + b, 0));
	const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
</script>

<div class="tray">
	<p class="eyebrow">
		One group of {group.samples.length}{stage === 'answers'
			? ''
			: ` · average ${(passes / group.samples.length).toFixed(2)}`}
	</p>
	<ol>
		{#each group.samples as s, k (k)}
			{@const a = group.advantages[k]}
			<li
				class:pass={stage !== 'answers' && group.rewards[k]}
				class:fail={stage !== 'answers' && !group.rewards[k]}
				style:--k={k}
			>
				<b>{attempts[s].id}</b>
				<span class="r">{stage === 'answers' ? '?' : group.rewards[k]}</span>
				<span class="push" class:show={stage === 'push'} class:flat={a === 0}>
					<span class="arrow" aria-hidden="true">{a > 0 ? '↑' : a < 0 ? '↓' : '–'}</span>
					{signed(a)}
				</span>
			</li>
		{/each}
	</ol>
</div>

<style>
	.eyebrow {
		margin: 0 0 6px;
		font-size: 11px;
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		gap: 5px;
	}
	li {
		--c: var(--line);
		display: grid;
		justify-items: center;
		padding: 5px 0;
		border: 1.5px solid var(--c);
		border-radius: 8px;
		font-size: 13px;
		line-height: 1.35;
		animation: in 0.4s both;
		animation-delay: calc(var(--k) * 90ms);
		transition: border-color 0.4s;
	}
	.pass {
		--c: var(--c-chosen);
		background: color-mix(in srgb, var(--c-chosen) 12%, var(--surface));
	}
	.fail {
		--c: color-mix(in srgb, var(--c-rejected) 55%, var(--line));
	}
	.r {
		font-family: var(--mono);
		color: var(--ink-2);
	}
	.push {
		display: grid;
		justify-items: center;
		font-size: 11px;
		font-variant-numeric: tabular-nums;
		color: var(--c-rejected);
		opacity: 0;
		transition: opacity 0.5s;
	}
	.pass .push {
		color: var(--c-chosen);
	}
	.push.flat {
		color: var(--ink-3);
	}
	.push.show {
		opacity: 1;
	}
	.arrow {
		font-size: 18px;
		font-weight: 700;
		line-height: 1.1;
	}
	@keyframes in {
		from {
			opacity: 0;
			transform: translateY(-8px);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		li {
			animation: none;
		}
	}
</style>
