# Evidence: "DPO & friends" (re-verified 2027-01-01)

Quotes are verbatim from pdftotext/HTML (line breaks and end-of-line hyphens joined; maths transcribed as plain text is marked [formula]).
Sources in ../ev56/ and ../src/. TRL = main at commit 860d4b9 (2026-12-31).

## Core DPO

**D1. Claim:** DPO optimises the same KL-constrained objective as RLHF, but trains the policy directly on preference pairs, with no separate reward model and no RL loop.

> "our approach leverages a particular choice of reward model parameterization that enables extraction of its optimal policy in closed form, without an RL training loop."
> Source: 2305.18290 §4. Scope: derivation assumes Bradley-Terry preferences.

**D2. Claim:** The optimum of "expected reward minus β·KL to a reference" is the reference reweighted by exp(reward/β).

> "the optimal solution to the KL-constrained reward maximization objective in Eq. 3 takes the form" [formula, Eq. 4] πr(y|x) = (1/Z(x)) πref(y|x) exp(r(x,y)/β)
> Source: 2305.18290 §4, App. A.1. Scope: exact optimum over all distributions; a finite trained network need not reach it. The paper itself calls the result "straightforward", citing prior work (not new to DPO).

**D3. Claim:** DPO loss = −E log σ(β log πθ(yw|x)/πref(yw|x) − β log πθ(yl|x)/πref(yl|x)).

> "This way, we fit an implicit reward using an alternative parameterization, whose optimal policy is simply πθ."
> Source: 2305.18290 Eq. 7. Implicit reward r̂ = β·log(πθ/πref); Z(x) cancels because BT uses only differences (r* = β log(π*/πref) + β log Z(x), Eq. 5).

**D4. Claim:** The gradient gives more weight to pairs whose implicit reward is currently ordered wrongly.

