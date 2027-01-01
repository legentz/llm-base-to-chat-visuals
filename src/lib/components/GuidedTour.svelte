<script lang="ts" module>
	export interface TourStep {
		id: string;
		title: string;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * One scene, one idea at a time: a short card next to a scene that never leaves the screen. The
	 * page owns the scene and reacts to `onenter`, which also fires when the reader goes back.
	 */
	let {
		steps,
		index = $bindable(0),
		name,
		onenter,
		card,
		scene
	}: {
		steps: readonly TourStep[];
		index?: number;
		name: string;
		onenter?: (i: number) => void;
		card: Snippet<[string]>;
		scene: Snippet;
	} = $props();

	const step = $derived(steps[index]);
	function go(i: number) {
		if (i < 0 || i >= steps.length) return;
		index = i;
		onenter?.(i);
	}
</script>

<section class="tour card" aria-label={name}>
	<div class="text">
		<div class="words" aria-live="polite">
			<h2 class="title">{step.title}</h2>
			{#key step.id}
				<div class="content">{@render card(step.id)}</div>
			{/key}
		</div>
		<div class="nav">
			<button class="arrow" onclick={() => go(index - 1)} disabled={index === 0} aria-label="Back"
				>‹</button
			>
			<div class="middle">
				<div class="segments">
					{#each steps as s, i (s.id)}
						<button
							class="seg"
							class:done={i <= index}
							aria-label={`Step ${i + 1}: ${s.title}`}
							aria-current={i === index ? 'step' : undefined}
							title={s.title}
							onclick={() => go(i)}
						></button>
					{/each}
				</div>
				<span class="count">{index + 1} / {steps.length}</span>
			</div>
			<button
				class="arrow next"
				onclick={() => go(index + 1)}
				disabled={index === steps.length - 1}
				aria-label="Next">›</button
			>
		</div>
	</div>
	<div class="scene">{@render scene()}</div>
</section>

<style>
	.tour {
		display: grid;
		grid-template-columns: 310px minmax(0, 1fr);
		overflow: hidden;
	}
	.text {
		display: flex;
		flex-direction: column;
		padding: 22px 20px 16px;
		border-right: 1px solid var(--line);
	}
	.words {
		flex: 1;
	}
	.title {
		margin: 0 0 10px;
		font-size: 1.4rem;
	}
	.content {
		animation: in 0.45s ease-out;
	}
	.content :global(p) {
		margin: 0 0 12px;
		font-size: 15.5px;
		line-height: 1.55;
		color: var(--ink-2);
	}
	.content :global(strong) {
		color: var(--ink);
	}
	.nav {
		display: flex;
		align-items: center;
		gap: 12px;
		padding-top: 12px;
	}
	.middle {
		flex: 1;
		display: grid;
		gap: 2px;
		justify-items: center;
	}
	.segments {
		display: flex;
		width: 100%;
		gap: 3px;
	}
	.seg {
		flex: 1;
		height: 20px;
		padding: 8px 0;
		border: 0;
		background: var(--line);
		background-clip: content-box;
		transition: background-color 0.3s;
	}
	.seg.done {
		background-color: var(--c-instruct);
	}
	.count {
		font-size: 12px;
		color: var(--ink-3);
		font-variant-numeric: tabular-nums;
	}
	.arrow {
		width: 42px;
		height: 42px;
		border-radius: 50%;
		border: 1px solid var(--line);
		background: var(--surface);
		font-size: 22px;
		line-height: 1;
	}
	.arrow.next:not(:disabled) {
		background: var(--ink);
		color: var(--bg);
		border-color: var(--ink);
	}
	.arrow:disabled {
		opacity: 0.35;
		cursor: default;
	}
	.scene {
		min-width: 0;
		padding: 14px 16px;
	}
	@keyframes in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
	@media (max-width: 900px) {
		.tour {
			grid-template-columns: minmax(0, 1fr);
		}
		.text {
			border-right: 0;
			border-bottom: 1px solid var(--line);
			padding: 16px;
		}
		.scene {
			padding: 12px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.content {
			animation: none;
		}
	}
</style>
