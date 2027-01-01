<script lang="ts">
	import { onMount } from 'svelte';
	import { cubicInOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import LossCurve from '#lib/components/LossCurve.svelte';
	import Slider from '#lib/components/Slider.svelte';

	import {
		DEFAULT_WIDTH,
		N,
		REAL_WIDTH,
		STEPS,
		WIDTHS,
		real,
		runOf,
		stripNumbers,
		target
	} from '#lib/data/lora-tour.js';
	import { Player } from '#lib/tour.svelte.js';
	import LoraScene, { type Part } from './LoraScene.svelte';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'big', title: 'Billions of numbers' },
		{ id: 'freeze', title: 'Leave them alone' },
		{ id: 'strips', title: 'Two thin strips' },
		{ id: 'zero', title: 'Start from no change' },
		{ id: 'train', title: 'Train only the strips' },
		{ id: 'width', title: 'How wide is enough?' },
		{ id: 'merge', title: 'Fold it back in' },
		{ id: 'loop', title: 'Small, cheap, swappable' }
	] as const;
	type Id = (typeof steps)[number]['id'];
	const LIT: Record<Id, Part[]> = {
		big: ['frozen'],
		freeze: ['frozen', 'target'],
		strips: ['strips', 'grid'],
		zero: ['strips', 'grid'],
		train: ['strips', 'grid', 'target'],
		width: ['strips', 'grid', 'target'],
		merge: ['frozen', 'grid'],
		loop: ['frozen', 'strips', 'grid', 'target']
	};

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	const player = new Player();
	const t = new Tween(0, { easing: cubicInOut });
	const merged = new Tween(0, { easing: cubicInOut });
	let w = $state(DEFAULT_WIDTH);
	let cell: [number, number] | undefined = $state();

	const width = $derived(WIDTHS[w]);
	const run = $derived(runOf(width));
	const s = $derived(Math.round(t.current));
	const f = $derived(run.factors[s]);
	const curves = $derived(
		(id === 'width' || id === 'loop' ? WIDTHS : [width]).map((v) => ({
			name: `width ${v}`,
			color: v === width ? 'var(--c-lora)' : 'var(--ink-3)',
			values: runOf(v).relError.map((e) => 100 * e),
			dashed: v !== width
		}))
	);

	function enter(i: number) {
		const step = steps[i].id;
		w = DEFAULT_WIDTH;
		cell = undefined;
		player.play(async (alive) => {
			if (step !== 'merge') merged.set(0, { duration: 0 });
			if (step === 'train') await player.slide(t, 0, STEPS, 6000);
			else if (step === 'strips') {
				await t.set(STEPS, { duration: 0 });

				// Walk a few cells so the crossing can be seen without touching anything.
				for (const c of [
					[4, 5],
					[4, 14],
					[13, 14],
					[13, 20],
					[19, 8]
				] as [number, number][]) {
					await player.wait(850);
					if (!alive()) return;
					cell = c;
				}
				await player.wait(1400);
				if (alive()) cell = undefined;
			} else if (step === 'merge') {
				await t.set(STEPS, { duration: 0 });
				await merged.set(0, { duration: 0 });
				await player.wait(900);
				if (alive()) await player.slide(merged, 0, 1, 2400);
			} else {
				const done = step === 'width' || step === 'loop';
				await t.set(done ? STEPS : 0, { duration: 0 });
			}
		});
	}
	onMount(() => {
		enter(0);
		return () => player.stop();
	});

	const big = (v: number) =>
		v >= 1e9
			? `${(v / 1e9).toFixed(1)} billion`
			: v >= 1e6
				? `${(v / 1e6).toFixed(1)} million`
				: v.toLocaleString('en-US');
	const missing = $derived(run.relError[s]);
	const show: [number, number] = $derived(cell ?? [4, 5]);
	const parts = $derived(
		Array.from({ length: width }, (_, k) => [f.B[show[0] * width + k], f.A[k * N + show[1]]])
	);
	const sg = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(2);
</script>

