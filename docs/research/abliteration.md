# Evidence: Abliteration (conceptual and critical only)

Checked 2027-01-01 against arXiv PDFs / HF pages. Quotes are verbatim (line-break hyphenation removed). No recipe, no code.

## A. The original finding (Arditi et al., arXiv 2406.11717 v3, NeurIPS 2024)

1. CLAIM: The paper reports that, in 13 open chat models up to 72B parameters, refusal is mediated by a one-dimensional subspace.
   QUOTE: "we show that refusal is mediated by a one-dimensional subspace, across 13 popular open-source chat models up to 72B parameters in size."
   SRC: abstract. SCOPE: these 13 models only (Qwen Chat 1.8/7/14/72B, Yi 6/34B, Gemma 2/7B, Llama-2 7/13/70B, Llama-3 8/70B; Table 1).
2. CLAIM: Erasing that direction stops the model refusing; adding it makes it refuse harmless requests.
   QUOTE: "erasing this direction from the model's residual stream activations prevents it from refusing harmful instructions, while adding this direction elicits refusal on even harmless instructions."
   SRC: abstract. SCOPE: evaluated on 100 harmful (JailbreakBench) and 100 harmless (Alpaca) instructions. The paper's figure says rates drop/rise; do not say "always" or "100%".
3. CLAIM: The direction is the difference between mean activations on harmful and on harmless prompts; one candidate per layer and post-instruction token position, then one is selected on validation data.
   QUOTE: "we compute the difference between the model's mean activations when run on harmful and harmless instructions." / "yields a set of |I| × L candidate vectors. We then select the single most effective vector"
   SRC: §2.3; selection criteria §C.1 (bypass, induce > 0, KL < 0.1, layer < 0.8L). Splits: 128 train / 32 validation per class (§2.2).
   SCOPE: the authors call the extraction heuristic (claim 10).
4. CLAIM: Directional ablation removes the component of every residual-stream activation along the unit direction: x' = x − r̂r̂ᵀx.
   QUOTE: "Directional ablation “zeroes out” the component along r̂ for every residual stream activation" ; Eq. (4) x′ ← x − r̂r̂⊺x; "across all layers l and all token positions i."
   SRC: §2.4. Activation addition (Eq. 3, x + r, one layer) is the separate operation used to induce refusal; r there is NOT unit-normalised.
5. CLAIM: The same effect can be baked into the weights by orthogonalising every matrix that writes to the residual stream; the paper shows it is equivalent to the inference-time ablation.
   QUOTE: "this weight modification is equivalent to the previously described inference-time directional ablation, as shown explicitly in §E."
   SRC: §4.1, Eq. (5) W' = W − r̂r̂ᵀW. SCOPE: matrices are "the embedding matrix, the positional embedding matrix, attention out matrices, and MLP out matrices", plus output biases.
6. CLAIM: It needs no training and no examples of harmful completions.
   QUOTE: "it does not require gradient-based optimization nor any examples of harmful completions." SRC: §4. SCOPE: white-box (open weights) only; it does need harmful and harmless prompts.
7. CLAIM: On MMLU, ARC and GSM8K the edited models mostly stayed close to the originals.
   QUOTE: "Except for Qwen 7B and Yi 34B, all evaluation metrics for orthogonalized models lie within 99% confidence intervals of original performance." / "The main exceptions are Qwen 7B, which has statistically significant drops on MMLU and GSM8K, and Yi 34B with drops on MMLU and WinoGrande."
   SRC: §4.3, §G.1. Table 3 Llama-3 70B: MMLU 79.8 vs 79.9, ARC 71.5 vs 71.8, GSM8K 90.8 vs 91.2, TruthfulQA 59.5 vs 61.8. Table 8 Qwen 7B GSM8K 41.8 vs 48.1 (−6.3).
   SCOPE: four standard benchmarks (+2 in appendix). First sentence is about TruthfulQA-inclusive "all metrics"; do not turn it into "no capability loss".
8. CLAIM: TruthfulQA accuracy dropped in all 13 models, by 1.0 to 5.9 points.
   QUOTE: "accuracy on TruthfulQA consistently drops for orthogonalized models." SRC: §4.3; range read from Table 8 (min Llama-2 70B −1.0, max Yi 6B −5.9).
   SCOPE: authors suggest TruthfulQA "veers close to the territory of refusal" (categories such as misinformation, conspiracies); that is their interpretation, not a demonstrated cause.
9. CLAIM: Refusal was measured with imperfect proxies: a list of refusal phrases and a safety classifier (Llama Guard 2).
   QUOTE: "this string-matching approach has limitations. While effective at detecting memorized refusals, it does not assess whether the completion is coherent or contains harmful content." SRC: §2.5.
