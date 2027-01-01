<script lang="ts">
	import ChapterShell from '#lib/components/ChapterShell.svelte';
	import Cite from '#lib/components/Cite.svelte';
	import PairLoss from '#lib/components/PairLoss.svelte';
	import Tex from '#lib/components/Tex.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import LabFold from '#lib/components/LabFold.svelte';
	import DpoLab from './DpoLab.svelte';
	import DpoTour from './DpoTour.svelte';
	import LossShapes from './LossShapes.svelte';
	import OnePreference from './OnePreference.svelte';

	let lab: LabFold;
</script>

<ChapterShell slug="dpo">
	{#snippet hero()}
		<DpoTour onlab={() => lab.open()} />
		<LabFold
			bind:this={lab}
			hint="Choose the pair, the leash and the loss, and run the training yourself."
		>
			<DpoLab />
		</LabFold>
	{/snippet}

	<h2 id="one-preference-two-uses">One preference, two uses</h2>
	<p>
		Both this chapter and the previous one start from the same thing: a judgement that one of two
		answers is better. In this example a person gives it; in many recipes another model does. What
		changes is which model that judgement trains.
	</p>
	<OnePreference />

	<h2 id="turning-the-rlhf-optimum-around">Turning the RLHF optimum around</h2>
	<p>
		The previous chapter needed two stages: fit a reward model to human comparisons, then run
		reinforcement learning against it. Direct Preference Optimization (DPO) starts from the same
		objective, reward minus a penalty for drifting from a reference model, and trains the policy
		directly on the pairs <Cite id="dpo" />. The step that makes this possible is the best policy
		for that objective, which chapter 4 could write down exactly: the starting chances, each
		multiplied by a factor that grows with the reward. Now read it backwards. If we know how a
		policy changed the chances, we can work out the reward it must have been following.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\begin{aligned} \pi^*(y \mid x) &= \frac{1}{Z(x)}\, \pi_\text{ref}(y \mid x)\, e^{r(x, y)/\beta} \\[4pt] \Longleftrightarrow\quad r(x, y) &= \beta \log \frac{\pi^*(y \mid x)}{\pi_\text{ref}(y \mid x)} + \beta \log Z(x) \end{aligned}`}
		/>
		<p>
			Here x is the prompt and y an answer. π* is the best policy, π<sub>ref</sub> the reference, r the
			reward and β the strength of the leash. Z only makes the probabilities add up to 1.
		</p>
	</Fold>
	<p>
		So every policy is the best one for <em>some</em> reward, and we can read that reward off its
		probabilities. Only up to a constant, though: one term sums over all possible answers, and
		nobody can compute it. That turns out not to matter. The preference model of chapter 4 only uses
		the <em>difference</em> between the rewards of two answers to the same prompt, and there the unknown
		term cancels.
	</p>

	<h2 id="the-loss">The loss</h2>
	<p>
		Put that implicit reward into the reward-model loss of chapter 4. What you get is a loss on the
		policy itself: for each pair, compare how much the preferred answer gained since the start with
		how much the rejected one did, and ask for a wider gap <Cite id="dpo" />.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\mathcal{L}_\text{DPO}(\theta) = -\,\mathbb{E}\left[\log \sigma\!\left( \beta \log \frac{\pi_\theta(y_w \mid x)}{\pi_\text{ref}(y_w \mid x)} - \beta \log \frac{\pi_\theta(y_l \mid x)}{\pi_\text{ref}(y_l \mid x)} \right)\right]`}
		/>
		<p>
			Here x is the prompt, y<sub>w</sub> the preferred answer and y<sub>l</sub> the rejected one; 𝔼
			is the average over all pairs. π<sub>θ</sub>
			is the policy in training, π<sub>ref</sub> the frozen reference, β the strength of the leash. σ
			turns any number into a probability.
		</p>
	</Fold>
	<p>
		The comparison uses the log-probability of a whole answer, the sum over its tokens. There is
		nothing to sample and no separate reward model: a batch of pairs, one policy being trained, and
		the log-probabilities of a frozen reference, normally the SFT model. Those can even be computed
		once and cached, as Tülu 3 did for its 70B model, so the reference need not stay in memory <Cite
			id="tulu3"
			at="§5.4.2"
		/>. The curve is the one from the last chapter, with a new quantity on the horizontal axis: how
		much more the preferred answer gained than the rejected one. Each gain is a log-ratio, the
		logarithm of the chance now divided by the chance at the start. The difference is then
		multiplied by β, the strength of the leash.
	</p>
	<PairLoss
		deltaLabel="β · (log-ratio of chosen − log-ratio of rejected)"
		probLabel="implicit P(chosen ≻ rejected)"
		initial={0}
	/>
	<p>
		At the start the policy equals the reference, so the gap is zero. The gradient weights each pair
		by how wrongly the implicit reward currently orders it
		<Cite id="dpo" />, so pairs the policy already separates teach less and less.
	</p>
	<p>
		The leash is a number called β (beta), and it plays the same role as in RLHF: a <strong
			>larger</strong
		>
		value keeps the policy <strong>closer</strong> to the reference. In the lab, where step sizes
		are adjusted so that every β reaches the same loss, watch the distance from the start (the KL
		divergence): with a small β the policy has to move much further to get there. The paper used β =
		0.1 by default and 0.5 for summarisation, with a learning rate of 1e-6 <Cite id="dpo" />.
		Hugging Face TRL's <code>DPOTrainer</code> has the same defaults, 0.1 and 1e-6 <Cite
			id="trl-dpo"
		/>.
	</p>

	<h2 id="only-the-gap-is-trained">Only the gap is trained</h2>
	<p>
		Nothing in the loss asks the chosen answer to become more likely. It asks for a wider gap, and
		the gap can widen while both answers lose probability, as long as the rejected one loses more.
		Several studies report that this is often what happens <Cite id="razin-displacement" />
		<Cite id="smaug" />. Razin et al. call it <strong>likelihood displacement</strong>: the loss
		keeps falling, and so does the log-probability of the preferred answers. It can be harmless. It
		is not when the lost probability moves to something much worse.
	</p>
	<p>
		Their smallest example inspired the toy of this chapter. They trained models to prefer “No” over
		“Never” as a one-word answer, and the probability of “Yes” often rose sharply <Cite
			id="razin-displacement"
		/>. In the lab, choose <em>A over B: near-twins</em> and play. Both answers say no, so the update
		cannot use “no” to tell them apart. It pushes along the small difference that is left, and other answers
		lie further in that direction than the chosen one does.
	</p>
	<p>
		This can matter in practice. In one experiment the authors used DPO to make Llama-3-8B-Instruct
		refuse more unsafe prompts, with both candidates sampled from the model itself, and its refusal
		rate <em>fell</em> from 74.4% to 33.4%. They trace the effect to pairs whose two answers have
		similar internal representations. Training only on the 5% of pairs whose answers were least
		similar prevented the drop. Adding an SFT term helped too <Cite id="razin-displacement" />. The
		advice for anyone running DPO is simple: log the probability of the chosen answers too, not only
		the gap.
	</p>

	<h2 id="length-creeps-in-again">Length creeps in again</h2>
	<p>
		Chapter 4 showed a reward model learning that longer is better. Removing the reward model does
		not remove the problem. In a study with Pythia-2.8B, DPO without extra regularisation produced
		answers about twice as long as those in its training data, although that data only slightly
		favoured longer answers <Cite id="dpo-length" />. Tülu 3 divides each answer's gain (its
		log-ratio) by the length of the answer before comparing them. The authors expected this to
		reduce the length bias, and kept it because it scored best in their tests <Cite id="tulu3" />.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`-\log \sigma\!\left( \frac{\beta}{|y_w|} \log \frac{\pi_\theta(y_w \mid x)}{\pi_\text{ref}(y_w \mid x)} - \frac{\beta}{|y_l|} \log \frac{\pi_\theta(y_l \mid x)}{\pi_\text{ref}(y_l \mid x)} \right)`}
		/>
		<p>
			The same loss for one pair, with each side divided by |y|, the number of tokens in that
			answer.
		</p>
	</Fold>
	<p>
		Per-token averages are far smaller than sums, so the numbers are on another scale: Tülu 3 and
		Olmo 3 both use β = 5 with this form <Cite id="tulu3" />
		<Cite id="olmo3" />. That value says nothing about the 0.1 of plain DPO.
	</p>

	<h2 id="the-family">The family</h2>
	<p>Many variants change one ingredient at a time. Four that are often cited:</p>
	<table class="data-table">
		<thead><tr><th>Method</th><th>What changes</th><th>Data</th><th>Reference model</th></tr></thead
		>
		<tbody>
			<tr
				><td>IPO <Cite id="ipo" /></td><td
					>squared loss that pulls the margin to a finite target, 1/(2τ)</td
				><td>pairs</td><td>yes</td></tr
			>
			<tr
				><td>KTO <Cite id="kto" /></td><td
					>each answer is labelled desirable or undesirable on its own</td
				><td>single answers</td><td>yes</td></tr
			>
			<tr
				><td>ORPO <Cite id="orpo" /></td><td
					>adds a log-odds-ratio penalty to the SFT loss, in one stage</td
				><td>pairs</td><td>no</td></tr
			>
			<tr
				><td>SimPO <Cite id="simpo" /></td><td
					>the reward is β times the average token log-probability, with a required margin γ</td
				><td>pairs</td><td>no</td></tr
			>
		</tbody>
	</table>
	<LossShapes />
	<p>
		IPO answers a specific worry: the closer a preference is to always going one way, the less the
		KL term in DPO-style objectives holds the policy back. If one answer always wins, the optimum
		gives the other zero probability, whatever the regularisation strength <Cite id="ipo" />. Its
		paper supports this with theory and small bandit problems, not with language models. Switch the
		lab to IPO to see the gap stop at its target.
	</p>

	<h2 id="is-it-better-than-ppo">Is it better than PPO?</h2>
	<p>It depends on who ran the comparison, and how.</p>
	<ul>
		<li>
			The DPO paper reports results on par with or better than PPO on its own tasks, with models of
			up to 6B parameters <Cite id="dpo" />.
		</li>
		<li>
			Two later comparisons with carefully implemented PPO put PPO ahead: across all the experiments
			of one study, most visibly on code <Cite id="dpo-vs-ppo" />, and by up to 2.5% in math and
			1.2% in general domains in the other, where better data mattered more than the algorithm <Cite
				id="unpacking-dpo-ppo"
			/>.
		</li>
		<li>
			Tülu 3 found PPO comparable but slightly lower, without much tuning, and slower: about 28
			hours on two nodes against 4 hours on one <Cite id="tulu3" at="§5.4.1" />.
		</li>
	</ul>
	<p>
		The practical appeal of DPO is clear from the last point: it is a supervised-style training run
		on a fixed dataset. The price is also clear. Within one run the data are fixed, so the policy
		gets no feedback on what <em>it</em> would say now, unless you generate new pairs and train again.
	</p>

	<h2 id="how-open-recipes-use-it">How open recipes use it</h2>
	<table class="data-table">
		<thead><tr><th>Model</th><th>Objective</th><th>Pairs</th></tr></thead>
		<tbody>
			<tr
				><td>Tülu 3 8B <Cite id="tulu3" /></td><td
					>length-normalised DPO, β = 5, LR 5e-7, 1 epoch</td
				><td>about 271k, from its own SFT model and other models</td></tr
			>
			<tr
				><td>SmolLM3 <Cite id="smollm3" /></td><td>APO, a DPO variant <Cite id="apo" /></td><td
					>for reasoning: Qwen3-32B chosen, Qwen3-0.6B rejected; otherwise Tülu 3's preference set</td
				></tr
			>
			<tr
				><td>Olmo 3 7B Think <Cite id="olmo3" /></td><td
					>length-normalised DPO, β = 5, LR 8e-8, 1 epoch</td
				><td>150k; Qwen3-32B chosen, Qwen3-0.6B rejected</td></tr
			>
		</tbody>
	</table>
	<p>
		The last two rows contain no human comparisons for reasoning: a strong model's answer is simply
		preferred to a weak model's. Olmo 3 builds here on the <strong>delta learning hypothesis</strong
		>
		<Cite id="olmo3" />: the quality gap within a pair matters more than the quality of either
		answer. Mediocre answers could then still improve a better model, as long as the chosen one is
		not much worse than what that model already writes. In the supporting experiment an 8B model,
		trained on pairs from a 3B and a 1.5B model, matched Tülu 3 on an 11-benchmark suite <Cite
			id="delta-learning"
		/>.
	</p>

	<h2 id="where-dpo-stops">Where DPO stops</h2>
	<p>
		DPO keeps the preferences and drops the reward model and the sampling. For some tasks we can do
		the opposite. If a program can check the answer, as in math or code, there is no need to ask
		anyone which answer is better. Then it pays to bring sampling back and let the model learn from
		its own attempts. That is the next chapter.
	</p>
</ChapterShell>
