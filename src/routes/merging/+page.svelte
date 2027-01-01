<script lang="ts">
	import ChapterShell from '#lib/components/ChapterShell.svelte';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import LabFold from '#lib/components/LabFold.svelte';
	import Tex from '#lib/components/Tex.svelte';
	import MergeLab from './MergeLab.svelte';
	import MergeTour from './MergeTour.svelte';
	import SlerpFigure from './SlerpFigure.svelte';

	let lab: LabFold;
</script>

<ChapterShell slug="merging">
	{#snippet hero()}
		<MergeTour onlab={() => lab.open()} />
		<LabFold
			bind:this={lab}
			hint="Four merging methods, up to 12 disputed weights, and what each skill loses."
		>
			<MergeLab />
		</LabFold>
	{/snippet}

	<h2 id="fine-tuning-as-a-movement">Fine-tuning as a movement</h2>
	<p>
		A fine-tuned model is the base model plus a change. Write all the weights as one long vector,
		and that change is a vector too, called the <strong>task vector</strong>
		<Cite id="task-arithmetic" />. To merge, add the task vectors of several models back to the
		base, scaled by how strongly you want them.
	</p>
	<Fold
		><Tex
			display
			expr={String.raw`\tau = \theta_\text{fine-tuned} - \theta_\text{base} \qquad\qquad \theta_\text{merged} = \theta_\text{base} + \lambda \sum_i \tau_i`}
		/>
		<p>
			θ stands for all the weights of a model and τ for the task vector. The sum runs over the
			models to merge. λ is the strength: with two models, ½ gives the average and 1 the sum.
		</p></Fold
	>
	<p>
		The methods here are arithmetic on these vectors, with no training. They need models with the
		same architecture and the same starting point: simple combinations do not work well when the
		initial weights differ <Cite id="mergekit" />.
	</p>
	<p>
		Why would the middle of two good models be good? One explanation is that fine-tuning moves the
		weights only a little, so models with a common ancestor stay in the same valley of the loss.
		Image models fine-tuned from the same pretrained weights have indeed been joined by a straight
		line without a bump in the error, while models trained from random weights were not
		<Cite id="transfer-basin" />. That evidence comes from computer vision, so take it as an
		intuition for language models, not as a proof.
	</p>

	<h2 id="averaging-model-soups">Averaging: model soups</h2>
	<p>
		The simplest merge is the average. “Model soups” average several fine-tuned versions of one
		model, trained with different settings. On image classifiers this often improved accuracy and
		robustness, at no extra cost when the model is used. The careful variant adds models one at a
		time, and keeps each only if accuracy on held-out data does not drop <Cite id="model-soups" />.
	</p>
	<p>
		It does not always pay off. Tülu 3 tried soups of SFT runs, found that the best one did not
		always beat the best single run, and released single runs <Cite id="tulu3" />.
	</p>

	<h2 id="adding-and-subtracting-skills">Adding and subtracting skills</h2>
	<p>
		With task vectors you can also add, or subtract. In experiments with image classifiers, adding
		the vectors of eight tasks gave one model that kept about 91% of the specialists' accuracy on
		average. With T5, pairs of tasks could be added with little loss. Subtracting a vector made the
		model worse at that task, with little change elsewhere. For example, GPT-2 Large fine-tuned on
		toxic text gave a vector whose subtraction cut toxic outputs from 4.8% to 0.8% <Cite
			id="task-arithmetic"
			at="Table 2"
		/>.
	</p>
	<p>
		The same idea is used with chat models. CantoneseLLM continued pretraining Qwen3-8B-Base on
		Cantonese and Hong Kong text, then added the difference between Qwen3-8B and its base, a “chat
		vector”. The authors call the result an intermediate checkpoint and a baseline, not a finished
		model
		<Cite id="cantonese-chat-vector" />.
	</p>

	<h2 id="when-changes-collide-ties">When changes collide: TIES</h2>
	<p>
		Two models may want to move the same weight in opposite directions. Averaging then cancels them,
		partly or completely. TIES works in three steps <Cite id="ties" />:
	</p>
	<ol>
		<li><strong>Trim.</strong> Keep only the largest changes of each model and reset the rest.</li>
		<li>
			<strong>Elect.</strong> For every weight, choose the sign with the larger total size.
		</li>
		<li>
			<strong>Merge.</strong> Average only the changes that agree with that sign, ignoring zeros.
		</li>
	</ol>
	<p>
		In its 2023 experiments, mostly on T5 and image models, it usually did better than plain
		averaging and adding, though not in every setting <Cite id="ties" at="Table 1" />. Set the lab
		to 6 or 12 disputed weights and compare it with the others: each weight gets at most one
		direction, and someone still loses.
	</p>

	<h2 id="dropping-changes-at-random-dare">Dropping changes at random: DARE</h2>
	<p>
		DARE takes one task vector, sets a random share of its entries to zero, and divides the rest by
		the share that was kept, which keeps the expected value the same. In the paper's tests many SFT
		models survived the loss of 90% of their changes with little damage, and a 70B math model the
		loss of 99%. There were exceptions: a 70B instruction model got much worse at 90%. The authors
		suggest that such sparse vectors also interfere less when merged <Cite id="dare" />.
	</p>
	<p>
		The limit is stated in the same paper. It works when the changes are small, as they usually are
		after SFT. After continued pretraining the changes are much larger, and DARE may fail <Cite
			id="dare"
		/>. DARE is not in the lab: it drops weights at random, and with only 48 the result would mostly
		be luck.
	</p>

	<h2 id="along-the-arc-slerp">Along the arc: SLERP</h2>
	<p>
		SLERP, spherical interpolation, walks from one vector to the other along an arc instead of a
		straight line. Between vectors of equal length, the length stays the same on the way.
	</p>
	<SlerpFigure />
	<p>
		How much that matters depends on what you interpolate. In a study of Gemma models fine-tuned
		separately with reinforcement learning, the changes were nearly at right angles, while the full
		weights pointed in almost the same direction <Cite id="warp" />. The popular tool mergekit
		applies its
		<code>slerp</code> method to the full weights, and switches to plain linear interpolation when
		they are nearly parallel <Cite id="mergekit-slerp" />. A separate method, <code>nuslerp</code>,
		can work on the changes
		<Cite id="mergekit-repo" />. So “merged with SLERP” may be close to an ordinary average.
	</p>

	<h2 id="stacking-layers">Stacking layers</h2>
	<p>
		Some community models were not averaged but assembled: layers copied from one or more models and
		stacked into a deeper one, known as “frankenmerging” <Cite id="mergekit" />. No weights are
		mixed, so none of the methods above apply.
	</p>

	<h2 id="merging-in-official-releases">Merging in official releases</h2>
	<p>Merging is not only a community practice.</p>
	<ul>
		<li>
			SmolLM3 averaged its preference-tuned checkpoints, then mixed 90% of the result with 10% of an
			earlier mid-training checkpoint. This recovered long-context ability that had dropped. The
			team traced the drop back to the reasoning stage of mid-training, and noted that the
			preference data was short as well <Cite id="smollm3" />.
		</li>
		<li>
			Olmo 3's 32B base model merges two mid-training runs that differ in random seed. For the 7B
			model the team saw no similar gain and used a single run <Cite id="olmo3" />.
		</li>
	</ul>

	<h2 id="is-a-merge-better-measure-it">Is a merge better? Measure it</h2>
	<p>
		Merging needs no training, but it does need evaluation: the strength given to each change is
		usually chosen on held-out data <Cite id="task-arithmetic" />. Scores also deserve some
		suspicion. In January 2024 a merged model ranked first among 7B models on the Open LLM
		Leaderboard <Cite id="dare" />. Hugging Face's own notes say that merged models can show
		superior test results that do not always carry over to real use <Cite
			id="hf-leaderboard-faq"
		/>.
	</p>
	<p>
		You now have the main operations behind the models on a hub: pretraining, SFT, adapters,
		preference and reinforcement learning, distillation, abliteration and merging. The last chapter
		shows how such operations appear, and how they are labelled, in one real family.
	</p>
</ChapterShell>
