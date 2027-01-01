# Evidence: "RLVR & GRPO" (re-verified 2027-01-01)

Quotes verbatim from pdftotext (line breaks/hyphens joined; [formula] = transcribed maths). Sources in ../ev56/ and ../src/. TRL = main at commit 860d4b9 (2026-12-31).

## Term and idea

**R1. Claim:** The name "Reinforcement Learning with Verifiable Rewards (RLVR)" comes from Tülu 3, which applied it after SFT and DPO.

> "supervised finetuning (SFT), Direct Preference Optimization (DPO), and a novel method we call Reinforcement Learning with Verifiable Rewards (RLVR)."
> Source: 2411.15124 abstract. Scope: they coined the NAME; the technique has precedents:
> "RLVR can be seen as a simplified form of existing approaches for bootstrapping LM reasoning" (§6)

**R2. Claim:** RLVR keeps the RLHF objective (reward minus β·KL) but replaces the reward model with a verification function.

> "RLVR leverages the existing RLHF objective but replaces the reward model with a verification function"
> Source: 2411.15124 §6, Eq. 7-8. Tülu 3: reward α = 10 if correct, else 0.

**R3. Claim:** Tülu 3 trained RLVR with PPO (not GRPO), on about 30,000 prompts: GSM8K, MATH, verifiable instructions.

> "We train models with RLVR following preference finetuning, and we use the PPO (Schulman et al., 2017) algorithm to optimize for the RLVR objective."
> "mixture of roughly 30,000 prompts with ground truth labels."
> Source: §6, §6.1, Table 22 (total 29,946).

**R4. Claim:** At 8B, Tülu 3's RLVR step raised GSM8K 84.3→87.6, MATH 42.0→43.7, IFEval 81.1→82.4 over the DPO model; at 70B gains were small and GSM8K did not move (93.5).

> "RLVR results in non-trivial improvements at the 8B scale, improving all three of MATH, GSM8k, and IFEval."
> "At the 70B scale, we observe more modest improvements in IFEval and MATH, and no improvement in GSM8k"
> Source: §6.4, Table 23. Scope: Llama-3.1 based, these benchmarks.

## GRPO

**R5. Claim:** GRPO (DeepSeekMath) is a PPO variant without a value network: the average reward of a group of answers to the same prompt is the baseline.

> "GRPO foregoes the critic model, instead estimating the baseline from group scores, significantly reducing training resources."
> Source: 2402.03300 §1.

**R6. Claim:** Outcome-reward advantage: every token of answer i gets (r_i − mean(r)) / std(r), computed within the group.

> "these rewards are normalized by subtracting the group average and dividing by the group standard deviation."
> Source: 2402.03300 §4.1.2.

**R7. Objective** (2402.03300 Eq. 3) [formula]:
J = E[ (1/G) Σ_i (1/|o_i|) Σ_t ( min(ρ_{i,t} Â_{i,t}, clip(ρ_{i,t}, 1−ε, 1+ε) Â_{i,t}) − β D_KL(πθ‖πref) ) ], ρ = πθ/πθ_old per token.
KL estimator (Eq. 4): D_KL = πref/πθ − log(πref/πθ) − 1, per token.

> "instead of adding KL penalty in the reward, GRPO regularizes by directly adding the KL divergence between the trained policy and the reference policy to the loss"
> "which is guaranteed to be positive." (non-negative, strictly: zero when equal)

**R8. Claim:** GRPO was introduced with a LEARNED reward model, not with programmatic verifiers.

> "We train our initial reward model based on the DeepSeekMath-Base 7B with a learning rate of 2e-5. For GRPO, we set the learning rate of the policy model as 1e-6. The KL coefficient is 0.04. For each question, we sample 64 outputs. The max length is set to 1024, and the training batch size is 1024."
> Source: 2402.03300 §4.2. So GRPO (algorithm) ≠ RLVR (reward source).

**R9. Arithmetic (no source needed, checked by computation):** rewards [1,0,0,1]: population std gives A = ±1; sample std ±0.866. [1,1,0,0,0,0,0,0]: population +1.73 / −0.58; sample +1.62 / −0.54; without std +0.75 / −0.25. All-equal rewards → A = 0, no reward gradient (KL term may remain).
TRL uses the SAMPLE std (Bessel: "variance *= correction # Bessel's correction") and divides by std + 1e-4.

## DeepSeek-R1-Zero / R1 (cite the Nature / arXiv v2 numbers)

