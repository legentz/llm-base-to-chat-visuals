<script lang="ts">
	/** A number in a worked calculation with its name underneath. */
	let { name, value }: { name: string; value: string } = $props();
</script>

<span class="term"><span>{value}</span><i>{name}</i></span>

<style>
	.term {
		display: inline-grid;
		justify-items: center;
		vertical-align: top;
		line-height: 1.3;
		padding: 7px 5px 3px;
		border-radius: 6px;
		background: var(--surface-2);
		color: var(--ink);
	}
	i {
		font: 10.5px var(--font);
		color: var(--ink-2);
	}
</style>
