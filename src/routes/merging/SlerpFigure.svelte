<script lang="ts">
	import Slider from '#lib/components/Slider.svelte';
	import { slerp } from '#lib/math/merging.js';

	let angle = $state(90);
	const rad = (d: number) => (d * Math.PI) / 180;
	// Two unit vectors, symmetric around the vertical.
	const a = $derived([Math.cos(rad(90 + angle / 2)), Math.sin(rad(90 + angle / 2))]);
	const b = $derived([Math.cos(rad(90 - angle / 2)), Math.sin(rad(90 - angle / 2))]);
	const lin = $derived(a.map((x, i) => (x + b[i]) / 2));
	const arc = $derived(slerp(a, b, 0.5));
	const arcPts = $derived(
		Array.from({ length: 41 }, (_, i) => slerp(a, b, i / 40))
			.map((p) => `${px(p[0])},${py(p[1])}`)
			.join(' ')
	);
	const len = (v: number[]) => Math.hypot(...v).toFixed(3);

	const W = 420;
	const H = 210;
	const R = 170;
	const px = (x: number) => W / 2 + R * x;
	const py = (y: number) => H - 14 - R * y;
</script>

<figure class="card figure-card">
	<div class="lab-controls">
		<Slider
			label="Angle between the two vectors"
			bind:value={angle}
			min={2}
			max={150}
			step={2}
			format={(v) => `${v}°`}
		/>
	</div>
	<svg
		viewBox={`0 0 ${W} ${H}`}
		class="plot"
		role="img"
		aria-label="Halfway point between two vectors along a straight line and along an arc"
	>
		<line x1={px(0)} y1={py(0)} x2={px(a[0])} y2={py(a[1])} class="vec" />
		<line x1={px(0)} y1={py(0)} x2={px(b[0])} y2={py(b[1])} class="vec" />
		<line x1={px(a[0])} y1={py(a[1])} x2={px(b[0])} y2={py(b[1])} class="lin" />
		<polyline points={arcPts} class="arc" />
		<circle cx={px(lin[0])} cy={py(lin[1])} r="6" class="linp" />
		<circle cx={px(arc[0])} cy={py(arc[1])} r="6" class="arcp" />
	</svg>
	<ul class="key-list">
		<li>
			<span class="sw" style:--kc="var(--c-lora)"></span>average: halfway on the line, length {len(
				lin
			)}
		</li>
		<li>
			<span class="sw" style:--kc="var(--c-ref)"></span>SLERP: halfway on the arc, length {len(arc)}
		</li>
	</ul>
	<figcaption>
		Two vectors of length 1. At a right angle the average is 29% shorter than either of them. At a
		few degrees the line and the arc are almost the same.
	</figcaption>
</figure>

<style>
	svg {
		max-width: 420px;
		margin: 0 auto;
	}
	.vec {
		stroke: var(--ink-3);
		stroke-width: 2;
	}
	.lin {
		stroke: var(--c-lora);
		stroke-width: 2;
	}
	.arc {
		fill: none;
		stroke: var(--c-ref);
		stroke-width: 2;
	}
	.linp {
		fill: var(--c-lora);
	}
	.arcp {
		fill: var(--c-ref);
	}
</style>
