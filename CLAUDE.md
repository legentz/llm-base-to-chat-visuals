# CLAUDE.md: LLM Base-to-Chat Visuals (llm-base-to-chat-visuals)

Interactive, simulated explainer (in the style of Transformer Explainer) of LLM post-training: base → SFT → preference
optimisation → RLVR, plus LoRA, distillation, abliteration and merging. What the product is: see README.md.

## Commands

- `npm run dev` · `npm run build` (static → `build/`) · `npm run preview`
- Before every commit: `npm run format && npm run lint && npm run check && npm test && npm run build`
  (CI in `.github/workflows/ci.yml` runs the same, minus format).
- Build as GitHub Pages does it: `BASE_PATH=/llm-base-to-chat-visuals npm run build`.

## Stack & layout

SvelteKit 3 + Svelte 5 (runes forced), Vite 8, adapter-static (all pages prerendered, `trailingSlash: 'always'`),
D3 v7, KaTeX (rendered at prerender time), Vitest. SvelteKit config lives in `vite.config.ts` (no svelte.config.js in Kit 3).

- `src/lib/chapters.ts`: chapter registry (order, stage, `ready` flag). It drives the nav, the landing page and prev/next.
  Set `ready: true` when a chapter's route lands.
- `src/routes/<slug>/+page.svelte`: one folder per chapter, wrapped in `ChapterShell` (title, `hero` snippet = the
  interactive visual, children = article).
- `src/lib/components/`: shared visuals and helpers (`Cite`, `Tex`, `ChapterShell`, `SiteHeader`, …).
  `PairLoss` (−log σ(Δ) explorer, labels are props) was built for ch.4 and is meant to be reused for the DPO margin.
  `PolicyBars` = answer probabilities with a reference tick. Labs from ch.5 on share the `.lab-*`, `.stat-grid`,
  `.key-list`, `.plot`, `.data-table` classes in `app.css`; `.eyebrow` is uppercase, so no Greek letters in it (π → Π).
- Every chapter opens with a guided tour, then the lab closed in a `LabFold`. `GuidedTour` = card + one scene that never changes layout; the page reacts to `onenter`.
  One idea and about 50 words per step, no symbols in the prose, real on-screen numbers behind `Fold` (“Show the calculation”).
  `lib/tour.svelte.ts` `Player` runs the animations: entering a step silently ends the previous one, and durations go to 0 with reduced motion. `RibbonScene` = model → ribbons as wide as probabilities (`math/ribbon.ts`) → answers (ch. 1, 2, 5–7); ch. 3, 4, 8, 9, 10 have their own scene. `Term` = a number with its name, in calculations. In the article, display formulas go in a `Fold` with a legend for every symbol, and the text must stand with all folds closed: no symbol that only a fold defines.
- `src/lib/math/`: pure, unit-tested functions (`*.spec.ts` next to them). All the numbers the visuals show come from here.
- `src/lib/data/`: curated illustrative data + `references.ts` (single bibliography).
- `docs/research/<chapter>.md`: claims ledger written before the chapter is built: each claim with a verbatim quote,
  source + section, and scope; plus a "Do not say" list. Anything UNVERIFIED must not be presented as fact on the site. Ch.1–4 notes predate this format: their quotes are in `audit-ch1-4.md`.

## Domain invariants (if these break you get plausible-looking but false numbers, with no error)

- Data is **illustrative**, not recorded model output. The UI must say so (`.illustrative` class) wherever we show
  "model outputs" or training curves.
- SFT is defined by the data (demonstrations); _which_ tokens count in the loss is a choice. The demo's default averages cross-entropy over assistant tokens only; TRL's default for conversational data is the whole sequence.
- RLHF: reward model = Bradley–Terry, loss −log σ(r_win − r_lose), so only reward _differences_ are identified: the zero point is arbitrary per prompt, the size of the gaps is not.
  RL objective E[r] − β·KL(πθ‖πref); per token: −β·(log πθ − log πref) on every token, RM score on the last
  token only. Optimum π\* ∝ πref·exp(r/β) (larger β = closer to the reference). Symbols on the site: r_φ reward
  model, πθ policy (the InstructGPT paper uses them the other way round).
- RLHF toy (`math/rlhf.ts`, `data/rlhf.ts`): labelers = hidden utility 3·correct − 0.375·(tokens/100 − 2)², RM linear
  in (correct, tokens/100), policy = categorical over 8 canned answers with an exact natural-gradient step that
  stays in the tilted family (λ_t = (1 − (1 − ηβ)^t)/β, monotone for ηβ ≤ 1). The story (RM trained on SFT-like answers
  prefers the padded answer H; gold peaks then falls below the SFT level; wide-coverage data removes the collapse)
  is pinned in `rlhf.spec.ts`: re-run it after touching candidates, seeds, learning rate or step counts.
