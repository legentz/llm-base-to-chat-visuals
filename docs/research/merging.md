# Model merging: verified evidence (checked 2027-01-01)

Sources in /private/tmp/claude-501/s/777539753178/scratchpad/ev79/ and ../src/. mergekit claims are from the main branch on 2027-01-01 (docs + source); code can change.

## Claims

### Why it can work

M1. Claim: Models fine-tuned independently from the same pre-trained initialization have been observed to lie in the same loss basin, with no barrier on the straight line between them; runs from random initialization do show barriers, even from the same random seed weights.
Quote: "there is no performance barrier between the two instances of models trained from pre-trained weights ... On the other hand, barriers are clearly observed between the solutions from two instances trained from randomly initialized weights, even when the same random weights are used for initialization"
Source: Neyshabur et al., arXiv:2008.11687 §1. Scope: vision transfer learning (ImageNet-pretrained CNNs to CheXpert, DomainNet). Not shown on LLMs.
M2. Claim: Linear mode connectivity means two solutions are joined by a straight path of low loss; Frankle et al. studied it for vision networks trained with different SGD noise.
Quote: "standard vision models become stable to SGD noise in this way early in training. From then on, the outcome of optimization is determined to a linearly connected region."
Source: arXiv:1912.05671 abstract. Scope: vision. Optional.
M3. Claim: Parameter-space merging as implemented in mergekit assumes identical architectures and, for plain interpolation, a shared initialization.
Quote: "A key requirement is that the models must have identical architectures and initializations." and "Previous research shows that simple linear model combination is insufficient for different initializations"
Source: arXiv:2403.13257 §2.2.1–2.2.2. Exceptions exist (permutation alignment such as Git Re-Basin; passthrough; tokenizer handling).

### Model soups

M4. Claim: A "model soup" averages the weights of models fine-tuned with different hyperparameters; accuracy and robustness often improve, with no extra inference cost.
Quote: "We show that averaging the weights of multiple models fine-tuned with different hyperparameter configurations often improves accuracy and robustness. Unlike a conventional ensemble, we may average many models without incurring any additional inference or memory costs"
Source: arXiv:2203.05482 abstract. Scope: image classification (CLIP, ALIGN, ViT-G on JFT).
M5. Claim: The greedy soup sorts models by held-out accuracy and keeps each one only if held-out accuracy does not decrease.
Quote: "The greedy soup adds models sequentially to the model soup, keeping a model in the soup if accuracy on the held-out validation set does not decrease." and "we sort the models in decreasing order of validation set accuracy"
Source: Fig. 1 caption, §2 Recipe 1.
M6. Claim: The greedy ViT-G soup reached 90.94% top-1 on ImageNet.
Quote: "The resulting ViT-G model, which attains 90.94% top-1 accuracy" (abstract; table row "Greedy soup 90.94"). Historical (2022): do not call it current SOTA.
M7. Claim (counter-evidence, good for honesty): Tülu 3 found SFT seed soups did not always beat the best single run, and shipped single runs.
Quote: "the best model soup does not always outperform the best single training run. Because of this, we use the best single SFT training run for each model size as our final SFT models."
Source: arXiv:2411.15124, SFT section, Table 14 (8B: best soup 60.2 vs best seed 60.1; 70B: 72.5 vs 72.6).

### Task arithmetic

M8. Claim: A task vector is the element-wise difference between fine-tuned and pre-trained weights, τ = θft − θpre; it is applied as θnew = θ + λτ, λ chosen on held-out data.
Quote: "The task vector τt ∈ Rd is given by the element-wise difference between θft_t and θpre, i.e., τt = θft_t − θpre." and "the model weights obtained by applying τnew are given by θnew = θ + λτnew, where the scaling term λ is determined using held-out validation sets."
Source: arXiv:2212.04089 §2.
M9. Claim: Negating a task vector lowered performance on its task with little change on control tasks.
Quote: "Negating a task vector decreases performance on the target task, with little change in model behavior on control tasks."
Numbers: GPT-2 Large, toxic generations 4.8% → 0.8% (pre-trained → negated vector), WikiText-103 perplexity 16.4 → 16.9 (Table 2). CLIP ViT-L/14: target tasks 64.8 → 19.0, control 75.5 → 72.9 (Table 1). Baseline is the PRE-TRAINED model.
M10. Claim: Adding task vectors can produce multi-task models, sometimes beating single-task fine-tunes.
Quote: "Adding two or more task vectors τi yields τnew = Σi τi, and results in a multi-task model proficient in all tasks, sometimes even with gains over models fine-tuned on individual tasks"
Scope: CLIP image classifiers, T5-base text tasks.
M11. Claim: They also searched 427 compatible Hugging Face checkpoints and, adding the best one (chosen on validation data), could improve a fine-tuned T5 model.
Quote: "we search for compatible checkpoints on Hugging Face Hub, finding 427 candidates in total. We try adding each of the corresponding task vectors to our fine-tuned models, choosing the best checkpoint and scaling coefficient based on held-out validation data."
Source: §4.2. Four GLUE tasks. The best of 427 was selected: not "any checkpoint helps".
M12. Worked example (real card): CantoneseLLM chat-vector merge: Δ_chat = θ(Qwen3-8B) − θ(Qwen3-8B-Base), θ_merged = θ_cpt + Δ_chat, cpt = Qwen3-8B-Base continually pre-trained on 784M tokens.
Quote: "continual pre-training on 784M tokens of Cantonese and Hong Kong text, then adding the chat vector taken from Qwen3-8B" ; "This is an intermediate checkpoint, released as a baseline." ; it "thinks in Simplified Chinese".
Source: https://huggingface.co/hon9kon9ize/CantoneseLLM-v2.0-8B-Thinking-Chat-Vector-Merged (base_model_relation: merge, two parents). Keep the caveats.