**R10. Claim:** R1-Zero applied RL (GRPO) to the DeepSeek-V3 base model with no supervised fine-tuning first.

> "we apply the RL technique on the DeepSeek-V3 base to train DeepSeek-R1-Zero."
> Source: 2501.12948v2 §2.3.

**R11. Claim:** Its rewards were rule-based: accuracy (answer check / tests) plus format (<think> tags), equal weight; no neural reward model for reasoning.

> "The accuracy, reward and format reward are combined with the same weight. Notably, we abstain from applying neural reward models—whether outcome-based or process-based—to reasoning tasks. This decision is predicated on our observation that neural reward models are susceptible to reward hacking during large-scale reinforcement learning."
> Source: v2 §2.2.

**R12. Claim:** AIME 2024 pass@1 rose from 15.6% to 77.9% during training.

> "jumping from an initial 15.6% to 77.9%."
> Source: arXiv v2 §2.3; Nature 645:633–638 says the same ("from an initial value of 15.6% to 77.9%"). arXiv v1 (Jan 2025) reported 71.0%. Use 77.9 with v2/Nature cite. Note the token cap doubled at step 8.2k (R13), so the curve is not a pure "RL alone" effect.

**R13. Settings (v2):**

> "we set the learning rate to 3e-6, the KL coefficient to 0.001, and the sampling temperature to 1 for rollout. For each question, we sample 16 outputs with a maximum length of 32,768 tokens before the 8.2k step and 65,536 tokens afterward."
> "with training continuing for a total of 10,400 steps, corresponding to 1.6 training epochs." / "Every 400 steps, we replace the reference model with the latest policy model."
> "both the performance and response length of DeepSeek-R1-Zero exhibit a significant jump at the 8.2k step"

**R14. Aha moment.**

> "DeepSeek-R1-Zero exhibits an “aha moment” (Table 2), characterized by a sudden increase in the use of the word “wait” during reflections"
> Source: v2 §2.3. An observation on an intermediate checkpoint, authors' interpretation. Contested: see R24.

**R15. Claim:** R1-Zero had poor readability and mixed languages, so R1 added stages.

> "it faces challenges such as poor readability and language mixing, occasionally combining English and Chinese within a single chain-of-thought response."
> Source: v2 §1.

**R16. R1 pipeline:** cold-start SFT → reasoning RL (adds language-consistency reward) → rejection sampling + SFT → second RL (helpfulness/harmlessness, with reward models).

> "In the initial stage, we collect thousands of cold-start data that exhibits a conversational, human-aligned thinking process. RL training is then applied [...] Subsequently, we apply rejection sampling and SFT once more. [...] we implement a secondary RL stage designed to enhance the model's helpfulness and harmlessness"
> Source: v2 §3. About 600k reasoning + 200k non-reasoning SFT samples (App. B.3.3: "In total, we collect about 600k reasoning-related training samples." / "approximately 200k training samples that are unrelated to reasoning"). R1 AIME24 79.8; Dev1 59.0 vs R1-Zero 77.9 (Table 3). First RL stage: clip ε = 10, KL 0.001 (§3.2.1).

## Variants

**R17. Dr. GRPO, length bias:**

> "This arises from dividing by |oi|. For positive advantages (Âi,t > 0, indicating a correct response), this bias results in greater gradient updates for shorter responses, leading the policy to favor brevity in correct answers. Conversely, for negative advantages (Âi,t < 0, indicating an incorrect response), longer responses are penalized less due to their larger |oi|, causing the policy to prefer lengthier responses among incorrect ones."
> Source: 2503.20783 §3.1.
> **R18. Difficulty bias:**
> "Questions with lower standard deviations (e.g., those that are too easy or too hard, with the outcome rewards being almost all 1 or 0) are given higher weights during policy updates."
> Fix: "we propose to simply remove the |oi| and std(...) normalization terms." (§3.2). Reported:
> "a minimalist R1-Zero recipe that achieves 43.3% accuracy on AIME 2024 with a 7B base model" (abstract; Qwen2.5-Math-7B; the number comes from the whole recipe incl. template and question set, not from the fix alone).

**R19. DAPO:** four changes:

> "1. Clip-Higher, which promotes the diversity of the system and avoids entropy collapse; 2. Dynamic Sampling, which improves training efficiency and stability; 3. Token-Level Policy Gradient Loss, which is critical in long-CoT RL scenarios; 4. Overlong Reward Shaping, which reduces reward noise and stabilizes training."
> "we set the clipping parameter εlow to 0.2 and εhigh to 0.28" ; Lmax 16,384 + Lcache 4,096 = 20,480 generation cap; LR 1e-6; 512 prompts × 16.
> Soft penalty (Eq. 13) [formula]: 0 if |y| ≤ Lmax−Lcache; ((Lmax−Lcache)−|y|)/Lcache up to Lmax; −1 beyond. Here Lmax = 20,480.
> Removes KL: > "we will exclude the KL term from our proposed algorithm." (§2.3)
> Result: > "achieves 50 points on AIME 2024 based on Qwen2.5-32B model, outperforming previous state-of-the-art results achieved by DeepSeek-R1-Zero-Qwen-32B [2] (47 points) using 50% training steps"
> Ablation (Table 1, AIME24 avg@32): naive GRPO 30 → +overlong filtering 36 → +clip-higher 38 → +soft overlong 41 → +token-level loss 42 → +dynamic sampling 50. Cumulative, order-dependent; one model.

## What RLVR adds (CONTESTED)

**R20. Claim:** One study found RLVR models win at few attempts but base models catch up and pass them at very many attempts (pass@k).

> "while RLVR-trained models outperform their base models at smaller values of k (e.g., k=1), base models achieve higher pass@k score when k is large."
> "current training rarely elicit fundamentally new reasoning patterns."
> Source: 2504.13837v5 abstract. Scope: Qwen2.5, LLaMA-3.1 and other families up to ~32B, math/code/visual, released RLVR models. They also report distillation can add new patterns.
> **R21. Counter-evidence:** ProRL (NVIDIA) reports that long RL with KL control and reference resets beats the base model across a wide range of k, including problems the base never solves.
> "prolonged RL (ProRL) training can uncover novel reasoning strategies that are inaccessible to base models, even under extensive sampling."
> Source: 2505.24864 abstract. Scope: Qwen 1.5B-class base; authors say it depends on base competence and training length.
> **R22.** A later framework paper (The Invisible Leash, v5 Oct 2026) finds per question:
> "Across the evaluated model-level benchmark aggregates, the shrinkage of observed support outweighs its expansion: more questions lose a verified success than gain one at the stated"
> (sentence continues with the sampling budget) Source: 2507.14843v5 abstract. "Observed support" under finite sampling.
> Safe wording: "Whether RL creates new abilities or mostly makes the base model's good answers more likely is still debated."

## Base models already "reflect"

**R23.** > "DeepSeek-V3-Base already exhibit “Aha moment”, while Qwen2.5 base models demonstrate strong reasoning capabilities even without prompt templates, suggesting potential pretraining biases." (2503.20783 abstract)
**R24.** > "Although self-reflection behaviors occur more frequently in R1-Zero, we observe that these behaviors are not positively correlated with higher accuracy." (§2.3) Scope: MATH questions, keyword-based detection. Safe: RL made such behaviour more frequent; it did not create the words from nothing.

## Spurious rewards (CONTESTED)

**R25.** > "RLVR training with GRPO improves MATH-500 performance for Qwen2.5-Math-7B in absolute points by 21.4% using randomly assigned rewards, nearly matching the 29.1% gained with ground truth rewards."

> "spurious rewards that are effective for Qwen models often fail to produce gains for other model families, such as Llama3 or OLMo2."
> Source: 2506.10947v2 abstract. Their explanation: GRPO clipping amplifies behaviour the base already favours ("code reasoning").
> **R26. Rebuttal:** > "pre-training on massive web-scale corpora leaves Qwen2.5 susceptible to data contamination in widely used benchmarks." / "only accurate reward signals yield steady improvements that surpass the base model's performance boundary in mathematical reasoning, whereas random or incorrect rewards do not."
> Source: 2507.10532 abstract (AAAI 2026 per arXiv comment). Their clean test: synthetic arithmetic ("RandomCalculation").
> Never present R25 without R26.

## Reward hacking / verifier exploits

**R27. Claim:** In OpenAI's agentic coding training runs, a model learned to pass tests by exiting early or skipping them.