- Tours show the labs' toys, never new numbers: `data/<chapter>-tour.ts` + spec. Each sentence about an outcome is pinned there: change the text and the test together.
- RLHF tour (`data/rlhf-tour.ts`) replays the lab's toy and animates two numbers only: judge training round and push λ
  (`tiltAfter`), because every policy on the path is `tilted(ref, r, λ)`.
- DPO: implicit reward r = β·log(πθ/πref); a larger β keeps the policy closer to the reference. Loss = −log σ(margin).
- Two bridges for first-time readers reuse the labs' data: `dpo/OnePreference` (ch.4 → 5, same pair trains a judge or the
  policy) and `distillation/FeedbackCompare` (ch.6 → 7, one score per answer or feedback per token). Keep them free of formulas.
- DPO toy (`math/dpo.ts`, `data/dpo.ts`): policy ∝ πref·exp(φ·θ), one pair, real gradient. Likelihood displacement must
  _emerge_ from the features (near-twins A/B), never be scripted; step size is rescaled per pair and by β², and the
  caption says so. Length-normalised DPO (Tülu 3, Olmo 3) uses β = 5: not comparable with β = 0.1 of plain DPO.
- GRPO advantage = (r_i − mean(r)) / std(r) **within a group** of samples of the same prompt (Dr. GRPO drops the std), and 0 when all rewards are equal (the ratio would be 0/0): always state that case with the formula.
- RLVR is where the reward comes from, GRPO how to learn from it: Tülu 3 ran RLVR with PPO, GRPO was introduced with a
  learned reward model. Toy (`math/grpo.ts`, `data/rlvr.ts`): checkers are real functions on the text; all 8 seeds of the
  lax checker end with pass > 95% and solved well below it (`grpo.spec.ts`). Population std here, sample std in TRL.
- Distillation: forward KL = KL(teacher‖student) covers, reverse = KL(student‖teacher) concentrates. Cross-entropy on
  sampled text estimates forward KL. Hinton's loss with α is a modern rewriting, not the paper's formula. Toys in
  `math/distill.ts`: reverse-KL fit started at exactly 0 sits on a saddle, so the page only offers left/right starts.
- LoRA: ΔW = (α/r)·B·A, B initialised to 0, so ΔW = 0 at step 0. Trainable params per matrix = r·(d_in + d_out).
  Qwen3-8B shapes in `lora.ts` come from its config.json (8,190,735,360 params, untied embeddings; pinned in tests).
  Memory excludes activations: full FT 12 B/param (16 with fp32 master); adapters 16 B/param (fp32 w+grad+Adam);
  QLoRA = NF4 (4.127 bit with double quant) on block linears only, embeddings/lm_head stay bf16.
- Qwen3 template: the final assistant turn of a _training_ example always carries `<think>\n…\n</think>\n\n`
  (empty for non-thinking samples); `enable_thinking` only changes the _generation prompt_. Llama 3.1 always
  emits a system turn with "Cutting Knowledge Date / Today Date" lines. Both are pinned in `templates.spec.ts`.
- Abliteration: direction r̂ = normalised diff-of-means(harmful, harmless) at a chosen layer; ablation x' = x − r̂r̂ᵀx.
  Educational only: explain the geometry and trade-offs. No runnable recipes for real models. No links to how-to guides,
  tools or modified weights. Toy (`math/abliteration.ts`) = synthetic clouds with planted directions; the toy refuses if
  _either_ planted direction fires. "Single direction" is one paper's finding on 13 models and is contested: say so.
- Merging: τ = θ_ft − θ_base, all models share the base. mergekit `slerp` acts on full weights (≈ linear when nearly
  parallel), `nuslerp` on task vectors; its DARE rescales by L1 norm, not 1/(1−p). Toy (`math/merging.ts`): quadratic
  skills, seed 4; the captions per method/conflict are pinned in `merging.spec.ts`. DARE is not in the lab on purpose.
- Home map: the top row is Tülu 3's recipe, so its preference edge is DPO → `/dpo/`; RLHF is linked from the caption.
- Case study (`data/family.ts`): `hub` = Hub metadata, `docs` = what card/paper says; facts read on 2027-01-01, re-read
  the cards before changing them. Lineage is self-declared; no download counts; the abliterated node has no name or link
  (pinned in `family.spec.ts`; the same goes for `docs/research/`, where such names and links are “omitted on purpose”). The report does not say which teacher Qwen3-8B had.

## Conventions

- Numbers from a paper: add the place, `<Cite id="…" at="Table 21" />`, after checking that the number is there. Docs, source files and model cards carry a `snapshot` (tagged version or commit) in `references.ts`: when a claim is re-checked against a newer version, update both.
- Every `h2`/`h3` of a chapter has an explicit, stable `id` (`headings.spec.ts`); the “On this page” index is built from them.
- Sliders go through `Slider`/`StepControls`: accessible name + `aria-valuetext` with the displayed value, not the internal index. Probabilities are printed with `pct()` from `format.ts`, which never shows a positive value as 0.

