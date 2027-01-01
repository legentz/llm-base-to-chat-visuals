# LLM Base-to-Chat Visuals

**Live site:** https://legentz.github.io/llm-base-to-chat-visuals/

An interactive, **simulated** explainer of how a base (pretrained) LLM becomes a chat / instruct
model, and how community variants on Hugging Face (LoRA fine-tunes, abliterated models, merges,
distilled models) are produced. It's inspired by
[Transformer Explainer](https://poloclub.github.io/transformer-explainer/).

No language model runs in the page. The visuals combine hand-written, illustrative data with small toy problems whose math is real and computed in the browser (losses, gradient steps, advantages, projections). Each page says what is illustrative. Claims are cited to primary sources, collected on the References page.

Every chapter opens with a guided tour: one animated scene, one idea per step, no formulas. Below it, a lab to experiment in and an article with the sources; the formulas are there, one click away.

## Chapters

1. Base vs Instruct
2. Chat templates & SFT
3. LoRA & QLoRA
4. Reward models & RLHF
5. DPO & friends
6. RLVR & GRPO
7. Distillation
8. Abliteration
9. Model merging
10. A Hugging Face family tree

## Run locally

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for the math
npm run build      # static site in ./build
```

Contributor notes (architecture, conventions, invariants) are in [CLAUDE.md](CLAUDE.md).
Claim ledgers, with verbatim quotes from the sources, are in [`docs/research/`](docs/research/).