<GuidedTour {steps} bind:index name="Guided tour of LoRA" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'big'}
			<p>
				Inside, a model is tables of numbers called weights. Qwen3-8B, a small one by today's
				standards, has {big(real.total)}.
			</p>
			<p>
				Ordinary fine-tuning changes all of them, and keeps notes on each while it works. Model and
				notes together take about <strong>{Math.round(real.fullGB)} GB of memory</strong> in a common
				setup. The working space for the text it reads comes on top.
			</p>
		{:else if step === 'freeze'}
			<p>
				What if we lock the original weights and learn <strong>only the change</strong>? Use the
				model as “original + change”, and keep the two apart.
			</p>
			<p>
				On the far side is the change we would like to make. Orange numbers should go up, grey-blue
				ones down. But a change this size is as big as the model itself. No gain yet.
			</p>
		{:else if step === 'strips'}
			<p>
				Here is the trick. Store two thin strips and <strong>cross them</strong>: each cell of the
				square comes from one row of the left strip and one column of the top one <Cite
					id="lora"
				/>.
			</p>
			<p>
				{stripNumbers(width)} numbers fill a square of {N * N}. In a real {real.side.toLocaleString(
					'en-US'
				)} × {real.side.toLocaleString('en-US')} table, strips of width {REAL_WIDTH} need {(
					(100 * real.strips) /
					real.matrix
				).toFixed(1)}% of the space.
			</p>
			<p class="small">Move over the square to see which row and column meet.</p>
			<Fold label="Show the calculation">
				<p class="small">Cell at row {show[0] + 1}, column {show[1] + 1}:</p>
				<p class="calc">
					{#each parts as [b, a], k (k)}{k ? ' + ' : ''}{sg(b)} × {sg(a)}{/each} ≈
					<b>{sg(run.snapshots[s][show[0] * N + show[1]])}</b>
				</p>
			</Fold>
		{:else if step === 'zero'}
			<p>
				At the start the left strip is filled with zeros, and the top one with small random numbers.
				Anything times zero is zero.
			</p>
			<p>
				So the square is blank, and <strong>the model behaves exactly as before</strong>. Training
				starts from a model that already works, not from a random jolt.
			</p>
		{:else if step === 'train'}
			<p>
				Now train, touching nothing but the strips. The square fills in and begins to look like the
				change we wanted.
			</p>
			<p>
				It does not arrive all the way: {Math.round(
					100 * runOf(WIDTHS[DEFAULT_WIDTH]).relError[STEPS]
				)}% is still missing. Strips this thin can only draw simple patterns. In this toy
				<strong>they end up with the strongest ones</strong>.
			</p>
			{@render replay()}
			<Fold label="What does “missing” mean?"
				><p class="small">
					Take the difference between the two squares, cell by cell, square it and add everything
					up. Then compare with the same sum for the wanted change alone. 100% = nothing learned
					yet.
				</p></Fold
			>
		{:else if step === 'width'}
			<p>Make the strips wider and they can draw more.</p>
			<Slider
				label="Width"
				bind:value={w}
				min={0}
				max={WIDTHS.length - 1}
				step={1}
				format={(i) => String(WIDTHS[i])}
			/>
			<p>
				Width {width}: {stripNumbers(width)} numbers, {Math.round(100 * run.relError[STEPS])}%
				missing. Its real name is <strong>rank</strong>.
			</p>
			<p class="small">
				This toy's change is complicated on purpose. The bet behind LoRA is that a simple change is
				enough for a real fine-tune <Cite id="lora" />. Often it matches full training, not always:
				the article says where.
			</p>
		{:else if step === 'merge'}
			<p>
				When training is done there are two options. Add the change to the original weights, once.
				The model is <strong>as large and as fast as before</strong>.
			</p>
			<p>
				Or keep the strips as a separate little file, an <strong>adapter</strong>. One shared model
				can then have many, one per task.
			</p>
			{@render replay()}
		{:else}
			<p>
				Lock the model, learn a thin change, add it back. That is <strong>LoRA</strong>. For
				Qwen3-8B, memory goes from about {Math.round(real.fullGB)} to {Math.round(real.loraGB)} GB, with
				width {REAL_WIDTH}.
			</p>
			<p>
				What is left is mostly the locked model. <strong>QLoRA</strong> shrinks that too, by storing
				it with fewer digits <Cite id="qlora" />.
			</p>
			<p>In the lab, draw the real matrices to scale and train other widths.</p>
			<div class="actions"><button class="btn nudge" onclick={onlab}>Open the lab</button></div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<LoraScene
			lit={LIT[id]}
			{width}
			B={f.B}
			A={f.A}
			grid={run.snapshots[s]}
			target={target.T}
			{missing}
			bind:cell
			merged={merged.current}
			locked={index > 0}
		/>
		<div class="chart" class:off={id !== 'train' && id !== 'width' && id !== 'loop'}>
			<LossCurve
				series={curves}
				step={s}
				yLabel="% missing"
				xLabel="training steps"
				yMax={100}
				height={140}
				format={(v) => `${Math.round(v)}%`}
			/>
		</div>
		<p class="illustrative">
			A toy computed live: real training of two small strips towards an invented change. Memory
			figures are calculated from Qwen3-8B's published shape and leave out activations.
		</p>
	{/snippet}
</GuidedTour>

{#snippet replay()}
	<div class="actions">
		<button class="btn" disabled={player.moving} onclick={() => enter(index)}>↻ Play again</button>
	</div>
{/snippet}

<style>
	.chart {
		max-width: 520px;
		margin-top: 8px;
		transition: opacity 0.5s;
	}
	.chart.off {
		opacity: 0;
	}
</style>
