<script lang="ts">
	import { onMount } from 'svelte';
	import { cubicInOut, linear } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import LossCurve from '#lib/components/LossCurve.svelte';
	import RibbonScene, { type SceneRow } from '#lib/components/RibbonScene.svelte';
	import Term from '#lib/components/Term.svelte';
	import {
		TRAIN_STEPS,
		afterAnswer,
		chanceAt,
		isMarker,
		loss,
		prompt,
		reply,
		scoredAll,
		scoredOwn,
		stopNames,
		tokens
	} from '#lib/data/sft-tour.js';
	import { pct } from '#lib/format.js';
	import type { RenderedToken } from '#lib/templates.js';
	import { isSpecial, showToken } from '#lib/tokens.js';
	import { Player } from '#lib/tour.svelte.js';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'example', title: 'Show, don’t explain' },
		{ id: 'tape', title: 'One long strip of text' },
		{ id: 'guess', title: 'Cover each word and guess' },
		{ id: 'mask', title: 'Mark only its own lines' },
		{ id: 'train', title: 'Every miss is a small nudge' },
		{ id: 'stop', title: 'It learns to stop' },
		{ id: 'use', title: 'Leave the last line empty' },
		{ id: 'loop', title: 'A very good imitator' }
	] as const;
	type Id = (typeof steps)[number]['id'];

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	const player = new Player();
	const t = new Tween(0, { easing: cubicInOut });
	/** Position of the sweep that reveals the guesses one by one. */
	const sweep = new Tween(0, { easing: linear });
	let said = $state(0);
	const LAST = tokens.findLastIndex((x) => x.text === '<|im_end|>');
	const WORD = tokens.findLastIndex((x) => x.text.trim() === 'Paris');
	let picked = $state(WORD);

	const s = $derived(Math.round(t.current));
	const chance = $derived(chanceAt(s));
	const mask = $derived(index >= 3 ? scoredOwn : scoredAll);
	const heat = $derived(index >= 2 && id !== 'use');
	const strip: (RenderedToken & { i: number })[] = $derived(
		(id === 'use' ? [...prompt, ...reply.slice(0, said)] : tokens).map((x, i) => ({ ...x, i }))
	);
	/** One block per message: a message starts at its start marker. */
	const turns = $derived.by(() => {
		const out: { role: string; items: typeof strip }[] = [];
		for (const x of strip) {
			if (x.text === '<|im_start|>' || !out.length) out.push({ role: '', items: [] });
			const turn = out.at(-1)!;
			if (turn.items.length === 1) turn.role = x.text;
			turn.items.push(x);
		}
		return out;
	});
	const rows: SceneRow[] = $derived(
		stopNames.map((name, i) => ({
			id: String(i),
			name,
			mark: i === 0 && index >= 5 ? 'won' : undefined,
			color: i === 0 ? 'var(--c-chosen)' : undefined
		}))
	);
	const nScored = $derived(mask.filter(Boolean).length);
	const color = (p: number) => {
		const h = Math.min(1, -Math.log(Math.max(p, 1e-9)) / 5.3);
		return `color-mix(in srgb, var(--c-rejected) ${Math.round(h * 100)}%, var(--c-chosen))`;
	};

	function enter(i: number) {
		const step = steps[i].id;
		picked = step === 'stop' ? LAST : WORD;
		said = 0;
		player.play(async (alive) => {
			sweep.set(step === 'guess' ? 0 : tokens.length, { duration: 0 });
			if (step === 'train') {
				await t.set(0, { duration: 0 });
				await player.wait(700);
				if (alive()) await player.slide(t, 0, TRAIN_STEPS, 6000);
			} else if (step === 'stop') {
				await t.set(0, { duration: 0 });
				await player.wait(1200);
				if (alive()) await player.slide(t, 0, TRAIN_STEPS, 4500);
			} else {
				await t.set(i > 4 ? TRAIN_STEPS : 0, { duration: 0 });
				if (step === 'guess') await player.slide(sweep, 0, tokens.length, 3600);
				if (step === 'use') {
					await player.wait(900);
					for (let k = 1; k <= reply.length && alive(); k++) {
						said = k;
						await player.wait(380);
					}
				}
			}
		});
	}
	onMount(() => {
		enter(0);
		return () => player.stop();
	});

	const pc = (v: number) => pct(v, 0);
	const name = (x: string) => showToken(x).trim() || 'space';
</script>

