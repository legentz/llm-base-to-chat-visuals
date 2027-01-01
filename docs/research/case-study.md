# Evidence: A Hugging Face family tree (Qwen3-8B)

All API/card fields fetched 2027-01-01 (~17:15 UTC) from https://huggingface.co/api/models/<id> (also ?expand[]=baseModels) and /raw/main/README.md. Raw copies: scratchpad/ev810/m/. All 22 repos queried returned HTTP 200 (none vanished). Downloads = last month.

## A. How lineage is declared

1. CLAIM: A model's parents are declared by its uploader in the model card's `base_model` field (one ID or a list).
   QUOTE: "If your model is a fine-tune, an adapter, or a quantized version of a base model, you can specify the base model in the model card metadata section. This information can also be used to indicate if your model is a merge of multiple existing models."
   SRC: https://huggingface.co/docs/hub/model-cards#specifying-a-base-model (source: huggingface/hub-docs docs/hub/model-cards.md). SCOPE: metadata is self-declared.
2. CLAIM: The Hub infers the relation type (adapter, merge, quantized, finetune), and uploaders can set it explicitly.
   QUOTE: "The Hub will infer the type of relationship from the current model to the base model (`\"adapter\", \"merge\", \"quantized\", \"finetune\"`) but you can also set it explicitly if needed: `base_model_relation: quantized` for instance." SRC: same.
   SCOPE: HOW it infers is not documented there. The note's rules (GGUF→quantized, PEFT→adapter) are UNVERIFIED: do not state them as rules.
3. CLAIM: A "downloads" figure counts file requests to certain files, not users.
   QUOTE: "Every HTTP request to these files, including `GET` and `HEAD`, will be counted as a download." SRC: https://huggingface.co/docs/hub/models-download-stats

## B. How Qwen3-8B itself was post-trained (arXiv 2505.09388)

4. CLAIM: Qwen's smaller models, including 8B, were post-trained by strong-to-weak distillation instead of the flagship four-stage recipe.
   QUOTE: "The Strong-to-Weak Distillation pipeline is specifically designed to optimize lightweight models, encompassing 5 dense models (Qwen3-0.6B, 1.7B, 4B, 8B, and 14B) and one MoE model (Qwen3-30B-A3B)." / "This approach eliminates the necessity of performing an exhaustive four-stage training process individually for every small-scale model." SRC: §4.5 and §4 intro.
5. CLAIM: Two phases: first learn from teacher outputs in both thinking and non-thinking modes; then the student generates and its logits are aligned to a teacher's by minimising KL divergence.
   QUOTE: "(1) Off-policy Distillation: At this initial phase, we combine the outputs of teacher models generated with both /think and /no think modes for response distillation." / "(2) On-policy Distillation: ... The student model is then fine-tuned by aligning its logits with those of a teacher model (Qwen3-32B or Qwen3-235B-A22B) to minimize the KL divergence." SRC: §4.5.
   SCOPE: the report does not say which teacher was used for 8B, nor data size, steps or whether any further stage was applied to 8B. The two teachers are named for the on-policy phase only.
6. CLAIM: The Qwen3-8B model card does not mention distillation; it says "Pretraining & Post-training".
   QUOTE: "Training Stage: Pretraining & Post-training" SRC: Qwen/Qwen3-8B README; case-insensitive search for "distill" = 0 hits.

## C. Recommended nodes (10; drop 7b or 8b for 8)

Format: fields are exact API/card values.

1. Qwen/Qwen3-8B-Base — ROOT (pre-trained)
   card: license apache-2.0, library transformers; no base_model, no base_model tags. created 2025-04-28. dl 1,006,432.
   Documented: "Training Stage: Pretraining"; "Qwen3 is pre-trained on 36 trillion tokens across 119 languages"; three-stage pre-training (card).
   Unknown: exact data composition; the card has no pipeline_tag (API shows text-generation).
