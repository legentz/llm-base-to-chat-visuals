# RLHF: reward models, PPO with KL, overoptimization

Verified 2026-11-09 against arXiv. "UNVERIFIED" = not confirmed from a primary source this session.

## Pipeline (InstructGPT; Ouyang et al., 2022, arXiv 2203.02155)

1. SFT on labeler demonstrations (~13k prompts; 16 epochs, cosine LR, dropout 0.2).
2. Reward model (RM): labelers rank K responses per prompt (K = 4..9 in the paper, K value UNVERIFIED); RM is 6B ("saves a lot of compute"); ~33k RM prompts.
3. PPO against RM (~31k prompts, no human labels), with KL to SFT and a pretraining-mix term (PPO-ptx).

- Headline: 1.3B InstructGPT preferred over 175B GPT-3 by humans (~100x fewer params).
- Lineage: Ziegler et al. 2019 (arXiv 1909.08593) first applied this to LMs (5k comparisons for style, ~60k for summarization).

## Reward model: Bradley-Terry

Preference model: $P(y_w \succ y_l \mid x) = \sigma\big(r_\phi(x,y_w)-r_\phi(x,y_l)\big)$.
Loss (InstructGPT Eq. 1, averaged over the $\binom K2$ pairs per prompt; the paper does not use the name "Bradley-Terry", the form is that model):
$$\mathcal L_{RM}(\phi) = -\tfrac{1}{\binom K2}\,\mathbb E_{(x,y_w,y_l)}\big[\log\sigma\big(r_\phi(x,y_w)-r_\phi(x,y_l)\big)\big]$$