> "the examples are weighed by how much higher the implicit reward model r̂θ rates the dispreferred completions, scaled by β, i.e, how incorrectly the implicit reward model orders the completions, accounting for the strength of the KL constraint."
> Source: 2305.18290 §4. [formula] ∇L = −β E[ σ(r̂(yl) − r̂(yw)) · (∇log π(yw) − ∇log π(yl)) ]. The paper states this itself (the old note's "from the standard derivation" is unnecessary).

**D5. Claim:** The DPO paper used β = 0.1, batch 64, RMSprop, learning rate 1e-6 with 150-step warm-up; β = 0.5 for TL;DR summarisation.

> "Unless noted otherwise, we use a β = 0.1, batch size of 64 and the RMSprop optimizer with a learning rate of 1e-6 by default. We linearly warmup the learning rate from 0 to 1e-6 over 150 steps. For TL;DR summarization, we use β = 0.5, while rest of the parameters remain the same."
> Source: 2305.18290 App. B. RESOLVES the old UNVERIFIED.

**D6. Claim:** The paper's tasks were controlled IMDb sentiment (gpt2-large), Reddit TL;DR summarisation (GPT-J SFT) and Anthropic HH single-turn dialogue (Pythia-2.8B), up to 6B parameters.

> "while we evaluate models up to 6B parameters, exploration of scaling DPO to state-of-the-art models orders of magnitude larger is an exciting direction for future work."
> Source: 2305.18290 §6, §7, App. C.1.

## Variants

**D7. IPO. Claim:** IPO replaces the log-sigmoid by a squared loss that pulls the policy-vs-reference log-ratio gap towards a finite target 1/(2τ); it needs pairs and a reference model.

> "IPO learns from preferences dataset simply by regressing the gap between log-likelihood ratios log(π(yw)/π(yl)) and log(πref(yw)/πref(yl)) to τ⁻¹/2." (maths transcribed)
> "the strength of the KL-regularisation becomes weaker and weaker the more deterministic the preferences."
> Source: 2310.12036 §5.2 (Eq. 17), §4.2. [formula] L = E[(hπ(yw,yl) − τ⁻¹/2)²], hπ = log π(yw)/π(yl) − log πref(yw)/πref(yl). Scope: theory + bandit toys, no LLM experiments.
> Note: TRL's `ipo` divides log-ratios by completion length before squaring (code comment: "This length normalization is not explicitly discussed in the IPO paper; we confirmed this choice with the IPO authors"). `beta` = τ, target 1/(2β).

**D8. KTO. Claim:** KTO learns from single outputs labelled desirable/undesirable (no pairs), and still needs a reference model.

> "despite only learning from a binary signal of whether an output is desirable."
> Source: 2402.01306 abstract, §4 (Eq. 8). [formula] L = E[λy − v(x,y)]; v = λD σ(β(rθ − z0)) if desirable, λU σ(β(z0 − rθ)) if undesirable; rθ = log πθ/πref; z0 = KL(πθ‖πref).
> Caveats: z0 is a batch estimate, clamped ≥ 0, "a biased surrogate for the KL"; authors say z0 can be set to 0 in some settings. Their experiments mostly convert preference pairs into binary labels ("This is a naive assumption").

**D9. ORPO. Claim:** ORPO adds a log-odds-ratio preference term to the ordinary SFT loss, in one stage, with no reference model; it needs pairs.

> "ORPO aligns the language model without a reference model in a single-step manner by assigning a weak penalty to the rejected responses and a strong adaptation signal to the chosen responses with a simple log odds ratio term appended to the negative log-likelihood loss."
> Source: 2403.07691 Fig. 2, §4 (Eq. 6, 7). [formula] L = E[L_SFT + λ·L_OR]; L_OR = −log σ(log odds(yw)/odds(yl)); odds = P/(1−P), where log P is the AVERAGE per-token log-likelihood (Eq. 3). Scope: λ = 0.1–0.25 for their models.

**D10. SimPO. Claim:** SimPO drops the reference model, uses β × average token log-probability as reward, and asks for a margin γ; it needs pairs.

> "SimPO employs an implicit reward formulation that directly aligns with the generation metric, eliminating the need for a reference model. Additionally, it introduces a target reward margin γ"
> Source: 2405.14734 §2.3 (Eq. 6). [formula] L = −E log σ(β/|yw| · log πθ(yw) − β/|yl| · log πθ(yl) − γ). Recommended β 2.0–2.5, γ 0.5–1.5.

**D11. Claim:** With DPO, a higher implicit reward does not guarantee a higher average log-probability.

> "we observed that only ∼50% of the triples from the training set satisfy this condition when trained with DPO (Figure 4b)."
> Source: 2405.14734 §2.2. Scope: authors' setup (Llama-3-8B / Mistral-7B family).

## Length

**D12. Claim:** In a study on Pythia-2.8B, unregularised DPO produced answers about twice as long as in the feedback data, and the authors link this to learning from out-of-distribution (offline) data.

> "the un-regularized DPO model produces answers twice as long on average, with lengths significantly out of distribution of the feedback dataset."
> "showing significant exploitation in DPO and linking it to out-of-distribution bootstrapping."
> Source: 2403.19159 Fig. 2 caption, abstract. Scope: HH and TL;DR, Pythia-2.8B; the datasets had only a small length preference; GPT-4 judge is itself length-biased. Their fix: length penalty α|y| inside the reward.

**D13. Claim:** Tülu 3 used "length-normalised DPO": the DPO loss WITH the reference model, each log-ratio divided by response length.

> "As seen, this is simply the DPO objective (Eq 5), but with log-probabilities normalized for length, which intuitively aids with mitigating the length bias common in human and model preferences"
> Source: 2411.15124 §5.1.2, Eq. 6 [formula]: max E[log σ( β/|yc| · log πθ(yc)/πref(yc) − β/|yr| · log πθ(yr)/πref(yr) )]. Olmo 3 App. A.6.2 prints the same. RESOLVES the old UNVERIFIED (the guessed form was right).
> WATCH OUT: Tülu's text cites SimPO for this variant, but SimPO has no reference model and has a margin γ. They are different losses. TRL's `sigmoid_norm` is the Tülu form (normalises log-ratios, keeps reference, no γ) even though TRL docs attribute it to SimPO.

**D14. Claim:** Tülu 3 final DPO: β = 5, LR 5e-7 (8B) / 2e-7 (70B), effective batch 128, 1 epoch, linear schedule, warm-up 0.1, max 2,048 tokens.
Quote: Table 20 "Final DPO Training Hyperparameters" (rows: Learning Rate 5×10⁻⁷ / 2×10⁻⁷, Batch Size (effective) 128, KL penalty coefficient β 5, Warm up ratio 0.1, Number of Epochs 1).

> "We found that only length-normalized DPO outperformed our base checkpoint overall"
> Source: 2411.15124 §5.4.1, Tables 18, 20. Pairs: 354,192 pooled; 271,409 in 8B mix, 334,302 in 70B mix (Table 15). Data is on-policy plus off-policy generations from Tülu 3 SFT and other models. β = 5 is not comparable to β = 0.1 (different normalisation).

**D15. Claim:** Tülu 3 caches reference log-probabilities instead of holding a second model in memory.

> "we pre-compute and cache log probabilities across the dataset using the initial model, rather than keeping a reference DPO model in memory during training"
> Source: 2411.15124 §5.4.2. So "DPO needs two models in GPU memory" is not necessarily true (TRL: `precompute_ref_log_probs`).

## Chosen log-probabilities / likelihood displacement

**D16. Claim:** DPO often lowers the probability of BOTH the preferred and the rejected response, because the loss only asks for a bigger gap.

> "several recent works observed that the probabilities of both y+ and y− tend to decrease over the course of training"
> "ln πθ(y+|x) can decrease even as the loss L is minimized, since minimizing L only requires increasing the gap between ln πθ(y+|x) and ln πθ(y−|x)."
> Source: 2410.08847 §1, footnote 3. Also 2402.13228 (theory: worst when pairs have small edit distance):
> "DPO increases the probability of the token(s) that differ, yet decreases the probability of subsequent tokens"
> Scope: "often", not "always". Razin found it did NOT happen on their "gold" (diverse-model, human-labelled) refusal data.

**D17. Claim:** "Likelihood displacement" = the loss goes down while the log-probability of the preferred responses also goes down.

> "We define likelihood displacement as the phenomenon where, although the preference learning loss is steadily minimized, the log probabilities of preferred responses decrease."
> Source: 2410.08847 §2.2, Def. 1. It can be benign; "catastrophic" when mass moves to much worse (e.g. opposite) responses.

**D18. Claim:** In single-token toy experiments, training to prefer "No" over "Never" often sharply raised the probability of "Yes".

> "training a model to prefer y+ = No over y− = Never often sharply increases the probability of Yes."
> Source: 2410.08847 §1, Table 1. Scope: OLMo-1B, Gemma-2B, Llama-3-8B; one training prompt, one-token answers (Persona dataset).

**D19. Claim:** In one experiment meant to make models refuse unsafe prompts, DPO cut Llama-3-8B-Instruct's refusal rate from 74.4% to 33.4% (Gemma-2B-IT: 80.5% → 54.8%).

> "DPO makes the refusal rates of Gemma-2B-IT and Llama-3-8B-Instruct drop from 80.5% to 54.8% and 74.4% to 33.4%, respectively"
> Source: 2410.08847 §6. Scope: SORRY-Bench prompts; both candidates sampled from the model itself, refusal preferred, TIES (two refusals / two non-refusals) broken by PairRM, so many pairs are very similar. Numbers over training sets; test similar.

**D20. Claim:** The authors trace the effect to chosen/rejected pairs with similar internal embeddings (CHES score); filtering them, or adding an SFT term, prevented the drop.

> "likelihood displacement is driven by preferences that induce similar embeddings, as measured by a centered hidden embedding similarity (CHES) score."
> Source: 2410.08847 abstract, §6.3. Scope: theory is for a simplified model; "driven by" is the authors' characterisation.

## DPO vs PPO

**D21. Claim:** In Ivison et al.'s controlled comparison, PPO beat DPO, by a modest amount.

> "Notably, PPO outperforms DPO by up to 2.5% in math and 1.2% in general domains."
> Source: 2406.09279 abstract (13B Tülu2 setting; average gap 0.7 points in Table 2). Data quality mattered more: "better preference data leading to the largest improvements, followed by the choice of learning algorithm".

**D22. Claim:** Xu et al. found well-implemented PPO ahead of DPO in all their experiments, especially code.

> "The results indicate that PPO consistently outperforms DPO across all experiments."
> Source: 2404.10719 §1. Scope: their testbeds; PPO was carefully tuned (advantage normalisation, large batch, EMA reference).

**D23. Counterpoint:** Tülu 3 found PPO "could reach a comparable level of performance to DPO (albeit slightly lower)" at much higher cost.

> "The PPO runtime is roughly 28 hours using two nodes, whereas the DPO runtime is about 4 hours using a single node."
> Source: 2411.15124 §5.4.1. Scope: untuned PPO/RM. Also the DPO paper itself reports DPO ≥ PPO on its tasks (2305.18290 §6). → The question is CONTESTED and setup-dependent.

## Delta learning and recent recipes

**D24. Claim:** The delta-learning hypothesis: what matters in a pair is the quality gap; pairs of weak answers can improve a stronger model even when SFT on the better answer hurts.

> "the relative quality delta between points suffices to drive learning via preference tuning—even when supervised finetuning on the weak data hurts."
> Source: 2507.06187 abstract (a "hypothesis"). At scale: 8B Tülu-3 SFT model, chosen from Qwen 2.5 3B Instruct, rejected from Qwen 2.5 1.5B Instruct, "matches Tülu 3's performance" on an 11-benchmark suite. Caveat in the paper: chosen must not be much worse than the base model's level.

**D25. Claim:** Olmo 3 Think DPO pairs: chosen from Qwen3-32B (thinking), rejected from Qwen3-0.6B (thinking).

> "we simply decode a chosen completion yc from one model (Qwen 3 32B, thinking) and a rejected completion yr from an overall weaker model (Qwen 3 0.6B, thinking) to construct a consistent contrast."
> Source: 2512.13961 §4.3.1.
> **D26. Claim:** Olmo 3 Instruct mixes the same heuristic (thinking off) with GPT-judged pairs and multi-turn pairs, with length-bias controls.
> "generating chosen responses with a large model (Qwen3 32B) and rejected responses with a small model (Qwen3 0.6B)"
> Source: §5.3.1.
> **D27. Claim:** Olmo 3 DPO settings: length-normalised DPO with reference, β = 5, 1 epoch, batch 128; pairs/LR: 7B Think 150K / 8e-8; 32B Think 200K / 7e-8; 7B Instruct 260K / 1e-6.
> Quote: Table 48 "Training hyperparameters for Olmo 3 Think DPO and Olmo 3 Instruct DPO." Source: App. A.6.2. RESOLVES the old UNVERIFIED. (Table 19 lists 200,000 Think prompts; Table 30 259,922 Instruct.)

**D28. Claim:** SmolLM3 used APO, a DPO variant, with Qwen3-32B answers as chosen and Qwen3-0.6B as rejected for reasoning pairs.

> "We selected generations from Qwen3-32B as “chosen” and responses from Qwen3-0.6B as “rejected” for alignment with Anchored Preference Optimization. Anchored Preference Optimization (APO) is a variant of Direct Preference Optimization (DPO) that provides a more stable optimization objective."
> Source: HF SmolLM3 blog (2025-07-08). Non-reasoning pairs came from the Tülu 3 preference set. "more stable / higher performance" rests on "internal ablations" (not published numbers).
> APO (2408.06266 Eq. 7-8) [formula]: APO-zero = −σ(rθ(x,yw)) + σ(rθ(x,yl)); APO-down = σ(rθ(x,yw)) − σ(rθ(x,yw) − rθ(x,yl)). Needs pairs + reference. Which of the two SmolLM3 used: COULD NOT VERIFY (blog formula not extractable) — do not state.

## TRL DPOTrainer today

**D29.** Defaults: loss_type ["sigmoid"], beta 0.1, learning_rate 1e-6, max_length 1024, disable_dropout True, precompute_ref_log_probs False.
Quote (trl/trainer/dpo_config.py): `beta: float = field(default=0.1, ...)`; `learning_rate: float = field(default=1e-6, ...)`; `default_factory=lambda: ["sigmoid"]`.
**D30.** > "In practice, this is typically achieved by suppressing the likelihood of dispreferred completions rather than by increasing the likelihood of preferred ones."
Source: TRL docs dpo_trainer.md (intro). Library documentation, no evidence cited there; support with D16.
**D31.** > "When training adapters, you typically use a higher learning rate (≈1e‑5) than full fine-tuning since only new parameters are being learned." (same page)
Also present: loss types hinge, ipo, exo_pair, nca_pair, robust, bco_pair, sppo_hard, aot, apo_zero/down, discopop, sft, sigmoid_norm, udpo; `ld_alpha`; logs rewards/margins, rewards/accuracies, logps/*.

## Illustrative-visual guidance

No primary source verified for "typical DPO training curves" (loss 0.693 → 0.45, accuracy 50 → 75%, etc. in the old note). Only 0.693 = ln 2 at step 0 (θ = ref, maths) is safe; label any curve illustrative.

## Do not say

- "DPO is equivalent to PPO/RLHF" — same optimum only under assumptions (BT, sufficient data, exact optimisation). Empirically they differ (D21-D23).
- "PPO is better than DPO" or "DPO is better than PPO" — contested, setup-dependent.
- "DPO raises the probability of chosen answers" — often it falls (D16).
- "DPO makes models less safe" / "DPO halves refusals" — one constructed experiment (D19).
- "Likelihood displacement is caused by model capacity / by SFT" — Razin show it occurs independently of those.
- "Tülu 3 used SimPO" — no; length-normalised DPO with reference (D13).
- "SimPO/ORPO = no reference" is fine; "KTO needs no reference" is wrong.
- "IPO was shown to beat DPO" — the IPO paper has no LLM benchmarks; SimPO's table has IPO below DPO in several settings.
- "SimPO beats DPO by 6.4 points" without "authors' own setup, AlpacaEval 2, up to".
- "β large = aggressive training" — opposite: larger β keeps closer to the reference. And never compare β across normalised and unnormalised losses.
- "DPO is the standard middle stage of all post-training" — true of Tülu 3, Olmo 3, SmolLM3 (APO); R1 and Qwen3 reasoning reports do not use a DPO stage in their described pipelines.
- "Learning rate 5e-7 is the DPO paper's default" (KTO paper says so) — DPO paper says 1e-6.
- "Delta learning is proven" — it is a hypothesis with experiments and a logistic-regression analysis.

## Bibliography (authors/title/year checked on arXiv abs pages)

- Rafailov, R., Sharma, A., Mitchell, E. et al. (2023). Direct Preference Optimization: Your Language Model is Secretly a Reward Model. NeurIPS 2023. https://arxiv.org/abs/2305.18290
- Azar, M. G., Rowland, M., Piot, B. et al. (2023). A General Theoretical Paradigm to Understand Learning from Human Preferences. arXiv (AISTATS venue not re-verified). https://arxiv.org/abs/2310.12036
- Ethayarajh, K., Xu, W., Muennighoff, N. et al. (2024). KTO: Model Alignment as Prospect Theoretic Optimization. ICML 2024. https://arxiv.org/abs/2402.01306 (v5, Sep 2026)
- Hong, J., Lee, N., Thorne, J. (2024). ORPO: Monolithic Preference Optimization without Reference Model. arXiv. https://arxiv.org/abs/2403.07691
- Meng, Y., Xia, M., Chen, D. (2024). SimPO: Simple Preference Optimization with a Reference-Free Reward. NeurIPS 2024. https://arxiv.org/abs/2405.14734
- Park, R., Rafailov, R., Ermon, S. et al. (2024). Disentangling Length from Quality in Direct Preference Optimization. arXiv. https://arxiv.org/abs/2403.19159
- Razin, N., Malladi, S., Bhaskar, A. et al. (2024). Unintentional Unalignment: Likelihood Displacement in Direct Preference Optimization. ICLR 2025. https://arxiv.org/abs/2410.08847
- Pal, A., Karkhanis, D., Dooley, S. et al. (2024). Smaug: Fixing Failure Modes of Preference Optimisation with DPO-Positive. arXiv. https://arxiv.org/abs/2402.13228
- Xu, S., Fu, W., Gao, J. et al. (2024). Is DPO Superior to PPO for LLM Alignment? A Comprehensive Study. arXiv. https://arxiv.org/abs/2404.10719
- Ivison, H., Wang, Y., Liu, J. et al. (2024). Unpacking DPO and PPO: Disentangling Best Practices for Learning from Preference Feedback. NeurIPS 2024. https://arxiv.org/abs/2406.09279
- D'Oosterlinck, K., Xu, W., Develder, C. et al. (2024). Anchored Preference Optimization and Contrastive Revisions: Addressing Underspecification in Alignment. arXiv. https://arxiv.org/abs/2408.06266
- Geng, S., Ivison, H., Li, C.-L. et al. (2025). The Delta Learning Hypothesis: Preference Tuning on Weak Data can Yield Strong Gains. COLM 2025. https://arxiv.org/abs/2507.06187
- Lambert, N., Morrison, J., Pyatkin, V. et al. (2024). Tulu 3: Pushing Frontiers in Open Language Model Post-Training. arXiv. https://arxiv.org/abs/2411.15124
- Team Olmo et al. (2025). Olmo 3. arXiv. https://arxiv.org/abs/2512.13961
- Bakouch, E., Patiño, C. M. et al. (2025). SmolLM3: smol, multilingual, long-context reasoner. Hugging Face blog. https://huggingface.co/blog/smollm3
- Hugging Face. TRL: DPO Trainer. https://huggingface.co/docs/trl/main/en/dpo_trainer
