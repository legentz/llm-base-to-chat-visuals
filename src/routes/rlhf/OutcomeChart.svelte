<script lang="ts">
	import { line, scaleLinear } from 'd3';
	import { PUSH_FAR, outcome, type Outcome } from '#lib/data/rlhf-tour.js';

	/** Judge and people as the model moves away from where it started: the line grows with training. */
	let { push, whole }: { push: number; whole: boolean } = $props();

	let W = $state(420);
	const H = 150;
	const m = { t: 12, r: 62, b: 22, l: 10 };
	const all = Array.from({ length: 121 }, (_, i) => outcome((i / 120) ** 2 * PUSH_FAR));
	const now = $derived(outcome(push));
	const trail = $derived([...all.filter((o) => o.distance < now.distance), now]);

	const x = $derived(
		scaleLinear()
			.domain([0, all.at(-1)!.distance])
			.range([m.l, W - m.r])
	);
	const y = scaleLinear()
		.domain([-1, 2.3])
		.range([H - m.b, m.t]);
	const path = (pts: Outcome[], key: 'judge' | 'people') =>
		line<Outcome>()
			.x((o) => x(o.distance))
			.y((o) => y(o[key]))(pts) ?? '';
	// Keep the two end labels apart while the lines are still close.
	const gap = $derived(Math.max(0, 14 - (y(now.people) - y(now.judge))) / 2);
</script>

<div bind:clientWidth={W}>
	<svg
		viewBox={`0 0 ${W} ${H}`}
		class="plot"
		role="img"
		aria-label={`Compared with the start, the judge's score is ${now.judge.toFixed(1)} and people's opinion is ${now.people.toFixed(1)}`}
	>
		<line x1={m.l} x2={W - m.r} y1={y(0)} y2={y(0)} class="grid" />
		<text x={m.l} y={y(0) + 13} class="tick">as good as at the start</text>
		{#if whole}
			<path d={path(all, 'judge')} class="judge faint" />
			<path d={path(all, 'people')} class="people faint" />
		{/if}
		<path d={path(trail, 'judge')} class="judge" />
		<path d={path(trail, 'people')} class="people" />
		<circle cx={x(now.distance)} cy={y(now.judge)} r="4.5" class="judge" />
		<circle cx={x(now.distance)} cy={y(now.people)} r="4.5" class="people" />
		{#if now.distance > 0.15}
			<text x={x(now.distance) + 9} y={y(now.judge) + 4 - gap} class="judge">judge</text>
			<text x={x(now.distance) + 9} y={y(now.people) + 4 + gap} class="people">people</text>
		{/if}
		<text x={(m.l + W - m.r) / 2} y={H - 4} class="axis" text-anchor="middle"
			>distance from the starting model →</text
		>
	</svg>
</div>

<style>
	path {
		fill: none;
		stroke-width: 2.5;
	}
	path.judge {
		stroke: var(--c-reward);
	}
	path.people {
		stroke: var(--c-chosen);
	}
	.faint {
		stroke-opacity: 0.25;
		stroke-dasharray: 4 4;
	}
	circle.judge {
		fill: var(--c-reward);
	}
	circle.people {
		fill: var(--c-chosen);
	}
	text.judge,
	text.people {
		font-size: 12.5px;
		font-weight: 600;
		fill: var(--ink);
	}
</style>