- Only reward differences are identified (any per-prompt constant shift leaves the loss unchanged); RM = LM with scalar head on last token.
- All K-choose-2 pairs of one prompt must be in the same batch element, otherwise overfitting (InstructGPT trained on each prompt's comparisons as one batch element; detail from memory, UNVERIFIED).
- Metrics: pairwise accuracy (typically ~60-75% on held-out human prefs; range UNVERIFIED), mean margin.

## RL objective (InstructGPT Eq. 2, PPO-ptx)

$$\text{obj}(\phi)=\mathbb E_{(x,y)\sim\pi_\phi}\Big[r_\theta(x,y)-\beta\log\frac{\pi_\phi(y|x)}{\pi_{SFT}(y|x)}\Big]+\gamma\,\mathbb E_{x\sim D_{pretrain}}\big[\log\pi_\phi(x)\big]$$

- Per-token implementation (standard in TRL/OpenAI code; Ziegler 2019 uses the same idea): reward at token $t$ is $r_t = -\beta\,[\log\pi_\phi(a_t|s_t)-\log\pi_{ref}(a_t|s_t)] + \mathbb 1[t=T]\,r_\theta(x,y)$. The sequence-level KL sum equals the sum of per-token log-ratios (a sampled estimator of $\mathrm{KL}(\pi_\phi\|\pi_{ref})$).
- PPO clipped surrogate (Schulman et al. 2017, arXiv 1707.06347): $L^{CLIP}=\mathbb E_t[\min(\rho_t \hat A_t,\ \mathrm{clip}(\rho_t,1-\epsilon,1+\epsilon)\hat A_t)]$, $\rho_t=\pi_\phi/\pi_{old}$; advantages $\hat A_t$ via GAE with a learned value network (so four models resident: policy, reference, reward, critic).
- $\beta$: larger = stay near reference, lower reward, less drift; smaller = more reward, more hacking. InstructGPT numeric $\beta$ UNVERIFIED (symbol only in accessible text). Tulu 3 RLVR (PPO) used KL coef 0.05 (8B), and 0.07 or 0.7 (70B; paper's Table 21 caption and Sec. 6.4 disagree), LR 3e-7 (8B) / 1e-7 (70B).
- $\gamma$ (ptx term) fights the "alignment tax" on public NLP benchmarks.

## Reward hacking / overoptimization (Gao, Schulman, Hilton, 2022, arXiv 2210.10760)

- Setup: fixed 6B "gold" RM stands in for humans; proxy RMs 3M-3B trained on gold labels. Optimize policy against proxy, measure gold.
- With $d=\sqrt{\mathrm{KL}(\pi\|\pi_{init})}$ and $R(0)=0$:
  $$R_{BoN}(d)=d\,(\alpha_{BoN}-\beta_{BoN}\,d),\qquad R_{RL}(d)=d\,(\alpha_{RL}-\beta_{RL}\log d)$$
  Coefficients scale smoothly with RM parameter count.
- Proxy reward keeps rising while gold peaks then falls (Goodhart). Bigger RM / more RM data = later and higher peak.
- KL penalty: converges earlier (acts like early stopping) but "does not affect the KL_RL-gold reward frontier" (authors note hyperparameter sensitivity). So beta mostly moves where you stop on the same curve.
- Typical real-world hacks: length inflation, sycophancy, formatting tricks (general knowledge; not tied to a single verified source this session).

## RLAIF / Constitutional AI (Bai et al., 2022, arXiv 2212.08073)

- Phase 1 (SL): model critiques and revises its own outputs against written principles; finetune on revisions.
- Phase 2 (RL): model labels which of two samples better follows the principles -> AI preference model -> RL (RLAIF). Humans provide only the principle list (and helpfulness labels).
- Result: harmless yet non-evasive assistant; chain-of-thought labeling helps. Later RLAIF-vs-RLHF comparisons exist (Lee et al. 2023) - not verified here, UNVERIFIED.

## Status of PPO, 2025-2026

- Verified: Tulu 3 (Nov 2024) used PPO for its RLVR stage after SFT and length-normalized DPO. GRPO (DeepSeekMath, arXiv 2402.03300) is a PPO variant with reduced memory (drops the critic; group-relative advantage, standard description, details UNVERIFIED from abstract alone). DeepSeek-R1 (arXiv 2501.12948, Nature 2025) reports reasoning emerging from pure RL; the algorithm name GRPO was not on the abstract page I read, UNVERIFIED there.
- Olmo 3 (arXiv 2512.13961) final stage is RLVR via "OlmoRL" (Think) / Dolci Instruct-RL (Instruct); exact algorithm (GRPO-style) UNVERIFIED.
- Trend (supported by above): preference-RL with a learned RM has largely given way, for reasoning/code/math, to RL against verifiable rewards with critic-free PPO variants; DPO-style offline methods handle chat preference. Full PPO with a critic is still used (Tulu 3). Claims about closed labs: UNVERIFIED.

## Suggested visuals

1. BT playground: two sliders for $r(y_w)$, $r(y_l)$; show $\sigma(\Delta)$ and loss; training a toy RM from 8 pairs, with accuracy rising ~50% -> ~70-75% (illustrative).
2. Token-level reward strip: per-token log-ratio bars (KL penalty, mostly small negatives), final-token RM score; slider beta in {0.01, 0.05, 0.1, 0.2} changes the net return.
3. Overoptimization curve: x = $\sqrt{KL}$ (0..~10), proxy rising monotonically, gold $d(\alpha-\beta\log d)$ peaking (use e.g. alpha=1.0, beta=0.25 purely illustrative); marker at beta-controlled early stop; toggle RM size to shift the peak right.
4. Training dashboard trajectories (illustrative, typical shape): mean RM reward 0 -> +2..4, KL to ref 0 -> 5-15 nats, response length drifting up, entropy decaying; flagged "hacking region".
5. Four-model memory diagram (policy, reference, RM, critic) vs GRPO (no critic) vs DPO (policy + reference).
6. Constitutional AI: critique -> revision -> AI preference label flow with a sample principle.

## Addendum: claims verified 2026-11-29

Checked against full text (arXiv PDFs run through pdftotext) or the official repo/docs. Quotes are verbatim. Numbering = request numbering.

- **1 VERIFIED** InstructGPT sizes, Sec 3.2: "The SFT dataset contains about 13k training prompts (from the API and labeler-written), the RM dataset has 33k training prompts (from the API and labeler-written), and the PPO dataset has 31k training prompts (only from the API)." https://arxiv.org/abs/2203.02155
- **2 VERIFIED** Sec 3.5: "we present labelers with anywhere between K = 4 and K = 9 responses to rank. This produces C(K,2) comparisons for each prompt"; "Since comparisons are very correlated within each labeling task ... a single pass over the dataset caused the reward model to overfit. Instead, we train on all C(K,2) comparisons from each prompt as a single batch element." App. C: "Each prompt had between K = 4 and K = 9". (Resolves the two UNVERIFIED items on K and batch element above.)
- **3 VERIFIED** Sec 3.5: "Starting from the SFT model with the final unembedding layer removed, we trained a model to take in a prompt and response, and output a scalar reward. In this paper we only use 6B RMs ... we found that 175B RM training could be unstable and thus was less suitable to be used as the value function during RL". The 175B instability is framed as unsuitable as value-function init, not only unstable.
- **4 VERIFIED** Sec 3.5: "since the RM loss is invariant to shifts in reward, we normalize the reward model using a bias so that the labeler demonstrations achieve a mean score of 0 before doing RL."
- **5 VERIFIED (numbers as recalled)** Sec 3.4: "training labelers agree with each-other 72.6 +/- 1.5% of the time, while for held-out labelers this number is 77.3 +/- 1.3%" (Stiennon researcher-researcher: 73 +/- 4%). Sec 3.5: held-out-group RM accuracy "69.6 +/- 0.9% ... a small decrease from their 72.4 +/- 0.4% accuracy on predicting the preferences of labelers in their training set" (5-fold CV over 5 labeler groups, 5 RMs, 3 seeds). Fills the pairwise-accuracy range (~70%) marked UNVERIFIED above.
- **6 VERIFIED** App. C: KL reward "with beta = 0.02 (see Equation 2)"; "multiply the pretraining gradients by a coefficient, gamma = 27.8"; "The PPO clip ratio is set to 0.2"; "a 6B value function, and the latter is initialized from the former [RM]"; 256k episodes (~31k unique prompts), batch 512, minibatch 64, one inner epoch, no GAE discount, sampling temp 1. Resolves the "InstructGPT numeric beta UNVERIFIED" item.
- **7 VERIFIED** Abstract: "outputs from the 1.3B parameter InstructGPT model are preferred to outputs from the 175B GPT-3, despite having 100x fewer parameters."
- **8 VERIFIED** Sec 3.1: "Steps 2 and 3 can be iterated continuously; more comparison data is collected on the current best policy, which is used to train a new RM and then a new policy. In practice, most of our comparison data comes from our supervised policies, with some coming from our PPO policies." So RM data is mostly from SFT policies (plus some PPO), i.e. not purely one round.
- **9 VERIFIED** Gao et al., Sec 1/2: "we will define d := sqrt(D_KL(pi || pi_init))" (sqrt glyph renders on a separate line in the PDF, text says "quadratic metric of distance"); forms R_bon(d) = d(alpha_bon - beta_bon d), R_RL(d) = d(alpha_RL - beta_RL log d), "R(0) := 0 by definition". Footnote: form "likely does not hold near the origin, as it has infinite slope there". https://arxiv.org/abs/2210.10760
- **10 VERIFIED** Sec 3.6: "The KL penalty only causes the gold RM score to converge earlier, but does not affect the KL_RL-gold reward frontier, and so the effect of the penalty on the gold score is akin to early stopping (Figure 14). However, we have seen some evidence that this result could be particularly sensitive to hyperparameters." Also: a KL penalty "increases the proxy reward model score that can be achieved for a given KL divergence, but this does not correspond to a measurable improvement in the gold RM score-KL_RL frontier"; they set the KL penalty to 0 in all other RL experiments.
- **11 PARTLY CORRECTED** Data: Sec 3.3 "more data leads to better gold scores and less goodharting" (VERIFIED). RM size is more nuanced: abstract/Sec 3.2 say only that the fit coefficients "scale smoothly with the number of reward model parameters" (beta_RL falls with size; alpha_RL held constant), and Sec 3.3 says "although larger RMs result in better gold scores overall, they do not appear to have this critical threshold [~2,000 comparisons] substantially earlier". Do not write a blanket "bigger RM = less overoptimization" with a quote; say "larger RMs reach higher gold scores and fit smaller beta coefficients". The paper also finds policy size has "very similar amounts of overoptimization".
- **12 VERIFIED** Singhal, Goyal, Xu, Durrett (COLM 2024), arXiv 2310.03716. Abstract: "we find improvements in reward to largely be driven by increasing response length, instead of other features. Indeed, we find that even a purely length-based reward reproduces most downstream RLHF improvements over supervised fine-tuned models." Also: "we identify the dominant source of these biases to be reward models". https://arxiv.org/abs/2310.03716
- **13 VERIFIED** Sharma, Tong, Korbak, Duvenaud, Askell, Bowman, ... Perez (ICLR 2024), arXiv 2310.13548. Abstract: "both humans and preference models (PMs) prefer convincingly-written sycophantic responses over correct ones a non-negligible fraction of the time. Optimizing model outputs against PMs also sometimes sacrifices truthfulness in favor of sycophancy." Note "a non-negligible fraction of the time" (not "often"). https://arxiv.org/abs/2310.13548
- **14 VERIFIED** Christiano, Leike, Brown, Martic, Legg, Amodei (arXiv 1706.03741; PDF header lists Christiano, Leike, Brown first; full author list not re-checked). Abstract: "goals defined in terms of (non-expert) human preferences between pairs of trajectory segments". Eq. 1 (Sec 2): softmax of exp of summed r-hat over each segment, loss = cross-entropy with human labels; "This follows the Bradley-Terry model (Bradley and Terry, 1952) ... and is the specialization of the Luce-Shephard choice rule (Luce, 2005; Shepard, 1957) ... analogous to the famous Elo ranking system". So it DOES cite Bradley-Terry, Luce-Shephard and Elo. https://arxiv.org/abs/1706.03741
- **15 VERIFIED** Stiennon, Ouyang, Wu, Ziegler, Lowe, Voss, Radford, Amodei, Christiano, "Learning to summarize from human feedback", arXiv 2009.01325. Abstract: "collect a large, high-quality dataset of human comparisons between summaries, train a model to predict the human-preferred summary, and use that model as a reward function to fine-tune a summarization policy using reinforcement learning"; intro: "specifically with the PPO algorithm [58]". https://arxiv.org/abs/2009.01325
- **16 VERIFIED, with nuance** PPO (Schulman, Wolski, Dhariwal, Radford, Klimov), Eq. 7: L^CLIP(theta) = E_t[min(r_t(theta) A_t, clip(r_t(theta), 1-eps, 1+eps) A_t)], "where epsilon is a hyperparameter, say, epsilon = 0.2". Table 1 ablation: eps 0.1/0.2/0.3 score 0.76/0.82/0.70, so 0.2 is best; MuJoCo runs use 0.2, but Atari (Table 5) uses "Clipping parameter 0.1 x alpha". Say "eps = 0.2 in the continuous-control experiments". GAE: Schulman, Moritz, Levine, Jordan, Abbeel (2015), "High-Dimensional Continuous Control Using Generalized Advantage Estimation", https://arxiv.org/abs/1506.02438. Note: GAE is cited in InstructGPT as Schulman et al. 2016 (ICLR version).
- **17 VERIFIED** Llama 2 (Touvron et al.), Sec 1: "iteratively refined using Reinforcement Learning with Human Feedback (RLHF) methodologies, specifically through rejection sampling and Proximal Policy Optimization (PPO)". Sec 3.2.2: "we train two separate reward models, one optimized for helpfulness (referred to as Helpfulness RM) and another for safety (Safety RM)". Sec 3.2.3: "we trained successive versions for RLHF models, referred to here as RLHF-V1, ..., RLHF-V5"; "Until RLHF (V4), we used only Rejection Sampling fine-tuning, and after that, we combined the two sequentially, applying PPO on top of the resulted Rejection Sampling checkpoint". Caveat: V1-V4 were rejection sampling only; PPO enters from V5. https://arxiv.org/abs/2307.09288
- **18 VERIFIED** Llama 3 (arXiv 2407.21783), Sec 4.1.4: "We also explored on-policy algorithms such as PPO (Schulman et al., 2017), but found that DPO required less compute for large-scale models and performed better, especially on instruction following benchmarks like IFEval (Zhou et al., 2023)." Sec 1: "a relatively simple post-training procedure based on supervised finetuning (SFT), rejection sampling (RS), and direct preference optimization (DPO) ... as opposed to more complex reinforcement learning algorithms (Ouyang et al., 2022; Schulman et al., 2017) that tend to be less stable and harder to scale." https://arxiv.org/abs/2407.21783
- **19 VERIFIED** DeepSeekMath (arXiv 2402.03300) abstract: "GRPO foregoes the critic model, instead estimating the baseline from group scores, significantly reducing training resources compared to Proximal Policy Optimization (PPO)." Fig. 4 caption: "GRPO foregoes the value model, instead estimating the baseline from group scores". Upgrades the UNVERIFIED "drops the critic" in Status section. https://arxiv.org/abs/2402.03300
- **20 VERIFIED** Constitutional AI abstract: "In the supervised phase we sample from an initial model, then generate self-critiques and revisions, and then finetune the original model on revised responses. In the RL phase, we sample from the finetuned model, use a model to evaluate which of the two samples is better, and then train a preference model from this dataset of AI preferences. We then train with RL using the preference model as the reward signal, i.e. we use 'RL from AI Feedback' (RLAIF)." Also "without any human labels identifying harmful outputs. The only human oversight is provided through a list of rules or principles". https://arxiv.org/abs/2212.08073
- **21 VERIFIED** Huang, Noukhovitch, Hosseini, Rasul, Wang, Tunstall, "The N+ Implementation Details of RLHF with PPO: A Case Study on TL;DR Summarization", arXiv 2403.17031 (arXiv v1, 24 Mar 2024). Detail 12: "the RM does a forward pass on the sequence and extracts the reward only on the EOS token." Detail 22 / Fig. 9: "the 4.5000 is the score from the RM corresponding to the EOS token. The other values in the rewards are per-token KL penalty." Eq. 3 in the background is written sequence-level: R(x,y) = r_phi(x,y) - beta * D_KL(pi_theta || pi_SFT). Detail 22: value network initialised from the RM. https://arxiv.org/abs/2403.17031
- **22 PARTLY VERIFIED** Tulu 3 (arXiv 2411.15124), Sec 6.2: "we use the PPO (Schulman et al., 2017) algorithm to optimize for the RLVR objective"; implementation details adapted from Huang et al. 2024a; value model initialised from a general RM. No explicit "why PPO for RLVR" sentence found. Closest: the PPO-vs-DPO comparison section "We decide to use PPO primarily for RLVR" after finding DPO cheaper for preference tuning (PPO ~28 h on two nodes vs DPO ~4 h on one) with PPO "comparable (albeit slightly lower)"; and a limitations note that GRPO-style value-free algorithms are future work ("alternate value model-free RL algorithms such as GRPO"). KL beta: Table 21 sweeps beta in {0.05, 0.03, 0.02, 0.01} (RM) and {0.1, 0.05, 0.03, 0.01} (RLVR); caption: "final 8B RLVR model used beta = 0.05 ... final 70B RLVR model used beta = 0.07". Appendix text says 70B used "beta = 0.7" ("based on previous 70B RL development runs"), so the 0.07 vs 0.7 inconsistency in the paper is confirmed; treat 0.07 as the table value, flag as ambiguous. Also: PPO clip eps 0.2, GAE lambda 0.95, gamma 1.0, 8B LR 3e-7 / 70B 1e-7.
- **23 VERIFIED, important** TRL no longer ships PPO. Timeline from GitHub releases: v0.26.0 (2025-12-09) "Move PPOTrainer to trl.experimental.ppo" (PR #4482; deprecated top-level PPO removal tracked in PR #5051); v1.10 stopped `from trl import PPOTrainer` working; v1.13.0 (2026-09-10) release notes: "PPO is removed. PPOTrainer, PPOConfig, and modeling_value_head.py (PreTrainedModelWrapper, AutoModelForCausalLMWithValueHead, ...) are gone ... Why now: unmaintained (no feature work in over a year ...)" (PR #7020). Latest release checked: v1.19.0 (2026-11-25). PPOv2Trainer was not found in the releases/repo checked (not investigated further). Docs sidebar (huggingface.co/docs/trl, Trainers): AsyncGRPO, Distillation, DPO, GRPO, KTO, Reward, RLOO, SFT (no PPO, no Online DPO in stable list). `trl/trainer/` contains reward_trainer.py, rloo_trainer.py, grpo_trainer.py, dpo_trainer.py, kto_trainer.py, sft_trainer.py. RewardTrainer doc: "Under the Bradley-Terry model (Bradley & Terry, 1952), the probability that y+ is preferred over y- ... is sigma(r(x,y+) - r(x,y-)) ... The loss is then defined as the negative log-likelihood of the observed preferences: L(theta) = -E[log sigma(r_theta(x,y+) - r_theta(x,y-))]." Dataset needs `chosen`/`rejected` fields. Sources: https://github.com/huggingface/trl/releases/tag/v1.13.0 , https://github.com/huggingface/trl/releases/tag/v0.26.0 , https://huggingface.co/docs/trl/reward_trainer . Implication: do not tell readers "use TRL PPOTrainer"; pin an old TRL version or point to RLOO/GRPO, or OpenRLHF/verl for PPO.

Contradictions with sections above: (a) "InstructGPT numeric beta UNVERIFIED" -> beta = 0.02, gamma = 27.8; (b) K = 4..9 and batch-element detail are verified (no longer "from memory"); (c) "Per-token implementation (standard in TRL ...)" -> TRL's PPOTrainer is gone, reword as "standard in the TL;DR reproduction (Huang et al. 2024) and OpenAI code"; (d) the Gao bullet "Bigger RM / more RM data = later and higher peak" is only directly supported for data ("less goodharting") and for higher gold scores with RM size, not for a clearly "later" peak; (e) Tulu 3 beta 70B: appendix says 0.7, Table 21 caption 0.07 (the existing note already flags this; confirmed).

## Addendum 2: independent review, 2026-11-29

A separate reviewer re-fetched the primary sources for the chapter text. Beyond the addendum above:

- InstructGPT RM accuracy: compare like with like. Training labelers agree 72.6 ± 1.5% (held-out labelers 77.3 ± 1.3%); RMs score 72.4 ± 0.4% on their training labeler group and 69.6 ± 0.9% on the held-out group.
- VERIFIED Qwen3 report (arXiv 2505.09388), Sec 4.4 "General RL": three reward types, rule-based, an LLM judge with a reference answer, and a reward model trained on human preference data. So learned reward models are still in use; what is receding in open recipes is PPO with a critic.
- VERIFIED Olmo 3 (arXiv 2512.13961): OlmoRL "builds upon GRPO" (supersedes the UNVERIFIED mark above).
- TRL v1.13.0 notes give the reasons for removing PPO as lack of maintenance and near-zero use; no causal link to the wider trend is stated.
- The toy's policy update is a natural-gradient step (logit_i += η·A_i), not the plain gradient (π_i·A_i): say so in captions.
- Not verified: venues NeurIPS 2017 (Christiano), ICML 2023 (Gao), ICLR 2024 (Sharma), NeurIPS 2023 (DPO), ICLR 2016 (GAE) are not printed on the arXiv abs pages.

## References

- Ouyang, L., Wu, J., Jiang, X., et al. (2022). Training language models to follow instructions with human feedback. https://arxiv.org/abs/2203.02155
- Ziegler, D. M., Stiennon, N., Wu, J., Brown, T. B., Radford, A., Amodei, D., Christiano, P., Irving, G. (2019). Fine-Tuning Language Models from Human Preferences. https://arxiv.org/abs/1909.08593
- Schulman, J., Wolski, F., Dhariwal, P., Radford, A., Klimov, O. (2017). Proximal Policy Optimization Algorithms. https://arxiv.org/abs/1707.06347
- Gao, L., Schulman, J., Hilton, J. (2022). Scaling Laws for Reward Model Overoptimization. https://arxiv.org/abs/2210.10760
- Bai, Y., Kadavath, S., et al. (2022). Constitutional AI: Harmlessness from AI Feedback. https://arxiv.org/abs/2212.08073
- Shao, Z., Wang, P., Zhu, Q., et al. (2024). DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models. https://arxiv.org/abs/2402.03300
- DeepSeek-AI (2025). DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning. https://arxiv.org/abs/2501.12948
- Lambert, N., et al. (2024). Tulu 3: Pushing Frontiers in Open Language Model Post-Training. https://arxiv.org/abs/2411.15124
- Team Olmo (2025). Olmo 3. https://arxiv.org/abs/2512.13961
- Singhal, P., Goyal, T., Xu, J., Durrett, G. (2023/2024). A Long Way to Go: Investigating Length Correlations in RLHF. https://arxiv.org/abs/2310.03716
- Sharma, M., Tong, M., Korbak, T., et al. (2023). Towards Understanding Sycophancy in Language Models. https://arxiv.org/abs/2310.13548
- Christiano, P., Leike, J., Brown, T. B., et al. (2017). Deep Reinforcement Learning from Human Preferences. https://arxiv.org/abs/1706.03741
- Stiennon, N., Ouyang, L., Wu, J., et al. (2020). Learning to summarize from human feedback. https://arxiv.org/abs/2009.01325
- Schulman, J., Moritz, P., Levine, S., Jordan, M., Abbeel, P. (2015). High-Dimensional Continuous Control Using Generalized Advantage Estimation. https://arxiv.org/abs/1506.02438
- Touvron, H., et al. (2023). Llama 2: Open Foundation and Fine-Tuned Chat Models. https://arxiv.org/abs/2307.09288
- Llama Team, AI @ Meta (2024). The Llama 3 Herd of Models. https://arxiv.org/abs/2407.21783
- Huang, S., Noukhovitch, M., Hosseini, A., Rasul, K., Wang, W., Tunstall, L. (2024). The N+ Implementation Details of RLHF with PPO: A Case Study on TL;DR Summarization. https://arxiv.org/abs/2403.17031
- Hugging Face TRL: release v1.13.0 (PPO removed) https://github.com/huggingface/trl/releases/tag/v1.13.0 ; v0.26.0 (PPO moved to experimental) https://github.com/huggingface/trl/releases/tag/v0.26.0 ; RewardTrainer docs https://huggingface.co/docs/trl/reward_trainer