### TIES

M13. Claim (three steps): (1) Trim: keep the top-k% largest-magnitude entries of each task vector, set the rest to 0. (2) Elect sign: per parameter, take the sign with the larger total magnitude, γm = sgn(Σt τ̂t). (3) Disjoint merge: average only the non-zero values whose sign agrees; then θm = θinit + λ·τm.
Quotes: "keeping the top-k% values according to their magnitude and trimming the bottom (100 − k)% of the redundant parameters by resetting them to 0." ; "we choose the sign with the highest total magnitude across all relevant models." ; "we compute a disjoint mean by only keeping the parameter values from the models whose signs are the same as the aggregated elected sign and calculate their mean. ... Note that the disjoint mean always ignores the zero values."
Source: arXiv:2306.01708 §4.2, Algorithm 1.
M14. Claim: TIES reported outperforming task arithmetic, Fisher merging, RegMean and weight averaging in its experiments.
Quote: "TIES-Merging outperforms other merging methods ... across all these experimental settings."
Scope: T5-base/large, T0-3B with (IA)3 adapters, ViT-B/32, ViT-L/14; not modern chat LLMs. Its own appendix tables show per-task cases where it does not win: say "on average".
M15. Toy (mine): τ1=[0.8,−0.1,0.5,0.05], τ2=[0.6,0.3,−0.4,−0.02], keep 50% → [0.8,0,0.5,0], [0.6,0,−0.4,0]; elected signs + · + ·; disjoint mean [0.7,0,0.5,0]; plain average [0.7,0.1,0.05,0.015]. Arithmetic checked.

### DARE