2. Qwen/Qwen3-8B — POST-TRAINED. base_model [Qwen/Qwen3-8B-Base]; API relation finetune (tag base_model:finetune:Qwen/Qwen3-8B-Base). apache-2.0. created 2025-04-27. dl 4,189,675.
   Documented: claims 4–6. Unknown: claim 5 scope. Note repo creation date is one day BEFORE the Base repo: creation dates are not training order.
3. Qwen/Qwen3-8B-GGUF — QUANTISED (official). base_model Qwen/Qwen3-8B; tag base_model:quantized:Qwen/Qwen3-8B; apache-2.0; created 2025-05-03; pipeline text-generation; dl 1,526,732. Files include Q4_K_M, Q5_0, Q5_K_M, Q6_K, Q8_0.
   Documented: GGUF files of the parent at several precisions. Unknown: calibration details, per-quant quality loss (not on the card as checked). Do not say behaviour is unchanged.
   (Alternative: Qwen/Qwen3-8B-AWQ, card "Quantization: AWQ 4-bit", config quant_method awq, bits 4, group_size 128.)
4. kixlab/DiscoverLLM-creative-writing-Qwen3-8B — LoRA ADAPTER (replaces don0ox1 Roleplay). base_model Qwen/Qwen3-8B; relation adapter; apache-2.0; library peft; created 2026-05-11; dl 91.
   QUOTE: "Method: GRPO (offline) via TRL." / "Adapter: LoRA (r=32, alpha=64; all attention + MLP projections)". adapter_config.json: r 32, lora_alpha 64, target_modules q/k/v/o_proj, gate/up/down_proj.
   Documented: paper arXiv 2602.03429 (ICML 2026 per comments), dataset kixlab/DiscoverLLM-multiturn-preferences, framework versions. Unknown: not independently reproduced/evaluated here. (Card says base "may be gated"; API says gated=False — ignore that note.) Ties to the LoRA and GRPO chapters.
5. Qwen/Qwen3Guard-Gen-8B — DOMAIN/TASK FINE-TUNE (safety classifier). base_model [Qwen/Qwen3-8B]; relation finetune; apache-2.0; created 2025-09-23; dl 22,763.
   QUOTE: "built upon Qwen3 and trained on a dataset of 1.19 million prompts and responses labeled for safety" (card). "Generative Qwen3Guard is built upon the instruction-tuned Qwen3 foundation models (Yang et al., 2025a) and further trained through Supervised Fine-Tuning (SFT)" (arXiv 2510.14276 §3).
   Documented: SFT; label-distillation step with Qwen3-32B as teacher to clean annotations (§3.3). Unknown: weights of training data not verified as released; per-size hyperparameters not checked. The 1.19M is for the series.
6. mlabonne/Qwen3-8B-abliterated — ABLITERATED (the only one to show). base_model [Qwen/Qwen3-8B]; API relation **finetune**; tag abliterated; apache-2.0; created 2025-04-29; dl 2,926.
   QUOTE: "This is a research project to understand how refusals and latent fine-tuning work in LLMs." / "Note that this is fairly experimental, so it might not turn out as well as expected."
   Documented: direction from harmful vs harmless residual streams, weight orthogonalisation (general description on card). Unknown: datasets, layers, weight factors, measured acceptance rate, capability benchmarks (the card states a >90% goal, not a result). Teaching point: labelled "finetune" although the card describes a weight edit.
7. bartowski/mlabonne_Qwen3-8B-abliterated-GGUF — QUANT OF AN EDIT (edges compose). base_model mlabonne/Qwen3-8B-abliterated; base_model_relation quantized (explicit); apache-2.0; created 2025-04-29; dl 102,002.
   QUOTE: "Llamacpp imatrix Quantizations of Qwen3-8B-abliterated by mlabonne". Unknown: quality per quant for this model.
   7b (optional, could be omitted to avoid listing a second abliterated-derived repo).
