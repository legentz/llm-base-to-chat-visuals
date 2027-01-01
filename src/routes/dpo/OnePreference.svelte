<script lang="ts">
	import { answers, pairs, prompt } from '#lib/data/dpo.js';

	/** Bridge between chapters 4 and 5: the same preference, used in two ways. */
	const pair = pairs.find((p) => p.id === 'distinct')!;
	const [good, bad] = [answers[pair.chosen], answers[pair.rejected]];
</script>

<figure class="card figure-card">
	<p class="q">Someone asks: <strong>{prompt}</strong></p>
	<p class="pair">
		A person prefers <span class="good">“{good.text}”</span> to
		<span class="bad">“{bad.text}”</span>
	</p>
	<div class="ways">
		<div>
			<p class="eyebrow">Chapter 4 · RLHF</p>
			<ol>
				<li>The preference trains a <strong>judge</strong>, the reward model.</li>
				<li>The model that answers writes <strong>new</strong> answers.</li>
				<li>
					The judge scores them. The scores, minus a penalty for drifting from a frozen copy of the
					starting model, update the model that answers.
				</li>
			</ol>
			<dl>
				<dt>The preference updates</dt>
				<dd>the judge</dd>
				<dt>The answering model learns from</dt>
				<dd>the judge's scores on its own answers</dd>
			</dl>
		</div>
		<div>
			<p class="eyebrow">Chapter 5 · DPO</p>
			<ol>
				<li>The preference updates the <strong>model that answers</strong>, directly.</li>
				<li>
					The first answer should gain on the second, compared with a frozen copy of the starting
					model.
				</li>
				<li>There is no judge, and no new answers are written.</li>
			</ol>
			<dl>
				<dt>The preference updates</dt>
				<dd>the model that answers</dd>
				<dt>The answering model learns from</dt>
				<dd>the pair itself</dd>
			</dl>
		</div>
	</div>
	<figcaption>
		The “model that answers” is called the <strong>policy</strong> in both chapters. The two answers are
		the hand-written ones of the demo.
	</figcaption>
</figure>

<style>
	p,
	ol,
	dl {
		margin: 0;
	}
	.good {
		color: var(--c-chosen);
	}
	.bad {
		color: var(--c-rejected);
	}
	.ways {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
		gap: 14px;
	}
	.ways > div {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 12px 14px;
		background: var(--surface-2);
		border-radius: 8px;
	}
	ol {
		flex: 1;
		padding-left: 1.2em;
		font-size: 15px;
	}
	dt {
		font-size: 13px;
		color: var(--ink-3);
	}
	dd {
		margin: 0 0 6px;
		font-weight: 600;
		font-size: 15px;
	}
</style>