M16. Claim: DARE randomly drops delta parameters with probability p and rescales the survivors by 1/(1−p): m ~ Bernoulli(p), δ~ = (1−m)⊙δ, δ^ = δ~/(1−p), θ = θpre + δ^.
Quote: "randomly Drops delta parameters with a ratio p And REscales the remaining ones by 1/(1 − p) to approximate the original embeddings."
Source: arXiv:2311.03099 abstract, §3 Eq. 1. (E[δ^]=δ per element follows from the formula.)
M17. Claim: On SFT models, DARE removed 90% or even 99% of deltas without large loss; tolerance grows with model size.
Quote: "DARE can effortlessly eliminate 90% or even 99% of them" ; "DARE can eliminate up to 99% delta parameters with minimal impact on the performance when the LM's parameters reach 70 billion"
Source: abstract, §1. Scope: SFT deltas.
M18. Claim: Rescaling matters.
Quote: "dropping 30% or 40% delta parameters without rescaling would noticeably lead to worse results."
M19. Claim: The authors say DARE works for small SFT deltas and may fail after continued pre-training, where deltas are much larger.
Quote: "SFT delta parameters usually stay within 0.002, indicating minimal modifications to the pre-trained LM, and DARE works for delta parameters with relatively small value ranges. However, once models undergo continuous pre-training, the delta parameters can rapidly reach around 0.03, making DARE infeasible."
Source: §1; §4.6 conclusion "Otherwise, DARE may fail." RESOLVES the old UNVERIFIED nuance.
M20. Claim: In Jan 2024 a DARE-based 7B merge (supermario v2) ranked first on the Open LLM Leaderboard.
Quote: "until January 28th, 2024, supermario v2 achieves the first rank on the Open LLM Leaderboard." (paper's wording; their Table 2: 75.49 vs 75.29 for the two parents). Caveat: margin 0.2 points, self-reported, retired leaderboard era; this is not evidence about contamination either way.

### SLERP

M21. Claim (formula): slerp(a,b;t) = [sin((1−t)Ω)/sin Ω]·a + [sin(tΩ)/sin Ω]·b, Ω the angle between the vectors.
Quote (WARP, on task vectors): "slerp(θinit, θ1, θ2, λ) = θinit + sin[(1 − λ)Ω]/sin Ω · δ1 + sin[λΩ]/sin Ω · δ2 ... where Ω is the angle between the two task vectors δ1 = θ1 − θinit and δ2 = θ2 − θinit ... SLERP is applied layer by layer, each having a different angle."
Source: arXiv:2406.16768 §3 (SLERP eq.). Also mergekit slerp.py: "coef_a = torch.where(linear, 1 - t, torch.sin((1 - t) * theta) / sin_theta)".
M22. Claim: mergekit's `slerp` takes exactly two models, one declared base_model; t=0 gives the base model, t=1 the other. It interpolates the FULL weights, not task vectors.
Quote: "Requires exactly 2 models. One model must be specified as `base_model`." ; "`t=0` yields the `base_model`, `t=1` yields the other model"
Source: docs/merge_methods.md (SLERP); slerp.py returns slerp(t, tensors[base], tensors[other]). Docs do NOT give the formula (they link Wikipedia).
M23. Claim: For nearly parallel tensors mergekit falls back to linear interpolation (|cos| > 0.9995).
Quote: "dot_threshold: float = 0.9995" ; "linear = dot.abs() > dot_threshold"
And WARP observed: "Task vectors δ are close to orthogonal with Ω ≈ 90◦, while the full weights θ are collinear." (Observation 4; Gemma policies).
Consequence: on full weights of two fine-tunes of one base, SLERP is often very close to linear; the dramatic "norm preserved" picture applies to near-orthogonal vectors (task vectors: `nuslerp` with a base_model).
M24. Claim: `nuslerp` can SLERP task vectors relative to a base model; `multislerp` and `karcher` extend to more than two models.
Quote: "If a `base_model` is provided, NuSLERP calculates task vectors ... and then performs SLERP on these task vectors before adding the result back to the `base_model`." ; Multi-SLERP: "barycentric interpolation on a hypersphere for more than two models."
M25. Claim: The mergekit paper motivates SLERP as often giving a lower loss barrier than straight interpolation.
Quote: "Its success shows that there is often a spherical path with a lower loss barrier than a direct linear interpolation."
Source: arXiv:2403.13257 §2.2.1. This is an assertion without an experiment establishing it: attribute it ("the MergeKit authors argue").
Toy (mine): w0=(1,0), w1=(0,1), t=.5: LERP (0.5,0.5) norm 0.707; SLERP (0.707,0.707) norm 1. Holds for equal-norm inputs.

### mergekit methods as documented today

M26. Registered names: linear, slerp, nuslerp, multislerp, karcher, task_arithmetic, ties, dare_linear, dare_ties, della, della_linear, breadcrumbs, breadcrumbs_ties, sce, ram, ramplus_tl, model_stock, nearswap, arcee_fusion, passthrough.
Source: mergekit/merge_methods/registry.py + docs/merge_methods.md. RESOLVES "dare_linear UNVERIFIED": it exists ("`dare_linear`: DARE pruning without the TIES sign consensus").
M27. Implementation differences from the papers (verified in source; tell the reader if showing YAML):
a) DARE: `density` = fraction kept (≈ 1−p), and rescaling matches the L1 norm of the original delta tensor (`return masked * (before_scale / after_scale)`), not a fixed 1/(1−p). (sparsify.py)
b) Defaults for `normalize`: ties = True, task_arithmetic / dare_linear / dare_ties = False (registry.py). With False, deltas are summed; the docs' phrase "combined as a weighted average" for task_arithmetic does not match the default.
c) TIES sign election uses the sum of deltas by default (`ConsensusMethod.sum`), and trimming is applied tensor by tensor (the paper states it over the task vector).
M28. Claim: mergekit runs on CPU or a small GPU.
Quote: "Merges can be run entirely on CPU or accelerated with as little as 8 GB of VRAM." (README). Licence: LGPL v3.

### Passthrough / frankenmerge / MoE

