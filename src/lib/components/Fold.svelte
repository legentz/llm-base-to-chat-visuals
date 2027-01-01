<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * Maths on request: the text around it must make sense while this is closed. Used for formulas
	 * in the articles and for "the numbers on screen" in the guided tours.
	 */
	let { label = 'Show the formula', children }: { label?: string; children: Snippet } = $props();
</script>

<details class="fold">
	<summary>{label}</summary>
	<div class="body">{@render children()}</div>
</details>

<style>
	.fold {
		margin: 0.8em 0;
		border-left: 3px solid var(--line);
		padding-left: 12px;
	}
	summary {
		cursor: pointer;
		font-size: 14px;
		font-weight: 600;
		color: var(--focus);
		width: fit-content;
	}
	.fold[open] > summary {
		color: var(--ink-2);
	}
	.body > :global(:first-child) {
		margin-top: 8px;
	}
	.body > :global(:last-child) {
		margin-bottom: 4px;
	}
</style>
