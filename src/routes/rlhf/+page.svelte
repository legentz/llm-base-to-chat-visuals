<script lang="ts">
	import { chapterHref } from '#lib/chapters.js';
	import ChapterShell from '#lib/components/ChapterShell.svelte';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import PairLoss from '#lib/components/PairLoss.svelte';
	import Tex from '#lib/components/Tex.svelte';
	import ClipDemo from './ClipDemo.svelte';
	import RewardStrip from './RewardStrip.svelte';
	import RlhfLab from './RlhfLab.svelte';
	import RlhfTour from './RlhfTour.svelte';

	let lab: HTMLDetailsElement;
	function openLab() {
		lab.open = true;
		lab.scrollIntoView({ block: 'start' });
		lab.querySelector('summary')?.focus({ preventScroll: true });
	}
</script>

<ChapterShell slug="rlhf">
	{#snippet hero()}
		<RlhfTour onlab={openLab} />
		<details class="lab-fold card" id="lab" bind:this={lab}>
			<summary>
				<strong>The lab</strong>
				<span
					>Change what the judge has seen, tighten the leash, and run the training yourself.</span
				>
			</summary>
			<RlhfLab />
		</details>
	{/snippet}

	<h2 id="why-learn-from-comparisons">Why learn from comparisons?</h2>
	<p>
		SFT imitates demonstrations, so it mostly inherits their quality, and it gets no signal about
		which of two acceptable answers people would rather read. Writing the ideal answer is hard.
		Saying which of two answers is better is usually easier. Reinforcement learning from human
		feedback (RLHF) builds on that asymmetry: collect comparisons, fit a model that predicts them,
		and use that model as the reward for reinforcement learning. The idea comes from deep RL, where
		a reward function was learned from human comparisons of short clips of behaviour
		<Cite id="christiano-prefs" />. It was then carried over to language models, first for stylistic
		continuation and summarisation <Cite id="ziegler-prefs" />
		<Cite id="stiennon-summarize" />, and then for general instruction following with InstructGPT,
		where labelers preferred the outputs of a 1.3B model trained this way to those of the 175B GPT-3
		<Cite id="instructgpt" />.
	</p>

	<h2 id="the-three-step-recipe">The three-step recipe</h2>
	<p>InstructGPT's pipeline is still the reference description <Cite id="instructgpt" />:</p>
	<ol>
		<li>
			<strong>SFT</strong> on labeler-written demonstrations (about 13k training prompts). The result
			is the starting policy, and later the frozen reference.
		</li>
		<li>
			<strong>Reward model.</strong> For each of about 33k prompts, labelers rank between 4 and 9 model
			outputs. A separate model is trained to predict those rankings.
		</li>
		<li>
			<strong>Reinforcement learning.</strong> The policy is optimised with PPO against the reward model
			on about 31k prompts. No human labels are needed here.
		</li>
	</ol>
	<p>
		Steps 2 and 3 can be repeated: new comparisons are collected on the current best policy, a new
		reward model is trained, then a new policy. In InstructGPT most comparisons came from the
		supervised policies and some from PPO policies <Cite id="instructgpt" />. The tour and the lab
		above play steps 2 and 3 on a toy where the “people” are a hidden utility function, so you can
		see what the reward model gets right and what it gets wrong.
	</p>

	<h2 id="step-2-a-reward-model-from-comparisons">Step 2: a reward model from comparisons</h2>
	<p>
		The reward model reads a prompt and a response and outputs one number. In InstructGPT it is a 6B
		language model whose final unembedding layer is replaced by a scalar output <Cite
			id="instructgpt"
		/>. It is trained so that the difference between two rewards predicts which response the labeler
		preferred: the further ahead one answer is, the surer the prediction, and a wrong prediction
		made with confidence costs the most.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\begin{aligned} P(y_w \succ y_l \mid x) &= \sigma\big(r_\phi(x, y_w) - r_\phi(x, y_l)\big) \\[4pt] \mathcal{L}_\text{RM}(\phi) &= -\,\mathbb{E}_{(x,\,y_w,\,y_l)}\Big[\log \sigma\big(r_\phi(x, y_w) - r_\phi(x, y_l)\big)\Big] \end{aligned}`}
		/>
		<p>
			Here x is the prompt, r the reward model's score, y<sub>w</sub> the preferred answer and y<sub
				>l</sub
			> the other one. σ turns any number into a probability between 0 and 1.
		</p>
	</Fold>
	<p>
		This is the Bradley–Terry model of paired comparisons, the same form used by the original
		preference-learning work <Cite id="christiano-prefs" /> and by today's tooling: TRL's
		<code>RewardTrainer</code> takes a dataset with <code>chosen</code> and <code>rejected</code>
		fields and minimises exactly this loss <Cite id="trl-reward" />. The whole loss is a function of
		one number, the reward gap:
	</p>
	<PairLoss />
	<p>Three practical consequences follow.</p>
	<ul>
		<li>
			<strong>Only differences are learned.</strong> Adding the same constant to every answer to a
			prompt leaves the loss unchanged, so the zero point is arbitrary. The size of the gaps is not:
			doubling every reward turns a gap of 1 into a gap of 2, and the predicted preference from 73%
			into 88%. InstructGPT shifts the trained reward model so that labeler demonstrations score 0
			on average before RL starts <Cite id="instructgpt" />. The toy does something similar: every
			score is shown relative to the average SFT answer.
		</li>
		<li>
			<strong>Rankings become pairs.</strong> A ranking contains one comparison for every pair in
			it: 4 ranked responses give 6, and 9 give 36. They are strongly correlated, so InstructGPT
			trains on all the pairs from one prompt as a single batch element instead of shuffling them
			into the dataset, which overfits <Cite id="instructgpt" />.
		</li>
		<li>
			<strong>Labels are noisy, and that limits accuracy.</strong> InstructGPT's training labelers
			agreed with each other 72.6 ± 1.5% of the time. Its reward models predicted the preferences of
			labelers in their own training group with 72.4 ± 0.4% accuracy, and of held-out labelers with
			69.6 ± 0.9% <Cite id="instructgpt" />. No model can predict noisy choices perfectly, so an
			accuracy far below 100% is not by itself a sign of a weak model. The dashed line in the lab
			shows this limit for the toy labelers: how often their own hidden utility predicts their noisy
			choices.
		</li>
	</ul>

	<h2 id="step-3-optimise-the-policy-on-a-leash">Step 3: optimise the policy, on a leash</h2>
	<p>
		The model in training, called the <strong>policy</strong>, now generates responses, the reward
		model scores them, and RL raises the probability of high-scoring responses. Left alone, that
		would drift far from sensible text, so the objective pays a price for moving away from the SFT
		model: reward, minus a penalty for drifting. The formula is InstructGPT's objective, in its
		PPO-ptx variant <Cite id="instructgpt" />.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\mathbb{E}_{x \sim D,\; y \sim \pi_\theta(\cdot \mid x)}\left[\, r_\phi(x, y) - \beta \log \frac{\pi_\theta(y \mid x)}{\pi_\text{ref}(y \mid x)} \right] \;+\; \gamma\, \mathbb{E}_{x \sim D_\text{pretrain}}\big[\log \pi_\theta(x)\big]`}
		/>
		<p>
			Here π<sub>θ</sub> is the policy in training, π<sub>ref</sub> the frozen SFT model, r the reward
			model's score, β the strength of the leash and γ the weight of the pretraining part. x is a prompt,
			or a pretraining text in the last term. Averaged over the policy's answers, the log-ratio is the
			KL divergence.
		</p>
	</Fold>
	<p>
		The penalty is the leash. Its strength is a number called β (beta), and the distance it measures
		is the KL divergence between the model and its starting point. InstructGPT also mixes in
		ordinary pretraining, to limit regressions on public NLP benchmarks. It used a leash of 0.02 and
		a pretraining weight of 27.8 <Cite id="instructgpt" />. These numbers only mean something
		relative to the scale of the reward model's scores, which is why the toy's leashes look so
		different.
	</p>

	<h3 id="what-the-leash-allows">What the leash allows</h3>
	<p>
		Without the pretraining term, the policy that scores best on this objective is known exactly:
		take the chances the starting model gave to each answer, multiply each one by a factor that
		grows with its reward, then rescale them so that they add up to 1. The DPO paper writes it out <Cite
			id="dpo"
		/>:
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\pi^*(y \mid x) = \frac{1}{Z(x)}\; \pi_\text{ref}(y \mid x)\, \exp\!\big(r_\phi(x, y) / \beta\big)`}
		/>
		<p>
			Here π<sub>ref</sub> is the starting model, r the reward, β the strength of the leash. Z only makes
			the probabilities add up to 1.
		</p>
	</Fold>
	<p>
		A tight leash (a large β) re-weights gently. As the leash loosens towards zero, all the
		probability goes to whichever response the reward model scores highest. In the toy the policy's
		exact updates stay inside this family at every step, so the leash decides only how far along one
		fixed path training goes. Change it in the lab and the two curves don't move; only the marker
		“converges here” does. This formula is also where the next chapter starts: DPO turns it around
		to read a reward out of a policy.
	</p>

	<h3 id="rewards-token-by-token">Rewards, token by token</h3>
	<p>
		For the RL algorithm, a response is an episode and each token is an action. Implementations give
		every token its share of the KL penalty and add the reward model's score once, on the final
		token, because the reward model only judges complete responses
		<Cite id="rlhf-details" />:
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`r_t = -\beta\,\big[\log \pi_\theta(a_t \mid s_t) - \log \pi_\text{ref}(a_t \mid s_t)\big] \;+\; \mathbb{1}[t = T]\; r_\phi(x, y)`}
		/>
		<p>
			Here a<sub>t</sub> is the token at position t and s<sub>t</sub> everything before it. The last term
			counts only at the final position, T.
		</p>
	</Fold>
	<p>In the strip, π is the model in training and π<sub>ref</sub> the frozen SFT model.</p>
	<RewardStrip />
	<p>
		Computing the rewards takes a forward pass through the policy, one through the frozen reference
		and one through the reward model for every sampled response. PPO then adds a fourth network, the
		value function described next.
	</p>

	<h3 id="ppos-clipped-step">PPO's clipped step</h3>
	<p>
		Policy-gradient methods raise the probability of actions with a positive
		<em>advantage</em> (they did better than expected) and lower the others. Sampled text is
		expensive, so PPO reuses each batch for several gradient steps, and keeps those steps honest by
		limiting how much credit a token can earn once its probability has moved too far from where the
		batch started <Cite id="ppo" />:
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`L^\text{CLIP}(\theta) = \hat{\mathbb{E}}_t\Big[\min\big(\rho_t\, \hat{A}_t,\;\; \operatorname{clip}(\rho_t,\, 1 - \epsilon,\, 1 + \epsilon)\, \hat{A}_t\big)\Big]`}
		/>
		<p>
			Here ρ is the token's probability under the new policy divided by the one it had when the
			batch was sampled, Â is its advantage, and ε the limit.
		</p>
	</Fold>
	<ClipDemo />
	<p>
		The PPO paper suggests a limit of 20% in either direction (ε = 0.2)
		<Cite id="ppo" />, and InstructGPT used the same value <Cite id="instructgpt" />. “Better than
		expected” needs an expectation: a second network, the <strong>value function</strong> or critic,
		predicts the return from each position, and advantages are computed from it with generalised
		advantage estimation <Cite id="gae" />. In InstructGPT the value function is another 6B model,
		initialised from the reward model <Cite id="instructgpt" />. So an InstructGPT-style setup keeps
		four networks in memory: the policy and the critic, both trained, plus the frozen reference and
		the frozen reward model. The toy above skips the sampling, the critic and the clipping by
		computing the expected update exactly, which is only possible because its policy chooses among
		eight answers.
	</p>

	<h2 id="when-the-reward-model-is-wrong">When the reward model is wrong</h2>
	<p>
		In the lab, train the reward model on SFT answers only and look at its scores. It agrees with
		the labelers about as often as the labelers' noise allows, and it has learned that longer
		answers are better. On its training data that is true: the SFT model writes short answers, and
		the labelers like more detail, up to about 200 tokens. Beyond that they like padding less and
		less, but the reward model has seen very few answers longer than 200 tokens, and none anywhere
		near 430, so it extrapolates the trend. Its favourite is H, the 430-token padded answer.
	</p>
	<p>
		Now press play in step 3 with a very loose leash (β = 0.1 or less). At first everything
		improves: probability moves from the wrong answers to the correct ones. Then the policy finds H.
		The reward model's score keeps rising, the labelers' utility peaks and falls well below where
		SFT started, and mean length climbs from 68 tokens to around 400. The policy has moved to a
		region where the reward model has no data and is wrong, and nothing in the training signal can
		tell. This is <strong>reward model overoptimisation</strong>, an instance of Goodhart's law
		<Cite id="rm-overoptimization" />. Raise β to around 0.5 to 0.75 and training settles near the
		peak instead.
	</p>
	<p>
		Gao et al. observed a similar rise and fall with real language models, and, as in the toy,
		without people: a large, fixed reward model, called “gold”, stood in for the labelers. They
		trained smaller proxy reward models on its labels and optimised policies against the proxies,
		never against gold itself. Measured against the distance from the starting policy, the proxy
		score keeps growing while the gold score rises, peaks and declines. They fit a simple curve to
		that rise and fall <Cite id="rm-overoptimization" />.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`R_\text{RL}(d) = d\,\big(\alpha_\text{RL} - \beta_\text{RL} \log d\big)`}
		/>
		<p>
			This is the version for RL. Here d is the square root of the KL divergence from the starting
			policy, and the two coefficients, α and β, are fitted to the data. This β is not the leash.
		</p>
	</Fold>
	<p>Their findings match what the toy lets you try:</p>
	<ul>
		<li>
			<strong>The KL penalty acts like early stopping.</strong> It makes the gold score converge
			earlier but does not change the frontier of gold score against KL distance (the authors note
			this could be sensitive to hyperparameters) <Cite id="rm-overoptimization" />. In the toy this
			holds by construction: it is a property of the closed-form optimum, not a measurement.
		</li>
		<li>
			<strong>More comparison data helps.</strong> Reward models trained on more data give better
			gold scores and less overoptimisation, and larger reward models give better gold scores
			overall
			<Cite id="rm-overoptimization" />.
		</li>
		<li>
			<strong>Where the data comes from matters.</strong> Switch the lab to “+ answers of any
			length”: with comparisons that cover long answers the length shortcut disappears, and so does
			the collapse. The toy's two-weight reward model still cannot express “200 tokens is best”, so
			the policy settles on short correct answers: better than SFT, short of ideal. In practice, one
			way to get such coverage is to iterate steps 2 and 3, collecting new comparisons on the
			outputs of the current policy. Llama 2-Chat was refined over five RLHF versions, with
			rejection-sampling fine-tuning alone in the early ones and PPO applied on top later, using two
			separate reward models for helpfulness and safety <Cite id="llama2" />.
		</li>
	</ul>
	<p>
		The shortcuts that real reward models learn are well documented. Length is the best known: one
		study found that improvements in reward were largely driven by longer responses, and that a
		reward based on length alone reproduced most of RLHF's improvement over the SFT model
		<Cite id="rlhf-length" />. Sycophancy is another: both people and preference models prefer
		convincingly written responses that agree with the user's mistaken view over correct ones a
		non-negligible fraction of the time, so optimising for their approval can trade away
		truthfulness
		<Cite id="sycophancy" />.
	</p>

	<h2 id="feedback-from-a-model-instead-of-people">Feedback from a model instead of people</h2>
	<p>
		The comparisons don't have to come from humans. Constitutional AI replaces them with a model
		applying written principles, in two phases. In the supervised phase the model critiques and
		revises its own responses against a principle, and is fine-tuned on the revisions. In the RL
		phase a model judges which of two samples better follows the principles, a preference model is
		trained on those AI-generated harmlessness labels mixed with human helpfulness labels, and it
		becomes the reward for RL. The authors call this RL from AI feedback, RLAIF <Cite
			id="constitutional-ai"
		/>. For harmlessness, the human input shrinks to the list of principles. The Bradley–Terry loss,
		the KL leash and overoptimisation work the same way, but now the labelling model's own biases
		end up in the reward too.
	</p>

	<h2 id="where-ppo-based-rlhf-stands-now">Where PPO-based RLHF stands now</h2>
	<p>
		The ideas of this chapter are everywhere in post-training, and learned reward models are still
		used to score open-ended answers: the general RL stage of Qwen3 combines rule-based checks, a
		language model asked to grade answers, and a reward model trained on human preference data <Cite
			id="qwen3"
		/>. What has been losing ground in open recipes is the optimiser, PPO with a critic:
	</p>
	<ul>
		<li>
			<strong>For preferences, DPO.</strong> Llama 2 used rejection sampling and PPO
			<Cite id="llama2" />. For Llama 3, Meta explored PPO but found that DPO needed less compute
			for large models and performed better, especially on instruction-following benchmarks
			<Cite id="llama3" />. Tülu 3 also does its preference stage with DPO <Cite id="tulu3" />.
		</li>
		<li>
			<strong>For checkable rewards, critic-free variants are spreading.</strong> Tülu 3 still used
			PPO, with a value model, for its final stage of RL with verifiable rewards
			<Cite id="tulu3" />. GRPO drops the critic and estimates the baseline from a group of sampled
			responses to the same prompt, which cuts the training resources PPO needs
			<Cite id="deepseekmath" />, and Olmo 3's RL stage builds on GRPO <Cite id="olmo3" />.
		</li>
		<li>
			<strong>Tooling.</strong> Hugging Face TRL removed its <code>PPOTrainer</code> in v1.13.0
			(September 2026), citing lack of maintenance and use <Cite id="trl-ppo-removed" />. It still
			ships a trainer for Bradley–Terry reward models <Cite id="trl-reward" />.
		</li>
	</ul>
	<table>
		<thead
			><tr><th>Method</th><th>Trained</th><th>Also in memory</th><th>Learning signal</th></tr
			></thead
		>
		<tbody>
			<tr>
				<td>RLHF with PPO <Cite id="instructgpt" /></td>
				<td>policy, value function</td>
				<td>frozen reference, frozen reward model</td>
				<td>learned reward model, on sampled responses</td>
			</tr>
			<tr>
				<td>DPO <Cite id="dpo" /></td>
				<td>policy</td>
				<td>frozen reference</td>
				<td>fixed preference pairs, no sampling</td>
			</tr>
			<tr>
				<td>GRPO <Cite id="deepseekmath" /></td>
				<td>policy</td>
				<td>frozen reference (for the KL term); no critic</td>
				<td>reward of each sample relative to its group</td>
			</tr>
		</tbody>
	</table>
	<p>
		In this chapter a human preference trains a judge, and the judge then teaches the model. Keep
		that in mind: the next chapter opens with the same preference used
		<a href={`${chapterHref('dpo')}#one-preference-two-uses`}>in the two ways, side by side</a>.
	</p>
	<p>
		The next chapter takes the closed-form optimum from this one and removes the reward model and
		the RL loop altogether. The chapter after that keeps the RL loop and replaces the reward model
		with a program that checks the answer. It cannot be flattered, though it can still be gamed.
	</p>
</ChapterShell>

<style>
	.lab-fold {
		margin-top: 18px;
		scroll-margin-top: 72px;
	}
	.lab-fold > summary {
		padding: 14px 18px;
		cursor: pointer;
	}
	.lab-fold > summary span {
		margin-left: 6px;
		color: var(--ink-2);
	}
	.lab-fold[open] {
		padding: 0 14px 14px;
	}
	.lab-fold[open] > summary {
		padding: 14px 4px;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
		display: block;
		overflow-x: auto;
		margin: 1em 0;
	}
	th,
	td {
		text-align: left;
		padding: 6px 8px;
		border-bottom: 1px solid var(--line);
		vertical-align: top;
	}
</style>