M29. Claim: Passthrough copies tensors from one input, used to stack layers from donor models into a model of unusual size ("frankenmerging"); no parameter arithmetic.
Quotes: "Referred to online as ‘FrankenMerging’, the passthrough method in MergeKit allows the piecewise combination of layers from multiple models into a new model of unusual size." (arXiv:2403.13257 §2.2) ; "Layer-stacking or \"Frankenmerging\" where you assemble a model from specific unmodified layer ranges" and "Takes exactly 1 model." (docs; per tensor, combined via `slices`).
Paper examples: Goliath-120b, first step of Depth Up-Scaling (SOLAR-10.7B). "Depth up-scaled" models are further trained after stacking: do not present stacking alone as sufficient.

### Use in real releases

M30. Claim: SmolLM3 soups its APO checkpoints, then linearly merges the soup (0.9) with a mid-training checkpoint (0.1) to recover long-context scores.
Quotes: "Take each APO checkpoint and create a model “soup”." ; "A linear merge with weights of 0.9 and 0.1 for the APO model soup and mid-training checkpoint, respectively, achieved the best performance. We were able to recover the base model’s RULER score on contexts up to 128k tokens."
Source: https://huggingface.co/blog/smollm3 (8 Jul 2025), "Model Merging". The weights inside the soup and which checkpoints are not stated.
M31. Claim: Olmo 3 Base 32B uses the merge of two mid-training runs with different seeds; the 7B did not benefit and used a single run.
Quotes: "we observe noteworthy performance improvement from merging two independent midtraining runs with differing seeds. ... we select the merged model as our final midtrained 32B checkpoint." ; "Initial experimentation for the 7B model did not show similar gains from model merging"
Source: arXiv:2512.13961 v2, mid-training section + footnote 24.
M32. Claim: Olmo 3 Base 32B long-context: merge of the last three checkpoints (steps 10,000, 11,000, 11,921).
Quote: "we merge the last three checkpoints from the end of the extension run (at steps 10,000, 11,000, and 11,921) to produce our final long-context Olmo 3 Base 32B."
Source: §3.6.
M33. Claim: The final Olmo 3 Think SFT checkpoint is a linearly weighted merge of two checkpoints trained with different learning rates (mergekit).
Quote: "our final thinking SFT checkpoint is a linearly weighted merge of two checkpoints trained with different learning rates, merged with mergekit"
Source: §4.2.2. Exact weights: not found in the text; do not give any.

### WARP / WARM (verified)

M34. Claim: WARP merges weights at three stages of RLHF: an EMA of the policy as the KL anchor, SLERP of the task vectors of independently fine-tuned policies, and linear interpolation back toward the initialization.
Quote: "First, it uses the exponential moving average of the policy as a dynamic anchor in the KL regularization. Second, it applies spherical interpolation to merge independently fine-tuned policies into a new enhanced one. Third, it linearly interpolates between this merged model and the initialization"
Source: arXiv:2406.16768 abstract. Gemma policies; preprint.
M35. (Optional) Claim: WARM fine-tunes several reward models and averages their weights.
Quote: "we propose Weight Averaged Reward Models (WARM), first fine-tuning multiple RMs, then averaging them in the weight space."
Source: arXiv:2401.12187 abstract. Scope: summarization experiments.

### Hugging Face metadata

M36. Claim: A Hub model card can list several base_model entries, and the relation type can be "merge" (inferred or set with base_model_relation).
Quotes: "In the merge case, you specify a list of two or more base_models:" ; "The Hub will infer the type of relationship from the current model to the base model (\"adapter\", \"merge\", \"quantized\", \"finetune\") but you can also set it explicitly if needed"
Source: https://huggingface.co/docs/hub/model-cards

### Leaderboards

