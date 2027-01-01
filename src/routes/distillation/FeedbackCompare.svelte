<script lang="ts">
	import { checkers } from '#lib/data/rlvr.js';
	import { feedback, studentAnswer } from '#lib/data/distill.js';

	/** Bridge between chapters 6 and 7: one student answer, two kinds of feedback. */
	const score = checkers.strict(studentAnswer);
	const pct = (p: number) => `${Math.round(100 * p)}%`;
</script>

<figure class="card figure-card">
	<p>
		The student is asked <strong>“What is 17 × 24?”</strong> and writes one answer, with a slip:
	</p>
	<div>
		<p class="eyebrow">Chapter 6 · RLVR: one score, at the end</p>
		<div class="row">
			{#each feedback as f, i (i)}<span class="tok">{f.token}</span>{/each}
			<span class="score">checker: {score}</span>
		</div>
		<p class="lab-note">
			The same verdict is shared by every token. It does not say where the slip is.
		</p>
	</div>
	<div>
		<p class="eyebrow">This chapter · on-policy distillation: feedback at every position</p>
		<div class="row">
			{#each feedback as f, i (i)}
				<span class="tok fb" class:low={f.teacher < 0.1}
					>{f.token}<small>{pct(f.teacher)}</small></span
				>
			{/each}
		</div>
		<p class="lab-note">
			Under each token, how likely the teacher finds it after the text before it. The slip stands
			out: the teacher expected 68. What follows is likely again, because after “58” the sum really
			is 398. Training compares these numbers with the student's own probabilities.
		</p>
	</div>
	<figcaption>
		In both cases the student wrote the text. What changes is who gives the feedback, and how often.
		Illustrative: the teacher's probabilities are hand-written, and words stand in for tokens.
	</figcaption>
</figure>

<style>
	p {
		margin: 0 0 6px;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 5px;
		align-items: center;
		margin-bottom: 6px;
	}
	.tok {
		display: inline-grid;
		justify-items: center;
		padding: 4px 8px;
		background: var(--surface-2);
		border-radius: 6px;
		font-family: var(--mono);
		font-size: 14px;
	}
	.fb {
		border-bottom: 3px solid var(--c-chosen);
	}
	.fb.low {
		border-bottom-color: var(--c-rejected);
	}
	small {
		font-size: 11px;
		color: var(--ink-3);
	}
	.low small {
		color: var(--c-rejected);
		font-weight: 700;
	}
	.score {
		padding: 4px 10px;
		border: 1px solid var(--c-rejected);
		border-radius: 999px;
		color: var(--c-rejected);
		font-size: 13px;
		font-weight: 600;
	}
</style>