<GuidedTour {steps} bind:index name="Guided tour of supervised fine-tuning" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'example'}
			<p>
				The base model of chapter 1 knew the capital of France, but did not simply reply. How do we
				teach it to? <strong>We show it conversations that go well.</strong>
			</p>
			<p>
				This is one: an instruction, a question, and the reply we would like. A person wrote it, or
				another model did. Recipes use anything from a thousand of them <Cite id="lima" /> to far more.
			</p>
		{:else if step === 'tape'}
			<p>
				A model cannot see speech bubbles. It only reads a strip of tokens. So <strong
					>special markers say who speaks</strong
				>, and where each turn ends.
			</p>
			<p>
				The recipe for adding them is called a <strong>chat template</strong>. This is Qwen3's <Cite
					id="qwen3-8b-tokenizer"
				/>: its empty <code>&lt;think&gt;</code> pair is a slot for reasoning, not used here. Other families,
				such as Llama, have their own markers.
			</p>
		{:else if step === 'guess'}
			<p>
				Now the old game of chapter 1. Walk along the strip, cover the next token, and ask: how
				likely did you think it was?
			</p>
			<p>
				<strong>Red means surprised, green means expected.</strong> The markers are the reddest: we assume
				that this model has hardly ever met them.
			</p>
			{@render replay()}
			<p class="small">Click a token to see its number.</p>
		{:else if step === 'mask'}
			<p>
				We want an assistant, not something that writes our questions for us. So <strong
					>only the assistant's part is scored</strong
				>: {nScored} tokens out of {tokens.length}, from the empty think pair to the closing marker.
			</p>
			<p>
				The grey part is still read, or the reply would make no sense. It just earns no marks. That
				is a choice: some tools score everything by default <Cite id="trl-sft" />.
			</p>
		{:else if step === 'train'}
			<p>
				Each scored token pulls the model a little: <strong
					>next time, find this one more likely</strong
				>. Repeat, and red turns to green. The curve is the average surprise.
			</p>
			<p>Nothing new under the hood: it is the same training as before, on different text.</p>
			{@render replay()}
			<Fold label="Show the calculation">
				<p class="small">
					The surprise of a token is −log of its chance. For “{name(tokens[picked].text)}”:
				</p>
				<p class="calc">
					−log(<Term name="chance now" value={pct(chance[picked])} />) =
					<b>{(-Math.log(chance[picked])).toFixed(2)}</b>
				</p>
				<p class="small">
					Averaged over the {nScored} scored tokens: <b>{loss[s].toFixed(2)}</b>. Click another
					token to see its own.
				</p>
			</Fold>
		{:else if step === 'stop'}
			<p>
				Look at the last scored token, <code>&lt;|im_end|&gt;</code>. It says “my turn is over”. At
				the start the model gives it {pc(afterAnswer(0)[0])}: it would rather go on.
			</p>
			<p>
				After training it gives {pc(afterAnswer(TRAIN_STEPS)[0])}.
				<strong>That one token ends the endless talking</strong> of chapter 1, as long as the program
				that runs the model stops there.
			</p>
			{@render replay()}
		{:else if step === 'use'}
			<p>
				Time to use it. Send the same strip, but stop where the reply should begin. <strong
					>The model does what it always does: it continues.</strong
				>
			</p>
			<p>
				Only now the likely continuation is an answer, followed by the stop marker. A chat is a
				document with the last line left empty.
			</p>
			{@render replay()}
		{:else}
			<p>
				Good conversations in, next-token training as before. That is <strong
					>supervised fine-tuning</strong
				>, SFT. Scoring only the assistant's lines is a common choice, not part of the definition.
			</p>
			<p>
				It copies what it is shown, mistakes included. It never hears that one answer is better than
				another. That is what chapter 4 adds.
			</p>
			<p>In the lab, try Llama's template, a reasoning example, and scoring everything.</p>
			<div class="actions"><button class="btn nudge" onclick={onlab}>Open the lab</button></div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<div class="strip" class:flat={index > 0}>
			{#each turns as turn, k (k)}
				<div class="turn {turn.role}">
					<span class="who">{turn.role}</span>
					<p>
						{#each turn.items as x (x.i)}{#if index > 0 || !isMarker(x)}{@const on =
									heat && mask[x.i] && x.i < sweep.current}<button
									class="tok"
									class:marker={isSpecial(x.text)}
									class:soft={isMarker(x) && !isSpecial(x.text)}
									class:off={index >= 3 && id !== 'use' && !mask[x.i]}
									class:sel={heat && x.i === picked}
									class:now={id === 'guess' && Math.floor(sweep.current) === x.i}
									class:fresh={id === 'use' && x.i >= prompt.length}
									class:hot={on}
									style:--heat={on ? color(chance[x.i]) : 'transparent'}
									disabled={!heat || !mask[x.i]}
									onclick={() => (picked = x.i)}>{showToken(x.text)}</button
								>{/if}{/each}
						{#if id === 'use' && k === turns.length - 1 && said < reply.length}<span
								class="caret"
								aria-hidden="true"
							></span>{/if}
					</p>
				</div>
			{/each}
			<p class="pick" class:show={heat}>
				“{name(tokens[picked].text)}”: {mask[picked]
					? `the model gave it ${pc(chance[picked])}`
					: 'read, but not scored'}
			</p>
		</div>
		<div class="below">
			<RibbonScene
				model={{ name: 'Model', color: s > 0 ? 'var(--c-instruct)' : 'var(--c-base)' }}
				{rows}
				p={afterAnswer(s)}
				heads={['Model', 'After “Paris.” comes…']}
				label="The model and the chances of what follows the answer"
				litModel={id === 'train' || id === 'stop' || id === 'loop'}
				litRows={id === 'stop' || id === 'loop'}
				badges={false}
				mono
				rowH={34}
				clickable={false}
			/>
			<div class="chart" class:off={index < 4}>
				<LossCurve
					series={[{ name: 'average surprise', color: 'var(--c-instruct)', values: loss }]}
					step={s}
					yLabel="surprise"
					xLabel="training steps on this example"
					height={230}
					format={(v) => v.toFixed(2)}
				/>
			</div>
		</div>
		<p class="illustrative">
			The template is the published one; tokens are split word by word for clarity. Chances and
			curves are synthetic, not measured on a model. “↵” is a new line.
		</p>
	{/snippet}
</GuidedTour>

{#snippet replay()}
	<div class="actions">
		<button class="btn" disabled={player.moving} onclick={() => enter(index)}>↻ Play again</button>
	</div>
{/snippet}

<style>
	.strip {
		display: grid;
		gap: 8px;
		min-height: 232px;
		align-content: start;
	}
	.turn {
		--c: var(--c-ref);
		display: grid;
		grid-template-columns: 74px 1fr;
		gap: 10px;
		align-items: start;
		padding: 8px 12px;
		border-left: 4px solid var(--c);
		border-radius: 8px;
		background: var(--surface-2);
	}
	.turn.user {
		--c: var(--c-base);
	}
	.turn.assistant {
		--c: var(--c-instruct);
	}
	.who {
		font-size: 12.5px;
		font-weight: 600;
		color: var(--c);
		line-height: 26px;
	}
	.turn p {
		margin: 0;
		line-height: 26px;
	}
	.tok {
		padding: 1px 0;
		border: 0;
		border-bottom: 2px solid transparent;
		background: color-mix(in srgb, var(--heat) 42%, transparent);
		font-size: 15px;
		line-height: 1.35;
		white-space: pre;
		cursor: default;
		color: var(--ink);
		transition:
			background 0.25s,
			opacity 0.5s;
	}
	.flat .tok {
		margin: 0 1px;
		padding: 1px 3px;
		border-radius: 4px;
		font-family: var(--mono);
		font-size: 13px;
	}
	.tok:not(:disabled) {
		cursor: pointer;
	}
	.tok.marker {
		box-shadow: inset 0 0 0 1px var(--c-ref);
		color: var(--c-ref);
		animation: pop 0.5s both;
	}
	.tok.hot {
		color: var(--ink);
	}
	.tok.soft {
		color: var(--ink-2);
		animation: pop 0.5s both;
	}
	.tok.off {
		opacity: 0.38;
	}
	.tok.sel {
		border-bottom-color: var(--ink);
	}
	.tok.now {
		outline: 2px solid var(--ink);
	}
	.tok.fresh {
		background: color-mix(in srgb, var(--c-instruct) 26%, transparent);
	}
	.pick {
		margin: 0;
		font-size: 13.5px;
		color: var(--ink-2);
		opacity: 0;
		transition: opacity 0.4s;
	}
	.pick.show {
		opacity: 1;
	}
	.caret {
		display: inline-block;
		width: 2px;
		height: 1.1em;
		vertical-align: -0.2em;
		background: var(--ink);
		animation: blink 1s steps(2) infinite;
	}
	.below {
		display: grid;
		grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
		gap: 18px;
		margin-top: 12px;
		align-items: start;
	}
	.chart {
		transition: opacity 0.5s;
	}
	.chart.off {
		opacity: 0.1;
	}
	@keyframes pop {
		from {
			opacity: 0;
			transform: scale(0.6);
		}
	}
	@keyframes blink {
		50% {
			opacity: 0;
		}
	}
	@media (max-width: 640px) {
		.turn {
			grid-template-columns: 1fr;
			gap: 0;
		}
		.below {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tok,
		.caret {
			animation: none !important;
			transition: none;
		}
	}
</style>