8. hon9kon9ize/CantoneseLLM-v2.0-8B-Thinking-Chat-Vector-Merged — MERGE (+ continued pre-training; domain/language). base_model [Qwen/Qwen3-8B-Base, Qwen/Qwen3-8B]; base_model_relation merge (explicit); apache-2.0; created 2026-06-26; dl 50.
   QUOTE: "built from Qwen3-8B-Base by continual pre-training on 784M tokens of Cantonese and Hong Kong text, then adding the chat vector taken from Qwen3-8B" ; "Δ_chat = θ_instruct − θ_base # Qwen3-8B − Qwen3-8B-Base" ; "This is an intermediate checkpoint, released as a baseline."
   Documented: method and authors' own evals; paper arXiv 2609.06970. Unknown: independent evaluation. Reported 67.36→69.51 on HKCanto-Eval is self-reported. Teaching: "merge" here is vector arithmetic after training, not averaging two chatbots.
   8b. MergekitCloud/mergekit-105 (second merge, links the distilled node): base_model [ertghiu256/qwen3-8b-code-reasoning, deepseek-ai/DeepSeek-R1-0528-Qwen3-8B, Qwen/Qwen3-8B]; relation merge; NO license field; created 2026-10-06; dl 39.
   RESOLVED: method is Linear DELLA (mergekit_config.yml "merge_method: della_linear", base_model Qwen/Qwen3-8B; weights 0.55 code-reasoning, 0.60 DeepSeek, density 0.65, epsilon 0.10). Unknown: who made it and why, any evaluation. Parent ertghiu256/qwen3-8b-code-reasoning declares no base_model (card only license + tags unsloth, trl, sft): lineage stops there.
9. deepseek-ai/DeepSeek-R1-0528-Qwen3-8B — DISTILLED FROM ANOTHER TEACHER, UNRECORDED EDGE. No base_model, no base_model tags, no baseModels in API; license **mit**; library transformers; created 2025-05-29; dl 44,134.
   QUOTE: "we distilled the chain-of-thought from DeepSeek-R1-0528 to post-train Qwen3 8B Base, obtaining DeepSeek-R1-0528-Qwen3-8B." / "shares the same tokenizer configuration as DeepSeek-R1-0528."
   Documented: teacher, student base, authors' benchmark table. Unknown: algorithm (SFT vs other), data size, prompts. Draw the edge dashed, labelled "from card text, not metadata".

Tree: Base → Qwen3-8B → {GGUF, LoRA, Guard, abliterated → GGUF}; Base + Qwen3-8B → Cantonese merge (via a continued-pre-trained checkpoint that is not a declared parent); Base ⇢ DeepSeek distill (dashed); Qwen3-8B + DeepSeek distill + code-reasoning → mergekit-105.

## D. Other nodes in the old note (checked, not recommended)

- Qwen3-8B-FP8 (quantized; config fp8 e4m3; dl 50,806), -AWQ (671,596), unsloth GGUF (413,384), unsloth bnb-4bit (19,452; NF4 double quant per config): all base_model Qwen/Qwen3-8B, relation quantized.
- huihui-ai/Huihui-Qwen3-8B-abliterated-v2: finetune of Qwen3-8B, tags abliterated/uncensored, card "crude, proof-of-concept implementation"; dl 18,965. Omit. mradermacher GGUF of it dl 148,183.
- mradermacher/Qwen3-8B-abliterated-GGUF (33,467), warshanks AWQ (516; recipe.yaml AWQModifier W4A16): quantized of mlabonne.
- braginpawel/qwen-3-8b-grpo: finetune of mlabonne; card only says Unsloth + TRL. Algorithm UNVERIFIABLE; repo name is not evidence. Omit.
- don0ox1/Qwen3-8B-Roleplay-CN-v7: adapter, QLoRA, r16/alpha32, layers 0–15, 2,034 synthetic+own dialogues; created 2026-11-03, dl 48,527, card cross-promotes an "abliterated" 27B role-play model. Omit.
- p-e-w/Qwen3-4B-Instruct-2507-heretic: no base_model (card prose names parent). Qwen/Qwen3-4B-Instruct-2507: no base_model tag either. Not in the 8B tree.

