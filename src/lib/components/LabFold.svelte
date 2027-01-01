<script lang="ts">
	import type { Snippet } from 'svelte';

	/** The full experiment, closed until the reader has seen the tour or asks for it. */
	let { hint, children }: { hint: string; children: Snippet } = $props();
	let el: HTMLDetailsElement;
	export function open() {
		el.open = true;
		el.scrollIntoView({ block: 'start' });
		el.querySelector('summary')?.focus({ preventScroll: true });
	}
</script>

<details class="lab-fold card" id="lab" bind:this={el}>
	<summary><strong>The lab</strong> <span>{hint}</span></summary>
	{@render children()}
</details>

<style>
	.lab-fold {
		margin-top: 18px;
		scroll-margin-top: 72px;
	}
	summary {
		padding: 14px 18px;
		cursor: pointer;
	}
	summary span {
		margin-left: 6px;
		color: var(--ink-2);
	}
	.lab-fold[open] {
		padding: 0 14px 14px;
	}
	.lab-fold[open] > summary {
		padding: 14px 4px;
	}
</style>
