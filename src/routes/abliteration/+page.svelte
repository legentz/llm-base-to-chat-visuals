<script lang="ts">
	import ChapterShell from '#lib/components/ChapterShell.svelte';
	import Cite from '#lib/components/Cite.svelte';
	import Tex from '#lib/components/Tex.svelte';
	import AblationLab from './AblationLab.svelte';
</script>

<ChapterShell slug="abliteration">
	{#snippet hero()}
		<AblationLab />
	{/snippet}

	<p>
		Chat models are trained to refuse some requests. On model hubs you will find versions labelled
		“abliterated” or “uncensored”, in which much of that behaviour has been removed without
		training. This chapter explains the geometry behind them, what is disputed and what it costs. It
		is not a how-to: there are no steps, settings or tools here.
	</p>

	<h2>The finding</h2>
	<p>
		In 2024 Arditi et al. studied 13 open chat models with up to 72 billion parameters. In each of
		them they found a single direction in the internal activations that largely controlled refusal.
		Erasing it made the models stop refusing most harmful requests in their test. Adding it made
		them refuse harmless ones <Cite id="refusal-direction" />.
	</p>
	<p>
		The direction comes from a comparison. Take the average activation over a set of harmful prompts
		and over a set of harmless ones, subtract, and scale to length one:
	</p>
	<Tex
		display
		expr={String.raw`\hat{r} = \frac{\mu_\text{harmful} - \mu_\text{harmless}}{\lVert \mu_\text{harmful} - \mu_\text{harmless} \rVert}`}
	/>
	<p>
		Ablating the direction means removing from every activation <Tex expr="x" /> its component along
		<Tex expr={String.raw`\hat{r}`} />, and leaving the rest alone:
	</p>
	<Tex display expr={String.raw`x' = x - \hat{r}\,(\hat{r}^\top x)`} />
	<p>
		That is a projection, the same operation as casting a shadow on a plane. Because it is linear,
		it can also be applied once to the weights that write into the activations, with an equivalent
		result <Cite id="refusal-direction" />. This is why such a model can be shared as an ordinary
		checkpoint, and why no gradient training is involved.
	</p>

	<h2>Is refusal really one direction?</h2>
	<p>“Refusal is a single direction” became a slogan. Later work paints a more complex picture:</p>
	<ul>
		<li>
			A 2025 study of Gemma 2, Qwen 2.5 and Llama 3 models found several independent directions, and
			whole cones of up to five dimensions, that control refusal <Cite id="concept-cones" />.
		</li>
		<li>
			Another found that models of 7 to 8 billion parameters represent <em>harmfulness</em>
			separately from <em>refusal</em>. Pushing along the refusal direction made them refuse without
			changing their internal judgement that a request was harmless <Cite id="harm-vs-refusal" />.
		</li>
		<li>
			A third reports different directions for different kinds of refusal, although steering along
			any of them has nearly the same effect, like one shared knob <Cite
				id="more-than-direction"
			/>.
		</li>
	</ul>
	<p>
		So “one knob” and “more than one direction” can both be right. The original authors were
		cautious too: they wrote that the meaning of the direction is unclear, that it could stand for
		“harm” or “danger”, and that the finding may not hold for other or larger models
		<Cite id="refusal-direction" />. Switch the demo to two directions to see why it matters.
	</p>

	<h2>What it costs</h2>
	<p>
		The projection removes everything that lies along <Tex expr={String.raw`\hat{r}`} />, whatever
		it was used for. How much is lost has to be measured, and it varies:
	</p>
	<ul>
		<li>
			In the original study most of the 13 models stayed close to their previous scores on general
			knowledge and math benchmarks. There were exceptions: a 7B Qwen model lost 6.3 points on
			GSM8K. On TruthfulQA, which tests common misconceptions, all 13 got worse, by 1.0 to 5.9
			points <Cite id="refusal-direction" />.
		</li>
		<li>
			A 2025 preprint compared four tools. Changes on GSM8K ranged from a gain of 1.5 points to a
			loss of 18.8, depending on the tool and the model. The author notes that the main results come
			from single runs <Cite id="abliteration-comparison" />.
		</li>
	</ul>
	<p>
		“Uncensored with no loss of quality” is therefore a claim to check, not a property of the
		method.
	</p>

	<h2>What a refusal count tells you</h2>
	<p>
		Model cards often report how many of 100 test prompts are still refused. Read that number with
		care. It is usually obtained by looking for typical phrases such as “I can't help”, which does
		not check whether the answer is coherent, correct or actually harmful
		<Cite id="refusal-direction" />. And refusals are reduced, not necessarily gone: in the
		comparison above, a modified Qwen3-8B still refused 25 of 100
		<Cite id="abliteration-comparison" />.
	</p>

	<h2>What it says about safety training</h2>
	<p>
		The uncomfortable lesson is about robustness. In the models tested, behaviour that took a whole
		training stage to install could be switched off with one linear edit by anyone who has the
		weights. The authors conclude that current safety fine-tuning is not enough to prevent misuse of
		open models. They add that, in their view, this does not change the risk much, because it was
		already known that fine-tuning can remove safeguards <Cite id="refusal-direction" />.
	</p>
	<p>
		Defences are being studied. One trains models to explain their refusals at length, which seems
		to spread the signal. Three small models trained this way still refused more than 90% of harmful
		requests after the single-direction attack, where the original versions fell to between 13% and
		21%. Whether this holds for larger models is unknown, by the authors' own account
		<Cite id="extended-refusal" />. Another plants a decoy signal, and its authors report that
		attackers who adapt still succeed often <Cite id="decoy-direction" />.
	</p>

	<h2>Where this leaves us</h2>
	<p>
		Abliteration is the first method in this guide that changes a model by editing weights directly.
		It treats a behaviour as a direction in space. The next chapter applies the same intuition to
		whole models: if fine-tuning is a movement in weight space, can we add two movements together?
	</p>
</ChapterShell>