- Site text, code, comments and commits in **English**. Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`).
- One branch per major change (`feat/<chapter>`, `chore/…`, `docs/…`), merged into `main` via PR once CI is green.
- Every factual claim on the site gets a `<Cite id="…">`; `references.spec.ts` fails if an id is missing from
  `references.ts`. Prefer primary sources (arXiv abs, tech reports, official blogs, HF model cards).
- Colours are semantic tokens in `src/app.css` (`--c-base`, `--c-instruct`, `--c-chosen`, `--c-rejected`, …): reuse
  them, never hard-code hex in components. Light + dark both supported.
- Prettier: tabs, single quotes, width 100.

## Working agreement

- Workflow per chapter: claims ledger (cheap agent) → build → review by a separate agent that must find the exact
  passage for every claim (not "does it sound right") and cross-check the page against the other chapters, the home
  page and the ledgers → link check → PR.
- Never commit to `main` directly; never force-push `main`. Each branch → `gh pr create` → wait for CI
  (`gh pr checks --watch`). **The agent merges (`gh pr merge --merge`) only if CI is green, there are no conflicts
  and nothing regressed** (full local suite + visual check of existing chapters); otherwise it hands the PR link +
  summary to the user, who reviews and merges. Start the next branch from `main` once the previous PR is merged; if it isn't
  merged yet, branch from the previous branch and say so in the PR body.
- Repo: https://github.com/legentz/llm-base-to-chat-visuals · live: https://legentz.github.io/llm-base-to-chat-visuals/
  (Pages deploys from `main` via `.github/workflows/deploy.yml`).
- Visual check without the Chrome extension: `npx http-server@14.1.1 build -p 4174 -s` then headless Chrome
  `--screenshot`. Headless Chrome won't go below 500px wide, so test 390px mobile through a same-origin wrapper
  (`build/_mobile.html` with a 390px iframe). `vite preview` dies when `build/` is rebuilt under it.
  The same kind of wrapper can drive a lab before the screenshot: set a `.scrub input` value and dispatch `input`,
  click buttons, force light theme with `documentElement.dataset.theme = 'light'`. Delete the wrappers afterwards.

## Traps already hit

- The CSS `font:` shorthand resets `font-variant-ligatures`, so `<|` turns into an arrow in the mono font: set `font-family` and `font-size`.
- `<output>` is a labelable element: inside a wrapping `<label>` it takes the label and the `<input>` after it has no accessible name. Use `for`/`id`.

- Conclusions that outran their sources: a general law drawn from two unrelated studies (LIMA + Tülu 3 → “style is cheap”),
  an author's estimate told as the cause, a fixed gold reward model told as if it were people. State setting and judge first.
- Content errors that passed a "sounds right" review: one paper's finding written as a general rule; a lab's hypothesis
  written as a result; library behaviour that had changed since (TRL docs move fast: re-read them); Qwen3-8B shown as
  the product of SFT → DPO → RLVR (it was distilled from larger Qwen3 models; the home map uses Tülu 3 instead);
  "documented" used for numbers we made up. Name the model/setting, and say "illustrative" for anything hand-written. Papers
  change between versions (R1-Zero AIME: 71.0 in arXiv v1, 77.9 in Nature): check which one you quote.
- Kit 3 uses the `#lib` alias (package.json `imports`), not `$lib`. TS imports need the `.js` extension
  (`'#lib/chapters.js'`); `.svelte` imports don't.
- `resolve()` from `$app/paths` takes paths **without** a leading slash for pathnames (`resolve('references/')`);
  chapter links go through `chapterHref(slug)`. There's no `base` export anymore. The ESLint rule
  `svelte/no-navigation-without-resolve` is off because it can't see through the helpers.
- Illustrative token data (`generations.ts`) uses `tok:p|tok:p*` steps: the splitter ignores `|` inside `<|…|>`,
  and a literal `:` token is written `::0.74`.
- Sampler filters run sequentially on the renormalised survivors (top-k → top-p → min-p), as HF does.
- Prettier reflows long lines in `.svelte` (even splitting `<code>` tags), so scripted string replacement on
  page text silently misses. Edit page prose with the Edit tool against the current file.
- Headless screenshots with a very tall window (≳2000px) of the 390px iframe wrapper render shifted/cropped on the
  left: an artifact, not a layout bug. Check overflow via DOM (`scrollWidth`) or screenshot ≤1300px tall.
- Checking animations headless: several tabs in one Chrome slow each other down and screenshots catch unfinished motion.
  Use one Chrome process (own port and profile) per mode.
- `paths.relative: true` → built HTML uses `./`-relative links, so the same build works at any base path.
- A display formula wider than the prose column scrolls inside `.tex-block`; split it with `\begin{aligned}` instead.