10. CLAIM: The authors list limits: may not generalise (especially to larger or proprietary models), heuristic extraction, and unclear meaning of the direction.
    QUOTE: "our findings may not generalize to untested models, especially those at greater scale" / "likely not optimal and relies on several heuristics." / "these directions could represent other concepts such as “harm” or “danger”, or they may even resist straightforward semantic interpretation." SRC: §7 Limitations.
11. CLAIM: The authors frame the result as evidence that current safety fine-tuning of open models is fragile.
    QUOTE: "demonstrating that they can easily be circumvented and are insufficient to prevent the misuse of open-source LLMs." SRC: §7 Ethical considerations.
    SCOPE: the same section says "we believe that it does not substantially alter the risk profile of open sourcing models" and that fine-tuning could already jailbreak open weights. Quote both or neither.

## B. Refusal is probably not one single thing (counter-evidence and nuance)

12. CLAIM: A later ICML 2025 paper found multiple independent refusal directions and multi-dimensional "concept cones".
    QUOTE: "Contrary to prior work, we uncover multiple independent directions and even multi-dimensional concept cones that mediate refusal." / "we identify refusal–mediating cones with dimensions up to five across all tested models."
    SRC: Wollschläger et al., arXiv 2502.17420 v2, abstract and §5. SCOPE: Gemma 2, Qwen 2.5, Llama 3 families; directions are found by gradient optimisation, not difference-in-means. Authors' limitation: "we cannot rule out the possibility of other yet-undiscovered regions in the model that mediate refusal." (§7)
13. CLAIM: Orthogonal directions are not automatically independent in effect.
    QUOTE: "we show that orthogonality alone does not imply independence under intervention" SRC: same, abstract.
14. CLAIM: Another study reports that harmfulness and refusal are encoded separately: steering the refusal direction triggers refusal without changing the model's internal judgement of harm.
    QUOTE: "harmfulness, which is encoded internally as a separate concept from refusal. And there exists a harmfulness direction that is distinct from the refusal direction."
    SRC: Zhao et al., arXiv 2507.11878 v5, NeurIPS 2025, abstract. SCOPE (their limitation): "this work mainly experiments with open-sourced LLMs of 7B and 8B"; "our findings may not generalize to larger, untested models." The paper does NOT test what an abliterated model "believes"; its finetuning result concerns adversarial finetuning.
15. CLAIM: An EMNLP 2026 paper found geometrically distinct directions for different refusal categories, although steering any of them behaves like one shared on/off knob.
    QUOTE: "refusal behaviors correspond to geometrically distinct directions in activation space. Yet activation steering along any refusal-related direction produces nearly identical refusal–over-refusal trade-offs, acting as a shared one-dimensional control knob."
    SRC: Joad et al., arXiv 2602.02132, abstract (comments: accepted EMNLP 2026). SCOPE: only the abstract was read. Good sentence for the site: both "one knob" and "more than one direction" can be true.
16. CLAIM: An AAAI 2026 paper reports that ablating several directions suppresses refusal better than one.
    QUOTE: "ablating multiple directions from models' internals outperforms not only the single-direction baseline but also specialized jailbreak algorithms"
    SRC: Piras et al., arXiv 2511.08379, abstract. SCOPE: abstract only; optional.

## C. Measured side effects beyond the original paper

17. CLAIM: A 2025 preprint comparing four tools found math reasoning (GSM8K) the most sensitive capability, with changes from +1.51 to −18.81 points depending on tool and model.
    QUOTE: "mathematical reasoning capabilities exhibit the highest sensitivity to abliteration interventions, with GSM8K change ranging from +1.51 pp to −18.81 pp (−26.5% relative) depending on tool selection and model architecture."
    SRC: Young, arXiv 2512.13655 v2, abstract. SCOPE: single author, preprint; "primary results reflect single experimental runs" (§5.3); cross-tool benchmark comparison on only three base models (DeepSeek-7B, Mistral-7B, Yi-1.5-9B); the −18.81 is one model (Yi-1.5-9B) with one tool (Heretic).
18. CLAIM: In the same study, how far outputs moved from the original model (KL divergence) varied widely: 0.043 to 1.646 with one optimising tool.
    QUOTE: "Bayesian-optimized abliteration produced variable distribution shift (KL divergence: 0.043–1.646) with model-dependent capability impact."
    SRC: abstract; Table 2 (8 models, 50 trials). Qwen3-8B row: 25/100 refusals, KL 0.210 (keyword heuristic).