M37. What is supported: the HF Open LLM Leaderboard docs had a merge category: "Merge Models: Combining multiple models or methods, these can show superior test results but do not always apply for real-world situations." (https://huggingface.co/docs/leaderboards/open_llm_leaderboard/faq). Combine with M20 only as "merges have topped leaderboards; HF cautions the scores may not carry over to real use".
"Why" merges top leaderboards and any link to benchmark contamination: COULD NOT VERIFY from a primary source. Do not claim it.

## Do not say

1. "Merging needs no data / is free": λ, t, greedy-soup selection need validation data (M5, M8). "No training" is fine.
2. "Any two models can be merged": same architecture, and in practice same pre-trained ancestor (M1, M3); passthrough is a different thing.
3. "Merging always improves" (M7, M31: 7B no gain).
4. "Negation removes/unlearns the knowledge safely": shown as lower task accuracy/toxic rate on GPT-2 and CLIP only.
5. "DARE works for any fine-tune / CPT" (M19). "DARE keeps the model identical".
6. "mergekit DARE rescales by exactly 1/(1−p)" (M27a).
7. "SLERP preserves the model's norm, so it is much better than averaging" (M23); "mergekit SLERP works on task vectors" (only nuslerp with base_model).
8. "SLERP merges N models" (use multislerp/karcher).
9. "TIES is the best method": 2023 results on T5/ViT.
10. "Olmo 3 / SmolLM3 weights" beyond those quoted (only SmolLM3's 0.9/0.1 is given).
11. "Merges top leaderboards because of contamination": unsupported.
12. Model-soup 90.94% as current state of the art.
13. "Linear mode connectivity is proven for LLMs": M1/M2 evidence is vision.
14. Do not give a soup bar chart with numbers as real results; label illustrative.

## Bibliography (abs pages checked unless noted)

- Mitchell Wortsman, Gabriel Ilharco, Samir Yitzhak Gadre, Rebecca Roelofs, Raphael Gontijo-Lopes, Ari S. Morcos, Hongseok Namkoong, Ali Farhadi, Yair Carmon, Simon Kornblith, Ludwig Schmidt. 2022. "Model soups: averaging weights of multiple fine-tuned models improves accuracy without increasing inference time". https://arxiv.org/abs/2203.05482 — ICML 2022
- Gabriel Ilharco, Marco Tulio Ribeiro, Mitchell Wortsman, Suchin Gururangan, Ludwig Schmidt, Hannaneh Hajishirzi, Ali Farhadi. 2022. "Editing Models with Task Arithmetic". https://arxiv.org/abs/2212.04089 — ICLR 2023
- Prateek Yadav, Derek Tam, Leshem Choshen, Colin Raffel, Mohit Bansal. 2023. "TIES-Merging: Resolving Interference When Merging Models". https://arxiv.org/abs/2306.01708 — NeurIPS 2023
- Le Yu, Bowen Yu, Haiyang Yu, Fei Huang, Yongbin Li. 2023. "Language Models are Super Mario: Absorbing Abilities from Homologous Models as a Free Lunch". https://arxiv.org/abs/2311.03099 — ICML 2024
- Charles Goddard, Shamane Siriwardhana, Malikeh Ehghaghi, Luke Meyers, Vladimir Karpukhin, Brian Benedict, Mark McQuade, Jacob Solawetz. 2024. "Arcee's MergeKit: A Toolkit for Merging Large Language Models". https://arxiv.org/abs/2403.13257 — EMNLP 2024 Industry Track, pp. 477–485 (https://aclanthology.org/2024.emnlp-industry.36/)
- Behnam Neyshabur, Hanie Sedghi, Chiyuan Zhang. 2020. "What is being transferred in transfer learning?". https://arxiv.org/abs/2008.11687 — arXiv abs shows no venue
- Jonathan Frankle, Gintare Karolina Dziugaite, Daniel M. Roy, Michael Carbin. 2019. "Linear Mode Connectivity and the Lottery Ticket Hypothesis". https://arxiv.org/abs/1912.05671 — ICML 2020
- Alexandre Ramé, Johan Ferret, Nino Vieillard, Robert Dadashi, Léonard Hussenot, Pierre-Louis Cedoz, Pier Giuseppe Sessa, Sertan Girgin, Arthur Douillard, Olivier Bachem. 2024. "WARP: On the Benefits of Weight Averaged Rewarded Policies". https://arxiv.org/abs/2406.16768 — arXiv
- Alexandre Ramé, Nino Vieillard, Léonard Hussenot, Robert Dadashi, Geoffrey Cideron, Olivier Bachem, Johan Ferret. 2024. "WARM: On the Benefits of Weight Averaged Reward Models". https://arxiv.org/abs/2401.12187 — arXiv abs shows no venue
- Nathan Lambert, Jacob Morrison, Valentina Pyatkin, Shengyi Huang, et al. 2024. "Tulu 3: Pushing Frontiers in Open Language Model Post-Training". https://arxiv.org/abs/2411.15124 — arXiv
- Team Olmo (Allyson Ettinger, Amanda Bertsch, et al.). 2025. "Olmo 3". https://arxiv.org/abs/2512.13961 — arXiv (v2 read)
- Elie Bakouch et al. (Hugging Face). 2025. "SmolLM3: smol, multilingual, long-context reasoner". https://huggingface.co/blog/smollm3 (author form as cited in Olmo 3: "Bakouch et al. 2025")
- mergekit repository: https://github.com/arcee-ai/mergekit (docs/merge_methods.md)
- Hugging Face, "Model Cards". https://huggingface.co/docs/hub/model-cards
- Shoemake 1985 (original SLERP): NOT re-checked; cite WARP / mergekit for the formula instead.
