<script lang="ts">
	import { onMount } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { Tween } from 'svelte/motion';
	import Cite from '#lib/components/Cite.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import GuidedTour from '#lib/components/GuidedTour.svelte';
	import RibbonScene, { type SceneRow } from '#lib/components/RibbonScene.svelte';
	import Slider from '#lib/components/Slider.svelte';
	import Term from '#lib/components/Term.svelte';
	import { ROWS, chances, question, traces, written, type TraceId } from '#lib/data/base-tour.js';
	import { pct } from '#lib/format.js';
	import { isSpecial, showToken } from '#lib/tokens.js';
	import { Player } from '#lib/tour.svelte.js';

	let { onlab }: { onlab: () => void } = $props();

	const steps = [
		{ id: 'next', title: 'One piece at a time' },
		{ id: 'dial', title: 'Bold or cautious' },
		{ id: 'goon', title: "It doesn't reply. It goes on" },
		{ id: 'dress', title: 'Dress it up as a quiz' },
		{ id: 'endless', title: "It doesn't hang up" },
		{ id: 'chat', title: 'The chat model stops' },
		{ id: 'loop', title: 'What has to be taught' }
	] as const;
	type Id = (typeof steps)[number]['id'];
	const TRACE: Record<Id, TraceId> = {
		next: 'base',
		dial: 'base',
		goon: 'base',
		dress: 'quiz',
		endless: 'quiz',
		chat: 'chat',
		loop: 'chat'
	};

	let index = $state(0);
	const id: Id = $derived(steps[index].id);
	const gen = $derived(traces[TRACE[id]]);
	const player = new Player();
	/** Tokens written so far. */
	let n = $state(0);
	/** True between choosing a token and writing it down. */
	let picking = $state(false);
	/** Keep showing the choice that produced the last token. */
	let hold = $state(false);
	let temperature = $state(1);
	const p = new Tween(chances(traces.base, 0), { easing: cubicOut });

	const len = $derived(gen.steps.length);
	const at = $derived(gen.steps[Math.min(hold ? n - 1 : n, len - 1)]);
	const done = $derived(n >= len);
	const out = $derived(written(gen, n));
	const rows: SceneRow[] = $derived(
		Array.from({ length: ROWS }, (_, i) => ({
			id: String(i),
			name: at.cands[i] ? showToken(at.cands[i].token).replace(/^ /, '·') : '',
			mark: (picking || hold || done) && i === at.pick ? 'won' : undefined
		}))
	);

	async function write(count: number, pace: (k: number) => number, alive: () => boolean) {
		for (let k = 0; k < count && n < len; k++) {
			await player.wait(pace(k) * 0.55);
			if (!alive()) return;
			picking = true;
			await player.wait(pace(k) * 0.45);
			if (!alive()) return;
			n += 1;
			picking = false;
			if (n < len)
				await p.set(chances(gen, n), { duration: player.ms(Math.min(260, pace(k) / 2)) });
		}
	}
	const quicken = (k: number) => Math.max(170, 950 - 150 * k);

	function enter(i: number) {
		const step = steps[i].id;
		const g = traces[TRACE[step]];
		temperature = 1;
		picking = false;
		hold = false;
		player.play(async (alive) => {
			n = step === 'endless' ? 1 : step === 'loop' ? g.steps.length : 0;
			await p.set(chances(g, n), { duration: 0 });
			if (step === 'goon' || step === 'endless' || step === 'chat') {
				await player.wait(500);
				await write(g.steps.length, quicken, alive);
			}
			if (step === 'dress') {
				await player.wait(1500);
				if (alive()) {
					hold = true;
					n = 1;
				}
			}
		});
	}
	function one() {
		player.play((alive) => write(1, () => 800, alive));
	}
	function turn() {
		player.stop();
		p.set(chances(gen, 0, temperature), { duration: 0 });
	}
	onMount(() => {
		enter(0);
		return () => player.stop();
	});

	const pc = (v: number) => `${Math.round(100 * v)}%`;
	const paris = (t: TraceId) =>
		chances(traces[t], 0)[traces[t].steps[0].cands.findIndex((c) => c.token === ' Paris')];
	const stopShare = chances(traces.chat, traces.chat.steps.length - 1)[0];