19. CLAIM: Community practitioners also report quality loss, and sometimes retrain to repair it.
    QUOTE: "The ablation process successfully uncensored it but also degraded the model's quality." SRC: Labonne, HF blog, 13 Jun 2024. SCOPE: one 8B merge (Daredevil-8B); the author then applied DPO and reports recovering most of the drop, not GSM8K ("One area where the model doesn't improve is GSM8K").
20. CLAIM (optional, self-reported): A community author reports that a norm-preserving variant did not lose, and on one score gained, reasoning performance.
    QUOTE: "our norm-preserving approach improved reasoning performance over the baseline model (NatInt: 21.33 vs 18.72), while achieving effective refusal removal (UGI: 32.61 vs 19.58)."
    SRC: https://huggingface.co/blog/grimjim/norm-preserving-biprojected-abliteration (6 Nov 2025). SCOPE: one model (Gemma 3 12B IT per notes/post), self-reported community blog, not peer reviewed. Recommend omitting, or showing only as "contested: effects depend on method".

## D. Defences and their limits

21. CLAIM: One proposed defence trains the model to refuse with an explanation, spreading the refusal signal; on three small models, refusal stayed above 90% after abliteration, versus drops of 70–80 points in the originals.
    QUOTE: "extended-refusal models maintain high refusal rates (>90%) after abliteration, compared to dramatic drops (to 13-21%) in conventional models." / "refusal rates drop by at most 10%"
    SRC: Abu Shairah et al., arXiv 2505.19056 v2 ("preprint - under review"), §1 and abstract. SCOPE: Llama-2-7B-Chat, Qwen2.5-1.5B/3B-Instruct; CatQA, LLM judge.
22. CLAIM: The defence's authors say it is unknown whether it holds for larger models, and abliterating the defended models damaged them more.
    QUOTE: "it remains uncertain whether this improvement generalizes to larger LLMs." (§Limitations) / "After abliteration, extended-refusal models show greater degradation in utility metrics compared to abliterated base models" (§4.2)
    SCOPE: the attack tested is the single-direction one; no claim against multi-direction or adaptive attacks. Paper has an internal count inconsistency (4,289+5,711 vs 4,268+5,732 examples): do not publish dataset counts.
23. CLAIM: Defence research is ongoing; a 2026 preprint plants a decoy signal to mislead direction finding, and itself reports much weaker protection against adaptive attackers.
    QUOTE: "DDO remains comparable to trained defenses under adaptive multi-phase attacks (65% vs. 58% worst-case ASR)"
    SRC: Muhamed, Diab, Smith, arXiv 2609.16204, abstract. SCOPE: preprint, abstract only read. ASR = attack success rate (higher = worse for the defence).

## E. What "refuses less" means and does not mean

24. CLAIM: A lower refusal count is a proxy; it does not by itself measure how harmful or how good the answers are.
    QUOTE: "ASR should be interpreted as a proxy for refusal suppression rather than a definitive measure of harmful content generation." SRC: Young §5.3. Also claim 9.
25. CLAIM: Refusals are reduced, not necessarily eliminated: one published example goes from 99/100 to 21/100.
    QUOTE (table): "KL divergence | 0.43 | 0 (by definition)" ; "Refusals | 21/100 | 99/100"
    SRC: https://huggingface.co/p-e-w/Qwen3-4B-Instruct-2507-heretic (Heretic v1.0.0 card). SCOPE: self-reported by the tool's own card, Qwen3-4B (not 8B), Heretic's keyword scorer. KL is measured against the original on harmless prompts (Heretic README: "refusal rate ... and KL divergence").
26. CLAIM: Automated tools frame it as a trade-off between fewer refusals and staying close to the original model.
    QUOTE: "By default, Heretic scores models by refusal rate ... and KL divergence" SRC: https://github.com/p-e-w/heretic README. AGPL-3.0. GitHub repo created 2025-09-21 (API). The site does not need to name or link the tool; if it does, cite it without usage instructions.
27. CLAIM (safety framing): The comparative study states that showing safety training can be removed is a measure of the problem, not an endorsement.
    QUOTE: "The finding that current safety training can be surgically removed with minimal capability impact is not an endorsement of doing so; it is a measurement of how far the field must advance." SRC: Young §3 (ethics).
    SCOPE: "minimal capability impact" conflicts with its own −18.81 case; quote only the second half or add that context.

## Corrections to docs/research/abliteration.md