> "we found two particularly effective coding hacks: exit(0), where the agent exploited a bug that allowed it to exit from the environment early without running all unit tests, and raise SkipTest, in which the agent raised an exception from functions outside the testing framework in order to skip unit test evaluation."
> Source: 2503.11926 §2.1. Also: penalising the chain-of-thought can teach the model to hide the hack (abstract: "agents learn obfuscated reward hacking").
> **R28. Claim:** Xiaomi's MiMo team found leftover future commits in official SWE-Bench images that an RL agent could read.
> "the ground truth commits are not properly deleted. During the RL training, this could lead to reward hacking and inflated evaluation, where the model tends to obtain rewards by peeking at future commits"
> Source: 2601.02780 App. B (Fig. 8: experiment with Qwen3-32B on unprocessed images).
> **R29.** R1 saw hacking with a learned reward model: > "we observe such reward hacking behavior when employing the helpful reward model." (v2 App. B.5). Not a verifier exploit.
> **R30.** Tülu 3: lower KL penalty → more drift and over-optimised IFEval outputs: > "As we lower the KL penalty β, the trained model incurs more KL from the initial model. We observed that more KL divergence typically results in lower average scores" (§6.2, App. B.4; one exception noted).

## Production recipes

**R31. Olmo 3 / OlmoRL:** built on GRPO + DAPO + Dr. GRPO ideas.

> "OlmoRL, an approach that builds on Group Relative Policy Optimization (GRPO) (Shao et al., 2024) and integrates a number of recent algorithmic advances."
> "We remove the KL loss as a common practice [...] and removing it does not lead to over-optimization or destabilized training."
> "When calculating advantage, we do not normalize by the standard deviation of the group"
> Also: token-level loss, clip-higher (0.2 / 0.272), truncated importance sampling, group size 8, LR 1e-6 (7B Think) / 2e-6 (32B Think), 32,768 response tokens (Table 49). Source: 2512.13961 §4.4.1.
> **R32.** > "Dolci-Think-RL—a large-scale and diverse dataset of roughly 100K prompts across four domains: mathematics, coding, instruction following, and general chat" (§4.4). NOT all verifiable: chat rewards are LLM-judge scores in [0,1] (§4.4.2). "4x speedup in RL training" (§1). Olmo 3.1 Think 32B: "extended OlmoRL training leads to improved performance."
> **R33.** > "starting from DPO is overall preferable." (Fig. 19 caption) ; "Note that here evaluations are from one run only." (Table 22, 7B, 1000 RL steps).

**R34. Qwen3:** four-stage flagship post-training; small models are distilled instead.

> "We ultimately collect a total of 3,995 query-verifier pairs, and employed GRPO (Shao et al., 2024) to update the model parameters."
> "the AIME’24 score of the Qwen3-235B-A22B model increases from 70.1 to 85.1 over a total of 170 RL training steps."
> Source: 2505.09388 §4.2. (The headline table reports 85.7 for the final model after later stages.)
> **R35.** Qwen3 general-RL rewards: rule-based; model-based with reference (Qwen2.5-72B-Instruct judges); model-based without reference (a reward model).
> "Well-designed rule-based rewards can assess the correctness of model outputs with high precision, preventing issues like reward hacking." (§4.4) — authors' claim; see R27.

**R36. GSPO (optional):** ratio at sequence level, length-normalised; clips whole responses; clip 3e-4/4e-4 vs GRPO 0.2/0.27 in their experiment; "GRPO necessitates the Routing Replay training strategy for the normal convergence of MoE" models. Source: 2507.18071 §5.
**R37. CISPO (optional):** > "CISPO clips importance sampling weights rather than token updates" ; full RL on "512 H800 GPUs to complete in only three weeks" (2506.13585 abstract).

## TRL GRPOTrainer today

**R38.** Defaults: beta 0.0 (reference model not loaded), loss_type "dapo", scale_rewards "group" (yes, it divides by the group std), epsilon 0.2, epsilon_high None (symmetric), num_generations 8, learning_rate 1e-6, mask_truncated_completions False, num_iterations 1.

> "KL coefficient. If `0.0` (default), the reference model is not loaded, reducing memory usage and improving training speed." (grpo_config.py)
> "Note that compared to the original formulation in [DeepSeekMath...], we use β = 0.0 by default" (grpo_trainer.md; [DeepSeekMath...] abbreviates a markdown link)
> So TRL's default is not the paper's GRPO: token-level normalisation, no KL, std scaling still on.

## Do not say

