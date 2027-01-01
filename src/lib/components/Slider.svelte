<script lang="ts">
	let {
		label,
		value = $bindable(),
		min,
		max,
		step = 0.01,
		format = (v: number) => String(v),
		hint = ''
	}: {
		label: string;
		value: number;
		min: number;
		max: number;
		step?: number;
		format?: (v: number) => string;
		hint?: string;
	} = $props();

	// Explicit `for`: inside a wrapping <label> the <output> would take the label, because it is a
	// labelable element too, and the slider would have no accessible name.
	const id = $props.id();
</script>

<div class="slider" title={hint || undefined}>
	<div class="row">
		<label class="label" for={id}>{label}</label><output for={id}>{format(value)}</output>
	</div>
	<input {id} type="range" bind:value {min} {max} {step} aria-valuetext={format(value)} />
</div>

<style>
	.slider {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 140px;
		flex: 1;
	}
	.row {
		display: flex;
		justify-content: space-between;
		font-size: 13px;
	}
	.label {
		color: var(--ink-2);
	}
	output {
		font-family: var(--mono);
		font-size: 12px;
	}
	input {
		width: 100%;
		accent-color: var(--ink);
	}
</style>
