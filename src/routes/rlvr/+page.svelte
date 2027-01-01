<script lang="ts">
	import ChapterShell from '#lib/components/ChapterShell.svelte';
	import Cite from '#lib/components/Cite.svelte';
	import Tex from '#lib/components/Tex.svelte';
	import CheckerTable from './CheckerTable.svelte';
	import GroupWeights from './GroupWeights.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import LabFold from '#lib/components/LabFold.svelte';
	import GrpoLab from './GrpoLab.svelte';
	import RlvrTour from './RlvrTour.svelte';

	let lab: LabFold;
</script>

<ChapterShell slug="rlvr">
	{#snippet hero()}
		<RlvrTour onlab={() => lab.open()} />
		<LabFold
			bind:this={lab}
			hint="Switch the checker, step through the groups and try other random draws."
		>
			<GrpoLab />
		</LabFold>
	{/snippet}

	<h2 id="when-the-answer-can-be-checked">When the answer can be checked</h2>
	<p>
		RLHF and DPO both start from someone's opinion about which answer is better. For some tasks no
		opinion is needed. A program can compare a final number with the known result, run unit tests,
		or count whether the answer really has three bullet points. Reinforcement learning with
		verifiable rewards (RLVR) keeps the objective of RLHF and replaces the reward model with such a
		check: a fixed reward if the answer passes, zero if it does not <Cite id="tulu3" />.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\begin{gathered} \max_\theta\; \mathbb{E}_{y \sim \pi_\theta(\cdot \mid x)}\big[\, v(x, y) \,\big] - \beta\, \mathrm{KL}\!\left(\pi_\theta \,\|\, \pi_\text{ref}\right) \\[6pt] v(x, y) = \begin{cases} \alpha & \text{if the check passes} \\ 0 & \text{otherwise} \end{cases} \end{gathered}`}
		/>
		<p>
			Here x is the prompt, y an answer and v the check, which pays α or nothing. π<sub>θ</sub> is
			the policy in training, π<sub>ref</sub> the model it started from and β the strength of the leash
			between them. 𝔼 is the average over the model's answers and KL the distance from the starting model.
		</p>
	</Fold>
	<p>
		The name comes from Tülu 3, whose authors describe the method as a simplified form of earlier
		work on bootstrapping reasoning. They ran it after SFT and DPO, on about 30,000 prompts covering
		grade-school math, competition math and precise instructions. On their 8B model it moved GSM8K
		from 84.3 to 87.6 and MATH from 42.0 to 43.7. On the 70B model the gains were smaller, and GSM8K
		did not move <Cite id="tulu3" at="Table 23" />.
	</p>

	<h2 id="grpo-let-the-group-be-the-baseline">GRPO: let the group be the baseline</h2>
	<p>
		A reward of 1 says little by itself. If the model almost always solves a problem, one more
		success is no news. Policy-gradient methods therefore compare each reward with a
		<strong>baseline</strong>. PPO trains a second network, the critic, to predict it. Group
		Relative Policy Optimization (GRPO) needs no critic: it samples several answers to the same
		prompt and uses their average reward <Cite id="deepseekmath" />. An answer's
		<strong>advantage</strong> is its reward minus that average, divided by the spread of the group's
		rewards. Every token of the answer gets the same one. If all rewards in the group are equal, the advantage
		is zero.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\hat{A}_i = \begin{cases} \dfrac{r_i - \bar{r}}{s} & \text{if } s > 0 \\[10pt] 0 & \text{if } s = 0 \end{cases}`}
		/>
		<p>
			Here r<sub>i</sub> is the reward of answer i, r̄ the average and s the standard deviation of the
			rewards in its group.
		</p>
	</Fold>
	<p>
		That last case matters. When all samples pass, or all fail, every reward is the same and the
		division would be 0/0. TRL, for example, gets the same result by adding a small constant to the
		denominator <Cite id="trl-grpo-source" />. Such a group teaches nothing, although a separate KL
		term, where there is one, can still move the policy. Step through the lab to see it: eight
		samples, eight rewards, eight advantages. The full method adds PPO's clipping of the probability
		ratio, and puts the KL penalty in the loss instead of in the reward <Cite id="deepseekmath" />.
	</p>
	<p>
		RLVR and GRPO are often mentioned together, but they are answers to different questions. RLVR
		says where the reward comes from, GRPO how to learn from it. Tülu 3 ran RLVR with PPO
		<Cite id="tulu3" />, and GRPO was introduced with a <em>learned</em> reward model
		<Cite id="deepseekmath" />.
	</p>

	<h2 id="what-the-normalisation-does">What the normalisation does</h2>
	<p>
		Two details of this recipe attracted criticism. Dividing by the standard deviation gives more
		weight to questions that are almost always solved or almost never solved. And the original
		objective averages over the tokens of each answer, so a long wrong answer is penalised less per
		token than a short one, which favours long wrong answers. The authors of Dr. GRPO propose to
		drop both normalisations <Cite id="dr-grpo" />.
	</p>
	<GroupWeights />
	<p>
		Practice has moved in several directions since. DAPO averages the loss over all tokens, drops
		the KL term, and allows larger upward changes of the probability ratio than downward ones
		<Cite id="dapo" />. Olmo 3 also drops the KL term and the standard deviation
		<Cite id="olmo3" />. Hugging Face TRL's <code>GRPOTrainer</code> currently defaults to DAPO's
		averaging over all tokens and no KL, but keeps symmetric clipping and still divides by the
		standard deviation <Cite id="trl-grpo" />. “GRPO” in a model card can therefore mean several
		different objectives.
	</p>

	<h2 id="r1-zero-rl-straight-on-a-base-model">R1-Zero: RL straight on a base model</h2>
	<p>
		DeepSeek-R1-Zero applied this idea to a base model, DeepSeek-V3-Base, with no supervised
		fine-tuning first. The reward had two rule-based parts of equal weight: is the answer correct,
		and is the format respected. During training its AIME 2024 score rose from 15.6% to 77.9% in the
		version published in Nature; the first preprint had reported 71.0% <Cite
			id="deepseek-r1"
			at="§2.3; 71.0% in arXiv v1"
		/>. Two cautions when you read that number:
	</p>
	<ul>
		<li>
			The limit on answer length was doubled late in training, and the report notes a jump in both
			score and length at that point <Cite id="deepseek-r1" />.
		</li>
		<li>
			It is not a model that learned to reason from nothing. An independent analysis found
			self-reflection, the well-known “aha moment”, already in the DeepSeek-V3 base model. It became
			more frequent in R1-Zero, but was not positively correlated with accuracy <Cite
				id="dr-grpo"
				at="§2.3"
			/>.
		</li>
	</ul>
	<p>
		R1-Zero was also hard to read and mixed languages. The released DeepSeek-R1 is a longer recipe:
		SFT on a small set of curated reasoning examples, RL, a second round of SFT on filtered samples,
		and a final RL stage that keeps rule-based checks for reasoning and adds reward models for
		helpfulness and safety <Cite id="deepseek-r1" />.
	</p>

	<h2 id="a-checker-can-be-gamed-too">A checker can be gamed too</h2>
	<p>
		Switch the lab to the lax checker. It asks whether “408” appears somewhere, so an answer that
		lists five candidates passes. The policy is not cheating; it is maximising exactly what we wrote
		down. Real cases look the same, only less obvious:
	</p>
	<ul>
		<li>
			OpenAI found a coding agent that passed tests in training by exiting the program early or by
			raising an exception that skips them <Cite id="openai-cot-monitoring" />.
		</li>
		<li>
			Xiaomi's MiMo team, like others before them, found that official images of SWE-Bench, a
			software-engineering benchmark, still contained future commits with the solution, which an
			agent could read <Cite id="mimo-v2-flash" />.
		</li>
	</ul>
	<p>
		The strict checker answers a narrower question than it seems. It gives 0 to “The answer is
		408.”: the number is right, but the prompt asked for a box. Two criteria hide in that single 0
		or 1, and part of what the model learns is the format.
	</p>

	<CheckerTable />

	<h2 id="does-it-teach-anything-new">Does it teach anything new?</h2>
	<p>This is an open debate, and the studies disagree.</p>
	<ul>
		<li>
			Yue et al. compared RLVR models with their base models at many attempts per problem. The RLVR
			models win when they get one or a few attempts. With a large number, the base models catch up
			and pass them, which suggests RL mostly makes good answers more <em>likely</em>
			<Cite id="yue-rlvr" />.
		</li>
		<li>
			ProRL trained a 1.5B-parameter model, already distilled from DeepSeek-R1, for much longer. On
			many tasks the gains hold even at many attempts, including on problems the starting model
			never solved. Where that model was already strong, often in math, success at many attempts
			stayed flat or fell <Cite id="prorl" />.
		</li>
		<li>
			Another study gave Qwen2.5-Math-7B <em>random</em> rewards and still measured a gain of 21.4
			points on MATH-500, against 29.1 with correct rewards. The effect often disappeared on other
			model families
			<Cite id="spurious-rewards" />. A follow-up argues that such results come mainly from
			benchmark problems leaked into Qwen2.5's training data, because the model can often complete
			them from their first part. On newly generated arithmetic, only correct rewards helped
			steadily <Cite id="rl-memorization" />.
		</li>
	</ul>
	<p>
		The safe reading is that a rise on a familiar benchmark is weak evidence of a new skill. Look
		for fresh test problems and for a comparison with the base model at equal effort.
	</p>

	<h2 id="in-current-recipes">In current recipes</h2>
	<p>
		Olmo 3's reasoning models get a final RL stage built on GRPO, with roughly 100,000 prompts in
		math, coding, instruction following and general chat. Only part of that is verifiable: chat
		answers are scored by a language model acting as judge <Cite id="olmo3" />. Qwen3 used GRPO with
		3,995 problems and their verifiers for reasoning, and a mix of rules and model-based rewards
		afterwards <Cite id="qwen3" />. But only its largest models went through this. The smaller ones
		learned from the larger ones, and that is the next chapter.
	</p>
</ChapterShell>