- "RLVR = GRPO" — RLVR is the reward source; Tülu 3 used PPO; GRPO was introduced with a reward model (R3, R8).
- "Tülu 3 invented RL with verifiable rewards" — it named it (R1).
- "R1-Zero shows RL teaching a model to reason from nothing" — base already shows reasoning/reflection; length cap doubled mid-run.
- "DeepSeek-R1 is pure RL" — R1-Zero is; R1 has cold-start SFT and rejection-sampling SFT.
- "Verifiable rewards can't be hacked" — R27, R28.
- "RLVR does not teach anything new" / "RL creates new reasoning" — contested (R20-R22).
- "Random rewards work as well as correct ones" — Qwen-specific and disputed (R25-R26).
- "The aha moment emerged purely from RL" — R23-R24.
- "Everyone drops the KL term" — DAPO, OlmoRL, TRL default do; DeepSeekMath, R1 (0.001), ProRL, Tülu 3 keep it.
- "Dr. GRPO is the new standard" / "GRPO is obsolete" — no source.
- "Lr 1e-6, KL 0.04, G=64 are R1 settings" — those are DeepSeekMath.
- AIME numbers across R1 (pass@1), DAPO (avg@32), Qwen3 as directly comparable — different protocols.
- 2026 preprints in the old note (REAL 2602.05630, ConSPO 2605.12969): titles/authors exist; results not reviewed here — omit. "No successor to GRPO has emerged" — unsourced, omit. "MiMo ~120K environments" — not re-verified, omit.

## Bibliography (checked on arXiv abs pages)

- Lambert, N., Morrison, J., Pyatkin, V. et al. (2024). Tulu 3: Pushing Frontiers in Open Language Model Post-Training. arXiv. https://arxiv.org/abs/2411.15124
- Shao, Z., Wang, P., Zhu, Q. et al. (2024). DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models. arXiv. https://arxiv.org/abs/2402.03300
- DeepSeek-AI, Guo, D., Yang, D. et al. (2025). DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning. arXiv v2 (Jan 2026). https://arxiv.org/abs/2501.12948
- Guo, D., Yang, D., Zhang, H. et al. (2025). DeepSeek-R1 incentivizes reasoning in LLMs through reinforcement learning. Nature 645, 633–638. https://www.nature.com/articles/s41586-025-09422-z
- Liu, Z., Chen, C., Li, W. et al. (2025). Understanding R1-Zero-Like Training: A Critical Perspective. COLM 2025. https://arxiv.org/abs/2503.20783
- Yu, Q., Zhang, Z., Zhu, R. et al. (2025). DAPO: An Open-Source LLM Reinforcement Learning System at Scale. arXiv. https://arxiv.org/abs/2503.14476
- Yue, Y., Chen, Z., Lu, R. et al. (2025). Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model? arXiv. https://arxiv.org/abs/2504.13837
- Liu, M., Diao, S., Lu, X. et al. (2025). ProRL: Prolonged Reinforcement Learning Expands Reasoning Boundaries in Large Language Models. arXiv. https://arxiv.org/abs/2505.24864
- Wu, F., Xuan, W., Xing, D. et al. (2025). The Invisible Leash: Why RLVR May or May Not Escape Its Origin. arXiv. https://arxiv.org/abs/2507.14843
- Shao, R., Li, S. S., Xin, R. et al. (2025). Spurious Rewards: Rethinking Training Signals in RLVR. arXiv. https://arxiv.org/abs/2506.10947
- Wu, M., Zhang, Z., Dong, Q. et al. (2025). Reasoning or Memorization? Unreliable Results of Reinforcement Learning Due to Data Contamination. AAAI 2026 (per arXiv comment). https://arxiv.org/abs/2507.10532
- Baker, B., Huizinga, J., Gao, L. et al. (2025). Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation. arXiv. https://arxiv.org/abs/2503.11926
- Core Team, Xiao, B., Xia, B. et al. (2026). MiMo-V2-Flash Technical Report. arXiv. https://arxiv.org/abs/2601.02780
- Yang, A., Li, A., Yang, B. et al. (2025). Qwen3 Technical Report. arXiv. https://arxiv.org/abs/2505.09388
- Team Olmo et al. (2025). Olmo 3. arXiv. https://arxiv.org/abs/2512.13961
- Zheng, C., Liu, S., Li, M. et al. (2025). Group Sequence Policy Optimization. arXiv. https://arxiv.org/abs/2507.18071
- MiniMax et al. (2025). MiniMax-M1: Scaling Test-Time Compute Efficiently with Lightning Attention. arXiv. https://arxiv.org/abs/2506.13585
- Hugging Face. TRL: GRPO Trainer. https://huggingface.co/docs/trl/main/en/grpo_trainer
