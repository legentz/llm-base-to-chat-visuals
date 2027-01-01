<script lang="ts">
	import { onMount } from 'svelte';
	import { cubicInOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import Cite from '#lib/components/Cite.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import { CLASH, N, calm, clash, nothing } from '#lib/data/merging-tour.js';
	import { Player } from '#lib/tour.svelte.js';
	import WeightRows, { type Row } from './WeightRows.svelte';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'change', title: 'Training leaves a trail' },
		{ id: 'second', title: 'Same start, another skill' },
		{ id: 'average', title: 'Meet in the middle' },
		{ id: 'sum', title: 'Or add both changes' },
		{ id: 'clash', title: 'When they disagree' },
		{ id: 'ties', title: 'Pick a winner' },
		{ id: 'loop', title: 'Easy to make, so measure' }
	] as const;
	type Id = (typeof steps)[number]['id'];

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	const player = new Player();
	const opts = { easing: cubicInOut };
	const a = new Tween(nothing, opts);
	const b = new Tween(nothing, opts);
	const merged = new Tween(nothing, opts);
	let how: 'average' | 'sum' | 'ties' = $state('average');

	const set = $derived(index >= 4 ? clash : calm);
	const trimmed = $derived(id === 'ties' || id === 'loop');
	const rows: Row[] = $derived([
		{
			id: 'a',
			name: 'Model A',
			color: 'var(--c-instruct)',
			tau: a.current,
			ghost: trimmed ? set.a : undefined,
			skills: set.skills(trimmed ? set.a : a.current),
			lit: true
		},
		{
			id: 'b',
			name: 'Model B',
			color: 'var(--c-lora)',
			tau: b.current,
			ghost: trimmed ? set.b : undefined,
			skills: set.skills(trimmed ? set.b : b.current),
			lit: index > 0
		},
		{
			id: 'm',
			name: 'Merged',
			color: 'var(--c-ref)',
			tau: merged.current,
			skills: set.skills(merged.current),
			lit: index > 1
		}
	]);

	function enter(i: number) {
		const step = steps[i].id;
		const s = i >= 4 ? clash : calm;
		how = step === 'sum' ? 'sum' : i >= 5 ? 'ties' : 'average';
		player.play(async (alive) => {
			const now = { duration: 0 };
			a.set(step === 'loop' ? s.trimmedA : s.a, now);
			b.set(step === 'loop' ? s.trimmedB : i > 0 ? s.b : nothing, now);
			merged.set(step === 'loop' ? s.ties : nothing, now);
			if (step === 'change') await player.slide(a, nothing, s.a, 1800);
			else if (step === 'second') await player.slide(b, nothing, s.b, 1800);
			else if (step === 'average' || step === 'clash') {
				await player.wait(900);
				if (alive()) await player.slide(merged, nothing, s.average, 2000);
			} else if (step === 'sum') {
				merged.set(s.average, now);
				await player.wait(900);
				if (alive()) await player.slide(merged, s.average, s.sum, 2000);
			} else if (step === 'ties') {
				await player.wait(900);
				if (!alive()) return;
				b.set(s.trimmedB, { duration: player.ms(1500) });
				await player.slide(a, s.a, s.trimmedA, 1500);
				await player.wait(900);
				if (alive()) await player.slide(merged, nothing, s.ties, 2000);
			}
		});
	}
	function use(next: 'average' | 'sum') {
		how = next;
		player.play(async () => merged.set(clash[next], { duration: player.ms(1200) }));
	}
	onMount(() => {
		enter(0);
		return () => player.stop();
	});

	const pc = (v: number) => `${Math.round(100 * v)}%`;
	const avg = calm.skills(calm.average);
	const sum = calm.skills(calm.sum);
	const tie = clash.skills(clash.ties);
</script>