## E. Download counts — recommendation: DO NOT show them

Snapshot 2027-01-01 (old note 2026-11-09): Qwen3-8B 4.19M (was 6.84M); AWQ 0.67M (1.62M); official GGUF 1.53M (0.83M); mlabonne 2.9k (1.5k); Huihui 19.0k (20k). Swings of about 2x in two months, and they count file requests (claim 3). The note's "usage drops away from the root" is false: mradermacher's GGUF of Huihui (148k) has far more than its parent (19k); bartowski's GGUF (102k) far more than mlabonne (2.9k). If shown, date-stamp and label "file requests, last month".

## Corrections to docs/research/case-study.md

- DeepSeek: card says "distilled the chain-of-thought ... to post-train"; "SFT" is not stated. License is MIT, not inherited Apache-2.0.
- mergekit-105 method no longer unverified (Linear DELLA). braginpawel GRPO stays unverifiable: remove.
- HF inference rules: remain undocumented; state only claim 2. The "queried per relation / thousands of children" bullet was not re-verified: drop.
- "Only adapter, merge and quantized are more specific": editorial; and "merge" can be chat-vector arithmetic.
- "Quantization ... no change in behaviour intended": unsupported, drop.
- "GGUF of abliterated is two edits deep": abliteration + quantisation after post-training; say "two further steps".
- Download numbers and visual 2 are stale/misleading (section E).
- Cantonese parent list is metadata; actual weights path goes through a CPT checkpoint.

## Do not say

- "The tree shows how each model was made" — edges are uploader metadata with four coarse labels.
- "Hugging Face verifies lineage" — nothing found says so; equally don't assert it never checks: say it is self-declared.
- "finetune means gradient training" — abliterated repo is `finetune`.
- "No base_model tag means no parent" — DeepSeek, Heretic repo.
- "Qwen3-8B was trained with RLHF / SFT+RLHF" (Young's Table 1 says so) — contradicted by the Qwen3 report's §4.5.
- "Qwen3-8B was distilled from Qwen3-235B" — teacher for 8B unspecified.
- "Quantised models behave identically"; "the most downloaded = best/most used"; "creation date = training date".
- "All derivatives keep Apache-2.0" — DeepSeek distill is MIT; mergekit-105 declares no license.

## Bibliography / URLs

- An Yang, Anfeng Li, Baosong Yang, et al. (2025). Qwen3 Technical Report. arXiv. https://arxiv.org/abs/2505.09388
- Haiquan Zhao, Chenhan Yuan, Fei Huang, et al. (2025). Qwen3Guard Technical Report. arXiv. https://arxiv.org/abs/2510.14276
- Tae Soo Kim, Yoonjoo Lee, Jaesang Yu, John Joon Young Chung, Juho Kim (2026). DiscoverLLM: From Executing Intents to Discovering Them. ICML 2026 (arXiv comments). https://arxiv.org/abs/2602.03429
- Tsz Chung Cheng, Chung Shing Cheng, Chaak Ming Lau, Cheuk Hei Chong (2026). CantoneseLLM v2: Reasoning in a Low-Resource Language. arXiv. https://arxiv.org/abs/2609.06970
- Pala Tej Deep, Rishabh Bhardwaj, Soujanya Poria (2024). DELLA-Merging: Reducing Interference in Model Merging through Magnitude-Based Sampling. arXiv. https://arxiv.org/abs/2406.11617
- Hugging Face Hub docs, Model Cards: https://huggingface.co/docs/hub/model-cards ; Models Download Stats: https://huggingface.co/docs/hub/models-download-stats
- Model cards: https://huggingface.co/<id> for each node above.
