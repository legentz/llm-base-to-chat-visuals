<script lang="ts">
	import { area, line, max, scaleLinear } from 'd3';
	import StepControls from '#lib/components/StepControls.svelte';
	import {
		fitGaussian,
		gaussianOnGrid,
		GRID,
		twoPeaks,
		type Direction
	} from '#lib/math/distill.js';

	const STEPS = 300;
	const teacher = twoPeaks(0.6);
	let dir: Direction = $state('forward');
	let mu0 = $state(1);
	let step = $state(0);

	const fit = $derived(fitGaussian(teacher, dir, mu0, STEPS));
	const now = $derived(fit[step]);
	const student = $derived(gaussianOnGrid(now.mu, now.sigma));

	const W = 560;
	const H = 200;
	const m = { t: 10, r: 10, b: 26, l: 10 };
	const x = scaleLinear()
		.domain([-6, 6])
		.range([m.l, W - m.r]);
	const y = $derived(
		scaleLinear()
			.domain([0, 1.05 * Math.max(max(teacher) ?? 0, max(student) ?? 0)])
			.range([H - m.b, m.t])
	);
	const teacherArea = $derived(
		area<number>()
			.x((_, i) => x(GRID[i]))
			.y0(y(0))
			.y1((d) => y(d))(teacher) ?? ''
	);
	const studentLine = $derived(
		line<number>()
			.x((_, i) => x(GRID[i]))
			.y((d) => y(d))(student) ?? ''
	);
</script>

<figure class="card figure-card">
	<div class="lab-controls">
		<div class="btn-group" role="group" aria-label="Direction of the KL">
			<button class="btn" aria-pressed={dir === 'forward'} onclick={() => (dir = 'forward')}
				>Forward: KL(teacher ‖ student)</button
			>
			<button class="btn" aria-pressed={dir === 'reverse'} onclick={() => (dir = 'reverse')}
				>Reverse: KL(student ‖ teacher)</button
			>
		</div>
		<div class="btn-group" role="group" aria-label="Where the student starts">
			<button class="btn" aria-pressed={mu0 === -1} onclick={() => (mu0 = -1)}>Start left</button>
			<button class="btn" aria-pressed={mu0 === 1} onclick={() => (mu0 = 1)}>Start right</button>
		</div>
	</div>
	<StepControls bind:step max={STEPS} name="KL fitting step" interval={25} label="Step" />
	<svg
		viewBox={`0 0 ${W} ${H}`}
		class="plot"
		role="img"
		aria-label="A teacher with two peaks and a student with one"
	>
		<path d={teacherArea} class="teacher" />
		<path d={studentLine} class="student" />
		<line x1={m.l} x2={W - m.r} y1={y(0)} y2={y(0)} class="grid" />
		<text x={W / 2} y={H - 6} class="axis" text-anchor="middle">possible outputs</text>
	</svg>
	<ul class="key-list">
		<li><span class="sw" style:--kc="var(--c-ref)"></span>teacher: two kinds of good output</li>
		<li><span class="sw" style:--kc="var(--c-instruct)"></span>student: can only form one peak</li>
	</ul>
	<figcaption>
		{#if dir === 'forward'}
			Forward KL punishes the student for giving little probability to anything the teacher does. It
			stretches over both peaks, and so also over the gap between them, which the teacher avoids.
		{:else}
			Reverse KL punishes the student for producing what the teacher would not. It settles on one
			peak and ignores the other. Which one depends on where it starts.
		{/if}
		Real gradient descent on a synthetic one-dimensional example.
	</figcaption>
</figure>

<style>
	.teacher {
		fill: var(--c-ref);
		fill-opacity: 0.25;
		stroke: var(--c-ref);
	}
	.student {
		fill: none;
		stroke: var(--c-instruct);
		stroke-width: 2.4;
	}
</style>