<GuidedTour {steps} bind:index name="Guided tour of model merging" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'change'}
			<p>
				Take a base model and fine-tune it on skill A. Every weight ends a little higher, a little
				lower, or about where it was. <strong>Those differences are all that was learned</strong>.
			</p>
			<p>Here they are for a toy with {N} weights: one bar for each weight.</p>
			{@render replay()}
		{:else if step === 'second'}
			<p>
				Someone else starts from <strong>the same base</strong> and trains it on skill B. Other weights
				move.
			</p>
			<p>
				Each model is good at its own skill. Could we have one that does both, <strong
					>without any training</strong
				>?
			</p>
			{@render replay()}
		{:else if step === 'average'}
			<p>
				The simplest idea: for each weight, take the average of the two. It works better than it
				sounds, but <strong>every change is cut in half</strong>.
			</p>
			<p>So each skill is only partly there: {pc(avg[0])} and {pc(avg[1])} in this toy.</p>
			{@render replay()}
		{:else if step === 'sum'}
			<p>
				Instead of averaging, <strong>add both changes to the base</strong>, in full. Now the merged
				model has {pc(sum[0])} of one skill and {pc(sum[1])} of the other.
			</p>
			<p>
				It is the lucky case: the two skills needed different weights, so nobody got in the way.
			</p>
			{@render replay()}
		{:else if step === 'clash'}
			<p>
				Now let the skills share {CLASH} weights, the shaded ones, and want them to move in
				<strong>opposite directions</strong>.
			</p>
			<p>There the changes partly cancel out. Averaged or added, both skills suffer.</p>
			<div class="actions">
				<button
					class="btn"
					aria-pressed={how === 'average'}
					disabled={player.moving}
					onclick={() => use('average')}>Average</button
				>
				<button
					class="btn"
					aria-pressed={how === 'sum'}
					disabled={player.moving}
					onclick={() => use('sum')}>Sum</button
				>
			</div>
		{:else if step === 'ties'}
			<p>
				A method called <strong>TIES</strong> first drops the small changes. Then, weight by weight,
				it picks the stronger direction and ignores the other <Cite id="ties" />.
			</p>
			<p>
				No more cancelling out, but someone pays. Here model A made the larger changes, so it wins
				every disputed weight: {pc(tie[0])} of A, {pc(tie[1])} of B.
			</p>
			{@render replay()}
		{:else}
			<p>
				Merging is <strong>arithmetic on weights</strong>, with no training run. How strongly to add
				each change is usually chosen on examples kept aside <Cite id="task-arithmetic" />. The
				models need the same shape and, in practice, the same ancestor.
			</p>
			<p>
				TIES usually beat averaging in its paper <Cite id="ties" at="Table 1" />; in this toy it
				sacrifices a skill. <strong>Measure every merge.</strong>
			</p>
			<p>The lab has more disputes and a fourth method.</p>
			<div class="actions"><button class="btn nudge" onclick={onlab}>Open the lab</button></div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<p class="ask">Change in each of the {N} weights, and what it is worth</p>
		<WeightRows {rows} clash={index >= 4} />
		<ul class="key-list">
			<li>bar up = weight raised, bar down = lowered</li>
			<li>
				100% = all of the base model's error on that skill is gone, 0% = as the base, below = worse
			</li>
			<li class="shade" class:on={index >= 4}>
				<span class="sw" style:--kc="color-mix(in srgb, var(--c-rejected) 30%, transparent)"
				></span>disputed weights
			</li>
		</ul>
		<p class="illustrative">
			An invented toy: two skills and {N} weights, computed live. Real models have billions of weights,
			and it is hard to tell which ones a skill needs.
		</p>
	{/snippet}
</GuidedTour>

{#snippet replay()}
	<div class="actions">
		<button class="btn" disabled={player.moving} onclick={() => enter(index)}>↻ Play again</button>
	</div>
{/snippet}

<style>
	.key-list {
		margin-top: 12px;
	}
	.shade {
		opacity: 0;
		transition: opacity 0.6s;
	}
	.shade.on {
		opacity: 1;
	}
</style>
