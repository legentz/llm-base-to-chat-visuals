<script lang="ts">
	import ChapterShell from '#lib/components/ChapterShell.svelte';
	import Cite from '#lib/components/Cite.svelte';
	import Tex from '#lib/components/Tex.svelte';
	import FeedbackCompare from './FeedbackCompare.svelte';
	import KlDirection from './KlDirection.svelte';
	import TokenLab from './TokenLab.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import LabFold from '#lib/components/LabFold.svelte';
	import DistillTour from './DistillTour.svelte';

	let lab: LabFold;
</script>

<ChapterShell slug="distillation">
	{#snippet hero()}
		<DistillTour onlab={() => lab.open()} />
		<LabFold
			bind:this={lab}
			hint="Train the student on one word, 64 words or all the probabilities, and compare."
		>
			<TokenLab />
		</LabFold>
	{/snippet}

	<h2 id="learning-from-probabilities">Learning from probabilities</h2>
	<p>
		In distillation a <strong>student</strong> model learns from the output of a
		<strong>teacher</strong>, usually a larger or stronger one. The classic version comes from image
		and speech classifiers. The teacher does not only say which class is right. It gives a
		probability to every class, and the relative probabilities of the wrong ones say a lot about how
		it generalises <Cite id="hinton-kd" />. For a language model the classes are the next tokens.
	</p>
	<p>
		A confident teacher puts nearly all the probability on one token, and the rest is hard to see.
		Hinton et al. therefore soften both models with a temperature during training, which brings the
		small probabilities into view, and return to normal afterwards. When the true labels are
		available too, the student learns from both: a weighted sum of “match the label” and “match the
		teacher”.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\mathcal{L} = (1 - \alpha)\, \mathrm{CE}\big(y,\, p_\text{student}\big) + \alpha\, T^2\, \mathrm{KL}\big(p^{(T)}_\text{teacher} \,\|\, p^{(T)}_\text{student}\big)`}
		/>
		<p>
			In a notation that is common today: y is the true label, CE the cross-entropy, KL the distance
			between the two models' probabilities, T the temperature and α the weight of the teacher. The
			factor T² is there because the gradients of the soft term shrink as 1/T².
		</p>
	</Fold>
	<p>
		In the paper's experiments a much lower weight on the true labels usually worked best <Cite
			id="hinton-kd"
		/>.
	</p>

	<h2 id="often-you-only-have-the-text">Often you only have the text</h2>
	<p>
		Matching probabilities requires access to them, and usually a tokenizer shared by the two
		models, although there are methods that work around that <Cite id="uld" />. The simpler route is
		to let the teacher write answers and train the student on them. That is plain SFT, as in chapter
		2, with a model as the author. A 2016 paper on machine translation called this sequence-level
		distillation. It used the translation the teacher found most likely, not random samples <Cite
			id="seqkd"
		/>.
	</p>
	<p>
		The two routes are closer than they look. If the teacher's answers are sampled at random from
		its own probabilities, the text is an unbiased estimate of its distribution, and on average both
		routes train towards the same objective <Cite id="tm-opd" />. This holds for plain samples.
		Keeping only the correct answers, cutting off unlikely tokens or sampling the text at another
		temperature changes the target. (The temperature of the previous section is different: it
		softens teacher and student alike.) The lab shows the difference in practice: one sample says
		little, 64 say a lot, and the probabilities say it all at once.
	</p>

	<h2 id="when-the-student-is-too-small">When the student is too small</h2>
	<p>
		A small student usually cannot copy the teacher exactly. Then it matters how we measure the
		distance, because KL divergence is not symmetric. Forward KL tends to cover everything the
		teacher might do. Reverse KL tends to concentrate on part of it <Cite id="gkd" />.
	</p>
	<KlDirection />
	<p>
		MiniLLM argues for reverse KL in text generation: a student that spreads itself over everything
		overestimates outputs the teacher finds very unlikely <Cite id="minillm" />. Another study
		compared several divergences and concluded that the best choice seems to depend on the task
		<Cite id="gkd" />.
	</p>

	<h2 id="whose-text-on-policy-distillation">Whose text? On-policy distillation</h2>
	<p>
		A student trained on the teacher's text only sees prefixes the teacher would write. In use, it
		continues its <em>own</em> text, mistakes included. On-policy distillation narrows this gap: the
		student writes, and the teacher gives feedback on every token. GKD mixes both sources, in a
		chosen proportion, part student-written and part from a fixed dataset <Cite id="gkd" />. In both
		parts, teacher and student are compared at every position of the text, and the differences are
		averaged. With two tokens: compare them before token 1, then again after token 1, and take the
		mean <Cite id="gkd" at="eq. 2" />.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\begin{aligned} \mathcal{L}_\text{GKD} ={}& (1 - \lambda)\; \mathbb{E}_{(x, y) \sim \text{data}}\big[ D(p_\text{teacher} \,\|\, p_\text{student})(y \mid x) \big] \\ &+ \lambda\; \mathbb{E}_{x,\; y \sim p_\text{student}}\big[ D(p_\text{teacher} \,\|\, p_\text{student})(y \mid x) \big] \end{aligned}`}
		/>
		<p>
			Here x is the prompt and y the text. D is the distance between teacher and student, such as
			forward or reverse KL, averaged over the positions of the text. λ is the share of text written
			by the student, and 𝔼 an average over texts.
		</p>
	</Fold>
	<p>
		In its experiments with T5 models, on summarisation, translation and arithmetic, learning from
		its own text clearly helped the student. On arithmetic, using only its own text worked best <Cite
			id="gkd"
		/>. A blog post by Thinking Machines places the idea between two familiar ones <Cite
			id="tm-opd"
		/>:
	</p>
	<table class="data-table">
		<thead><tr><th>Method</th><th>Who writes the text</th><th>Feedback</th></tr></thead>
		<tbody>
			<tr><td>SFT on teacher outputs</td><td>someone else</td><td>every token</td></tr>
			<tr><td>Reinforcement learning</td><td>the model itself</td><td>one score per answer</td></tr>
			<tr><td>On-policy distillation</td><td>the model itself</td><td>every token</td></tr>
		</tbody>
	</table>
	<FeedbackCompare />
	<p>
		In their math test, a Qwen3-8B base model already trained with SFT on 400,000 prompts went from
		60% to 70% on AIME 2024 in about 150 steps, with Qwen3-8B as the teacher. They estimate that SFT
		alone would have needed around 2 million prompts, but that is an extrapolation, not a run <Cite
			id="tm-opd"
		/>.
	</p>

	<h2 id="two-recipes-you-may-have-used">Two recipes you may have used</h2>
	<h3 id="qwen3s-smaller-models">Qwen3's smaller models</h3>
	<p>
		Qwen3-0.6B, 1.7B, 4B, 8B, 14B and 30B-A3B were not post-trained like the flagship. First they
		learned from text written by the larger models, with and without thinking. Then they wrote their
		own answers, and were trained to match the probabilities of Qwen3-32B or Qwen3-235B-A22B on
		them. The report compares the second phase with RL, both starting from the same 8B checkpoint,
		on math and code prompts only <Cite id="qwen3" at="Table 21" />:
	</p>
	<table class="data-table">
		<thead
			><tr
				><th>Qwen3-8B</th><th>AIME'24</th><th>MATH500</th><th>LiveCodeBench v5</th><th
					>GPU hours for this stage</th
				></tr
			></thead
		>
		<tbody>
			<tr><td>after phase 1 (teacher text)</td><td>55.0</td><td>92.4</td><td>42.0</td><td>–</td></tr
			>
			<tr
				><td>+ reinforcement learning</td><td>67.6</td><td>94.8</td><td>52.9</td><td>17,920</td></tr
			>
			<tr><td>+ on-policy distillation</td><td>74.4</td><td>97.0</td><td>60.3</td><td>1,800</td></tr
			>
		</tbody>
	</table>
	<p>
		A tenth of the compute and better scores, for one model size and by the developers' own
		measurement. It also needs something RL does not: a teacher that is already better.
	</p>
	<h3 id="the-deepseek-r1-distilled-models">The DeepSeek-R1 distilled models</h3>
	<p>
		DeepSeek used only text. Six open Qwen2.5 and Llama models were fine-tuned with SFT, and no RL,
		on about 800,000 curated samples: roughly 600,000 with reasoning and 200,000 without
		<Cite id="deepseek-r1" at="App. B.3.3" />. For a later release, DeepSeek-R1-0528-Qwen3-8B, the
		model card says that the chain-of-thought of a newer R1 was distilled into the Qwen3-8B base
		model. It does not give the recipe <Cite id="r1-0528-qwen3-8b" />. Keep this model in mind for
		the last chapter.
	</p>

	<h2 id="what-imitation-does-not-transfer">What imitation does not transfer</h2>
	<p>
		In 2023, researchers fine-tuned models of up to 13B parameters on ChatGPT's answers. Human
		raters found them competitive, but on tasks not well covered by the imitation data they closed
		little or none of the gap: they had copied the style more than the knowledge. The authors argue
		that closing it takes a stronger base model, or an amount of imitation data that may not be
		practical to collect <Cite id="false-promise" />.
	</p>
	<p>
		Something unwanted can come along, too. In one controlled study a student picked up traits of
		its teacher, such as a favourite animal, from generated data that never mentioned them. In their
		experiments this happened only when teacher and student had the same base model, or one that
		behaves almost identically <Cite id="subliminal" />.
	</p>
	<p>
		Finally, using another model's output may be restricted. As of January 2027, OpenAI's terms for
		individuals forbid using it to develop models that compete with OpenAI. The same rule is in the
		general version <Cite id="openai-terms" /> and in the one for the European Economic Area, Switzerland
		and the UK <Cite id="openai-terms-eu" />; the API and business services have terms of their own.
		DeepSeek, instead, explicitly allows distillation from R1 <Cite id="deepseek-r1-card" />. Terms
		change, so check the current ones for your case.
	</p>

	<h2 id="from-training-to-editing">From training to editing</h2>
	<p>
		Every method so far changed the weights by training on examples. The next two chapters change
		them directly, with a little linear algebra and no training run at all.
	</p>
</ChapterShell>
