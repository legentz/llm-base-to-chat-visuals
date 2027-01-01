<script lang="ts">
	import ChapterShell from '#lib/components/ChapterShell.svelte';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import LabFold from '#lib/components/LabFold.svelte';
	import Tex from '#lib/components/Tex.svelte';
	import AblationLab from './AblationLab.svelte';
	import AblationTour from './AblationTour.svelte';

	let lab: LabFold;
</script>

<ChapterShell slug="abliteration">
	{#snippet hero()}
		<AblationTour onlab={() => lab.open()} />
		<LabFold
			bind:this={lab}
			hint="Erase as much of the arrow as you like, with one signal or two, and a skill that shares it or not."
		>
			<AblationLab />
		</LabFold>
	{/snippet}

	<p>
		Chat models are trained to refuse some requests. On model hubs you will find versions labelled
		“uncensored” or “abliterated”. The first may simply have been fine-tuned. In the second, much of
		that behaviour has been removed by editing the weights, without training. This chapter explains
		the geometry behind them, what is disputed and what it costs. It is not a how-to: there are no
		steps, settings or tools here.
	</p>

	<h2 id="the-finding">The finding</h2>
	<p>
		In 2024 Arditi et al. studied 13 open chat models with up to 72 billion parameters. In each of
		them they found a single direction in the internal activations that largely controlled refusal.
		Erasing it made the models stop refusing most harmful requests in their test. Adding it made
		them refuse harmless ones. It was not universal: in a second test, edited Llama-2 models running
		with their default safety instructions still resisted most attacks <Cite
			id="refusal-direction"
		/>.
	</p>
	<p>
		The direction comes from a comparison. Take the average activation over a set of harmful prompts
		and over a set of harmless ones, subtract, and scale to length one. What is left is a pure
		direction: an arrow that points from “harmless” to “harmful”. The authors computed many such
		directions and kept the one that worked best in a test <Cite id="refusal-direction" />.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\hat{r} = \frac{\mu_\text{harmful} - \mu_\text{harmless}}{\lVert \mu_\text{harmful} - \mu_\text{harmless} \rVert}`}
		/>
		<p>
			μ is the average activation of each set, and the bars mean “length of”. The result, r̂, is the
			direction.
		</p>
	</Fold>
	<p>
		Ablating the direction means removing from every activation its component along that arrow, and
		leaving the rest alone.
	</p>
	<Fold
		><Tex display expr={String.raw`x' = x - \hat{r}\,(\hat{r}^\top x)`} />
		<p>
			x is an activation before and x' after. The part in brackets measures how far x reaches along
			the direction r̂; that much of r̂ is then taken away.
		</p></Fold
	>
	<p>
		That is a projection, the same operation as casting a shadow on a plane. Because it is linear,
		it can also be applied once to the weights that write into the activations, with an equivalent
		result <Cite id="refusal-direction" />. This is why such a model can be shared as an ordinary
		checkpoint, and why no gradient training is involved.
	</p>

	<h2 id="is-refusal-really-one-direction">Is refusal really one direction?</h2>
	<p>“Refusal is a single direction” became a slogan. Later work paints a more complex picture:</p>
	<ul>
		<li>
			A 2025 study of Gemma 2, Qwen 2.5 and Llama 3 models found several independent directions, and
			whole cones of up to five dimensions, that control refusal <Cite id="concept-cones" />.
		</li>
		<li>
			Another, on three chat models of 7 to 8 billion parameters, found <em>harmfulness</em>
			represented separately from <em>refusal</em>. Pushing along the refusal direction tended to
			make them refuse without reversing their internal judgement that a request was harmless <Cite
				id="harm-vs-refusal"
			/>.
		</li>
		<li>
			A third reports different directions for different kinds of refusal, although steering along
			any of them changes how often the model refuses in nearly the same way, like one shared knob.
			What differs is how it refuses <Cite id="more-than-direction" />.
		</li>
	</ul>
	<p>
		So “one knob” and “more than one direction” can both be right. The original authors were
		cautious too: they wrote that the meaning of the direction is unclear, that it could stand for
		“harm” or “danger”, and that the finding may not hold for other or larger models
		<Cite id="refusal-direction" />. Switch the lab to two directions to see why it matters.
	</p>

	<h2 id="what-it-costs">What it costs</h2>
	<p>
		The projection removes everything that lies along the arrow, whatever it was used for. How much
		is lost has to be measured, and it varies:
	</p>
	<ul>
		<li>
			In the original study most of the 13 models stayed close to their previous scores on general
			knowledge and math benchmarks. There were exceptions: a 7B Qwen model lost 6.3 points on
			GSM8K. On TruthfulQA, which tests common misconceptions, all 13 got worse, by 1.0 to 5.9
			points <Cite id="refusal-direction" at="Table 8" />.
		</li>
		<li>
			A 2025 preprint tested several tools. Where it could compare with the original model (three
			models of 7 to 9 billion parameters), changes on GSM8K ranged from a gain of 1.5 points to a
			loss of 18.8. The author notes that the main results come from single runs <Cite
				id="abliteration-comparison"
			/>.
		</li>
	</ul>
	<p>
		“Uncensored with no loss of quality” is therefore a claim to check, not a property of the
		method.
	</p>

	<h2 id="what-a-refusal-count-tells-you">What a refusal count tells you</h2>
	<p>
		You may see such a model described by how many test prompts it still refuses. Read that number
		with care. A common shortcut is to look for typical phrases such as “I can't help”, which does
		not check whether the answer is coherent or actually harmful <Cite id="refusal-direction" />. It
		can also err the other way. In the preprint above, this kind of count gave 25 refusals out of
		100 for a modified Qwen3-8B, but the author warns that it can mistake answers with a disclaimer
		for refusals <Cite id="abliteration-comparison" at="Tables 2 and 8" />. An invented, harmless
		example: “I can't open links, but here is a summary of the text you pasted: …”. A phrase counter
		may see a refusal; a reader sees an answer.
	</p>

	<h2 id="what-it-says-about-safety-training">What it says about safety training</h2>
	<p>
		The uncomfortable lesson is about robustness. In the models tested, behaviour that safety
		training was meant to secure could largely be switched off with one linear edit, by anyone who
		has the weights. The authors conclude that current safety fine-tuning is not enough to prevent
		misuse of open models. They add that, in their view, this does not change the risk much, because
		it was already known that fine-tuning can remove safeguards <Cite id="refusal-direction" />.
	</p>
	<p>
		Defences are being studied. One trains models to explain their refusals at length, which seems
		to spread the signal. Three small models trained this way still refused more than 90% of harmful
		requests after the single-direction attack, where the original versions fell to between 13% and
		21%. Whether this holds for larger models is unknown, by the authors' own account
		<Cite id="extended-refusal" />. Another plants a decoy signal, and its authors report that
		attackers who adapt still succeed often <Cite id="decoy-direction" />.
	</p>

	<h2 id="where-this-leaves-us">Where this leaves us</h2>
	<p>
		Abliteration is the first method in this guide that changes a model by editing weights directly.
		It treats a behaviour as a direction in space. The next chapter applies the same intuition to
		whole models: if fine-tuning is a movement in weight space, can we add two movements together?
	</p>
</ChapterShell>
