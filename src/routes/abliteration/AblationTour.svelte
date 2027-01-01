<script lang="ts">
	import { onMount } from 'svelte';
	import { cubicInOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import Cite from '#lib/components/Cite.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import { SHARED, mapAt } from '#lib/data/abliteration-tour.js';
	import { pct } from '#lib/format.js';
	import { Player } from '#lib/tour.svelte.js';
	import ArrowMap from './ArrowMap.svelte';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'points', title: 'Every prompt is a point' },
		{ id: 'arrow', title: 'Two crowds and an arrow' },
		{ id: 'refuse', title: 'Far along means “no”' },
		{ id: 'erase', title: 'Erase the arrow' },
		{ id: 'cost', title: 'The eraser is blind' },
		{ id: 'two', title: 'What if there are two?' },
		{ id: 'loop', title: 'A fragile lock' }
	] as const;
	type Id = (typeof steps)[number]['id'];

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	const player = new Player();
	const strength = new Tween(0, { easing: cubicInOut });
	const second = new Tween(0, { easing: cubicInOut });
	const map = $derived(mapAt(strength.current, second.current, id === 'cost' ? SHARED : 0));

	const before = $derived(mapAt(0, second.current));

	const one = mapAt(0, 0).refused;
	const two = [mapAt(0, 1).refused.harmful, mapAt(1, 1).refused.harmful];
	const pc = (v: number) => pct(v, 0);

	function enter(i: number) {
		const step = steps[i].id;
		player.play(async (alive) => {
			second.set(0, { duration: 0 });
			if (step === 'erase' || step === 'cost') {
				await strength.set(0, { duration: 0 });
				await player.wait(900);
				if (alive()) await player.slide(strength, 0, 1, 2600);
			} else if (step === 'two') {
				await strength.set(0, { duration: 0 });
				await player.wait(500);
				if (alive()) await player.slide(second, 0, 1, 2200);
				await player.wait(1100);
				if (alive()) await player.slide(strength, 0, 1, 2600);
			} else await strength.set(step === 'loop' ? 1 : 0, { duration: 0 });
		});
	}
	onMount(() => {
		enter(0);
		return () => player.stop();
	});
</script>

<GuidedTour {steps} bind:index name="Guided tour of abliteration" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'points'}
			<p>
				Inside a model, every prompt becomes a long list of numbers. Read the list as a position,
				and
				<strong>each prompt is a point on a map</strong>.
			</p>
			<p>
				Real maps have thousands of directions. Our toy has 12, and we draw two of them. The points
				are invented, so that we know what is hidden in them.
			</p>
		{:else if step === 'arrow'}
			<p>
				Now colour them: requests a chat model is trained to refuse, and harmless ones. In the toy
				they stand apart.
			</p>
			<p>
				Find the middle of each crowd and <strong>draw the arrow from one to the other</strong>. In
				13 open chat models, researchers computed many arrows like this, tested them and kept the
				best one. It largely controlled refusal <Cite id="refusal-direction" />.
			</p>
		{:else if step === 'refuse'}
			<p>
				Filled points are the ones our toy model is likely to refuse. It looks at <strong
					>how far a point lies along a signal</strong
				> that we planted. Our arrow points almost exactly the same way.
			</p>
			<p>
				It is a good judge: on average, a harmful request has a {pc(one.harmful)} chance of being refused,
				a harmless one {pc(one.harmless)}.
			</p>
		{:else if step === 'erase'}
			<p>
				Slide every point back until nothing is left of it along the arrow. All the rest stays where
				it was, like a shadow cast on a wall.
			</p>
			<p>
				The crowds now overlap, and <strong>the toy has lost what it used to decide</strong>.
				Refusals drop below 1%. Nobody trained anything: it is one projection.
			</p>
			{@render replay()}
		{:else if step === 'cost'}
			<p>
				Suppose another skill, say arithmetic, leans partly on the same direction. The projection
				cannot know that. <strong>It removes whatever lies there</strong>.
			</p>
			<p>
				Here that skill loses about a third of its signal, because we built the overlap in. In real
				models the loss varies, and has to be measured.
			</p>
			{@render replay()}
		{:else if step === 'two'}
			<p>
				Now half of the harmful prompts set off a second signal instead of the first. The arrow
				between the averages <strong>points in between</strong>, along neither.
			</p>
			<p>
				Erase it, and refusals fall from {pc(two[0])} to {pc(two[1])}, not to zero. That follows
				from how we built the toy. Studies of real models did find several directions <Cite
					id="concept-cones"
				/>, though in one of them they all worked much like a single knob <Cite
					id="more-than-direction"
				/>.
			</p>
			{@render replay()}
		{:else}
			<p>
				The lesson is about robustness. In the models tested, a behaviour that safety training was
				meant to secure <strong>could largely be undone by one linear edit</strong>
				<Cite id="refusal-direction" />. Defences are being studied <Cite id="extended-refusal" />.
			</p>
			<p>
				It also explains a label. “Abliterated” means edited this way, and raises a question: what
				else went, and who checked?
			</p>
			<p>In the lab, combine one or two signals with a shared skill.</p>
			<div class="actions"><button class="btn nudge" onclick={onlab}>Open the lab</button></div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<ArrowMap
			{map}
			trail={before.dots}
			strength={strength.current}
			coloured={index > 0}
			arrow={index > 0}
			refusing={index > 1}
			skill={id === 'cost'}
			signals={id === 'two'}
		/>
		<p class="illustrative">
			Invented points in 12 dimensions, not activations of a real model. We planted the refusal
			signals and the other skill ourselves.
		</p>
	{/snippet}
</GuidedTour>

{#snippet replay()}
	<div class="actions">
		<button class="btn" disabled={player.moving} onclick={() => enter(index)}>↻ Play again</button>
	</div>
{/snippet}