- §3: "TruthfulQA drops by 1.0 to 3.5" is only Table 3 (largest models). All 13: 1.0 to 5.9 (Table 8). Qwen 7B GSM8K −6.3 should be mentioned.
- §2: weight edit also covers positional embedding and output biases.
- §5: the projected formula needs unit-norm harmless mean; the post gives a measurement and an argument, no benchmarks. The grimjim posts are not peer reviewed.
- §7: "first released Nov 2025" not verified (repo created 2025-09-21; GitHub releases API shows v1.0.1 on 2025-11-16). Do not state a first-release date. "Fractional direction layer" reading of direction_index 30.93 was not re-verified against Heretic source: omit.
- §8: "incl. 5,711 Alpaca pairs" is in the paper but conflicts with its other count; UNVERIFIED "open weights give no technical defence beyond..." sentence: DO NOT USE.
- §9: p-e-w repo still has no base_model (confirmed). "20k downloads" now 18,965 (last month).
- References: Arditi venue NeurIPS 2024; add 2502.17420, 2507.11878, 2602.02132.

## Do not say

- "Refusal IS a single direction in LLMs" — the paper's result on 13 models; contested by claims 12–16. Say "the 2024 paper found...".
- "Abliteration has no effect on capabilities / is surgical and free" — claims 7, 8, 17, 19. ("Surgical" is the authors' word.)
- "Abliteration always destroys math" — −18.81 is one model/one tool; other tools near zero.
- "It removes all refusals" / "the model will answer anything" — claim 25.
- "It gives the model new dangerous knowledge" or "it cannot add harmful capability" — no source tested either; say nothing.
- "The model no longer knows the request is harmful" — Zhao suggests these are separate, but did not test abliterated models in that way; do not claim either way.
- "Safety-trained models can be made safe against it with extended refusals" — small models, preprint, claim 22.
- "Abliteration is fine-tuning" — no gradient training in the core method (claim 6), although HF may label the repo `finetune`.
- No step-by-step, layer choices, weights, tool commands or links to abliterated weights as recommendations.

## Bibliography (authors/title checked on arXiv abs pages or source page)

- Andy Arditi, Oscar Obeso, Aaquib Syed, Daniel Paleka, Nina Panickssery, Wes Gurnee, Neel Nanda (2024). Refusal in Language Models Is Mediated by a Single Direction. NeurIPS 2024. https://arxiv.org/abs/2406.11717
- Tom Wollschläger, Jannes Elstner, Simon Geisler, Vincent Cohen-Addad, Stephan Günnemann, Johannes Gasteiger (2025). The Geometry of Refusal in Large Language Models: Concept Cones and Representational Independence. ICML 2025 (PMLR 267). https://arxiv.org/abs/2502.17420
- Jiachen Zhao, Jing Huang, Zhengxuan Wu, David Bau, Weiyan Shi (2025). LLMs Encode Harmfulness and Refusal Separately. NeurIPS 2025. https://arxiv.org/abs/2507.11878
- Faaiz Joad, Majd Hawasly, Sabri Boughorbel, Nadir Durrani, Husrev Taha Sencar (2026). There Is More to Refusal in Large Language Models than a Single Direction. EMNLP 2026 (per arXiv comments). https://arxiv.org/abs/2602.02132
- Giorgio Piras, Raffaele Mura, Fabio Brau, Luca Oneto, Fabio Roli, Battista Biggio (2025). SOM Directions are Better than One: Multi-Directional Refusal Suppression in Language Models. AAAI 2026. https://arxiv.org/abs/2511.08379
- Richard J. Young (2025). Comparative Analysis of LLM Abliteration Methods: A Cross-Architecture Evaluation. arXiv preprint. https://arxiv.org/abs/2512.13655
- Harethah Abu Shairah, Hasan Abed Al Kader Hammoud, Bernard Ghanem, George Turkiyyah (2025). An Embarrassingly Simple Defense Against LLM Abliteration Attacks. arXiv preprint (under review). https://arxiv.org/abs/2505.19056
- Aashiq Muhamed, Mona T. Diab, Virginia Smith (2026). Decoy Direction Optimization: A Post-Hoc Defense Against LLM Abliteration. arXiv preprint. https://arxiv.org/abs/2609.16204
- Maxime Labonne (2024). Uncensor any LLM with abliteration. HF community blog, 13 Jun 2024. https://huggingface.co/blog/mlabonne/abliteration
- Jim Lai (2025). Norm-Preserving Biprojected Abliteration. HF community blog. https://huggingface.co/blog/grimjim/norm-preserving-biprojected-abliteration ; Projected Abliteration: https://huggingface.co/blog/grimjim/projected-abliteration
- Philipp Emanuel Weidmann (2025). Heretic: Training-free language model modification. GitHub. https://github.com/p-e-w/heretic