</script>

<GuidedTour {steps} bind:index name="Guided tour of base and chat models" onenter={enter}>
	{#snippet card(step)}
		{#if step === 'next'}
			<p>
				A language model does one thing: it reads a text and says what may come next. Each ribbon is
				a candidate, <strong>and the wider it is, the more likely</strong>.
			</p>
			<p>
				This one is a <strong>base model</strong>. It was trained to continue huge amounts of text:
				web pages, code, books. We typed a question.
			</p>
			<div class="actions">
				<button class="btn nudge" disabled={player.moving || done} onclick={one}
					>Write the next piece</button
				>
			</div>
			<p class="small">The pieces are called tokens: a word, part of one, or a symbol.</p>
		{:else if step === 'dial'}
			<p>
				Which candidate gets written? One is drawn at random, by its chances. A dial called <strong
					>temperature</strong
				> changes those chances.
			</p>
			<div oninput={turn}>
				<Slider
					label="Temperature"
					bind:value={temperature}
					min={0.1}
					max={2}
					step={0.1}
					format={(v) => v.toFixed(1)}
				/>
			</div>
			<p>
				Low: mostly the favourite. High: the outsiders get a better chance. The model itself has not
				changed at all.
			</p>
			<Fold label="Show the calculation">
				<p class="small">
					Each chance is raised to the power 1 / temperature, then all are rescaled to add up to
					100%:
				</p>
				<p class="calc">
					<Term name="at 1.0" value={pct(chances(traces.base, 0)[0])} />^(1 / <Term
						name="dial"
						value={temperature.toFixed(1)}
					/>) → <b>{pct(p.current[0])}</b>
				</p>
			</Fold>
		{:else if step === 'goon'}
			<p>
				Let it write. It was asked for the capital of France. It writes <strong
					>more questions</strong
				>, and then an answer key, like a quiz sheet.
			</p>
			<p>
				It is not being difficult. To this model your question is the first line of some page, and
				on many pages more lines like it would follow. It is trained to continue, not to help <Cite
					id="instructgpt"
				/>.
			</p>
			{@render replay()}
		{:else if step === 'dress'}
			<p>
				Same model, same question, written like a quiz page: <code>Q:</code> and then
				<code>A:</code>. Now the likely next word is an answer.
			</p>
			<p>
				Paris jumps from {pc(paris('base'))} to {pc(paris('quiz'))}.
				<strong>For this question, it had the answer all along</strong>. What was missing was the
				habit of giving it.
			</p>
			{@render replay()}
		{:else if step === 'endless'}
			<p>
				Keep watching. After the answer it writes the next question, and answers that too, then
				another.
			</p>
			<p>
				Nothing tells it that its turn is over. <strong
					>It knows how a document ends, not a turn</strong
				>. Here we cut it off after {traces.quiz.steps.length} tokens.
			</p>
			{@render replay()}
		{:else if step === 'chat'}
			<p>
				Now a <strong>chat model</strong>: the same kind of model after more training. Your question
				reaches it between markers that say who is speaking. The empty <code>&lt;think&gt;</code> pair
				is a slot for reasoning, not used here.
			</p>
			<p>
				It answers. Then look at the last choice: with {pc(stopShare)}, the favourite is a special
				token that means <strong>“I'm done”</strong>. It picks it, and stops.
			</p>
			{@render replay()}
		{:else}
			<p>
				Here the base model had the knowledge. What it lacked was the behaviour: see a question as a
				question, answer it, stop. One study found much the same more widely <Cite id="urial" />,
				later recipes complicate the picture <Cite id="tulu3" />; chapter 2 returns to it.
			</p>
			<p>
				Later chapters add the rest: which of two good answers people prefer, and how to get better
				at problems that can be checked. <strong>The first step is to show it examples.</strong>
			</p>
			<p>In the lab, step through both models side by side and try the other sampler settings.</p>
			<div class="actions"><button class="btn nudge" onclick={onlab}>Open the lab</button></div>
		{/if}
	{/snippet}

	{#snippet scene()}
		<div class="page" class:chat={TRACE[id] === 'chat'}>
			<p class="eyebrow">
				{TRACE[id] === 'chat' ? 'What the chat model sees' : 'The page so far'}
			</p>
			<p class="text">
				{#if TRACE[id] === 'chat'}
					{#each gen.input as tk, i (i)}{#if isSpecial(tk)}<span class="tag">{tk}</span>{:else}<span
								class="given">{tk.replaceAll('\n', ' ')}</span
							>{/if}{/each}
				{:else}
					<span class="given">{TRACE[id] === 'quiz' ? `Q: ${question}\nA:` : question}</span>
				{/if}{#each out as tk, i (i)}{#if isSpecial(tk)}<span class="tag stop">{tk}</span
						>{:else}<span class="new" class:last={i === out.length - 1}>{tk}</span
						>{/if}{/each}{#if !done}<span class="caret" aria-hidden="true"></span>{/if}
			</p>
			<p class="end">
				{#if done}{gen.stop.kind === 'eos'
						? 'Stopped by itself.'
						: '✂ Cut off: it would have gone on.'}{/if}
			</p>
		</div>
		<RibbonScene
			model={TRACE[id] === 'chat'
				? { name: 'Chat model', short: 'Chat', color: 'var(--c-instruct)' }
				: { name: 'Base model', short: 'Base', color: 'var(--c-base)' }}
			{rows}
			p={p.current}
			heads={['Model', 'What may come next']}
			label="The model and the chances of the next token"
			badges={false}
			mono
			rowH={37}
			split={[0.3, 0.72]}
			clickable={false}
		/>
		<p class="illustrative">
			Hand-written traces that show typical behaviour, not recorded outputs. Only the top candidates
			are listed, and they are made to add up to 100%. “·” is a space, “↵” a new line.
		</p>
	{/snippet}
</GuidedTour>

{#snippet replay()}
	<div class="actions">
		<button class="btn" disabled={player.moving} onclick={() => enter(index)}>↻ Play again</button>
	</div>
{/snippet}

<style>
	.page {
		padding: 10px 14px 8px;
		margin-bottom: 12px;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--surface-2);
		min-height: 190px;
		display: flex;
		flex-direction: column;
	}
	.page p {
		margin: 0;
	}
	.eyebrow {
		font-size: 11px;
	}
	.text {
		flex: 1;
		margin-top: 4px !important;
		font-size: 16px;
		line-height: 1.6;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.given {
		font-weight: 600;
	}
	.new {
		padding: 1px 0;
		background: color-mix(in srgb, var(--c-base) 22%, transparent);
	}
	.chat .new {
		background: color-mix(in srgb, var(--c-instruct) 20%, transparent);
	}
	.new.last {
		background: color-mix(in srgb, var(--c-base) 55%, transparent);
	}
	.chat .new.last {
		background: color-mix(in srgb, var(--c-instruct) 50%, transparent);
	}
	.tag {
		margin: 0 3px;
		padding: 1px 5px;
		border-radius: 5px;
		background: var(--surface);
		font-family: var(--mono);
		font-size: 12px;
		color: var(--ink-2);
	}
	.tag.stop {
		background: var(--c-chosen);
		color: var(--surface);
		font-weight: 700;
	}
	.caret {
		display: inline-block;
		width: 2px;
		height: 1.1em;
		vertical-align: -0.2em;
		background: var(--ink);
		animation: blink 1s steps(2) infinite;
	}
	.end {
		min-height: 1.5em;
		font-size: 13px;
		font-weight: 600;
		color: var(--ink-2);
	}
	@keyframes blink {
		50% {
			opacity: 0;
		}
	}
	@media (max-width: 640px) {
		.page {
			min-height: 236px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.caret {
			animation: none;
		}
	}
</style>
