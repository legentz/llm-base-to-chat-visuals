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
	/* Small vocabulary shared by the cards of every tour. */
	.content :global(p.small) {
		font-size: 13.5px;
		margin-bottom: 8px;
	}
	.content :global(.actions) {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 12px;
	}
	.content :global(.btn:disabled) {
		opacity: 0.45;
		cursor: default;
	}
	.content :global(.slider) {
		margin-bottom: 12px;
	}
	.content :global(.calc) {
		font-family: var(--mono);
		font-size: 13px;
		line-height: 2.9;
	}
	.content :global(.nudge) {
		border-color: var(--c-instruct);
		animation: nudge 1.8s ease-out infinite;
	}
	@keyframes -global-nudge {
		from {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--c-instruct) 55%, transparent);
		}
		70%,
		to {
			box-shadow: 0 0 0 10px transparent;
		}
	}
	/* Scene furniture: a question on top, a reading panel and a chart below. */
	.scene :global(.ask) {
		margin: 0 0 8px;
		font-size: 1.05rem;
		color: var(--ink-2);
	}
	.scene :global(.ask strong) {
		color: var(--ink);
	}
	.scene :global(.reading) {
		padding: 10px 14px;
		border-radius: var(--radius);
		background: var(--surface-2);
	}
	.scene :global(.reading p) {
		margin: 0;
		font-size: 14px;
		color: var(--ink-2);
	}
	.scene :global(.reading .eyebrow) {
		font-size: 11px;
		margin-bottom: 4px;
	}
	.scene :global(.illustrative) {
		margin: 8px 0 0;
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
		.content,
		.content :global(.nudge) {
			animation: none;
		}
	}
</style>
