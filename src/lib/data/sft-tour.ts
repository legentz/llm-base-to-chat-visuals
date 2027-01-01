/**
 * Guided tour of chapter 2: the lab's example and its synthetic learning curves (`sft.ts`), in
 * Qwen3's format. What the tour says about them is pinned in `sft-tour.spec.ts`.
 */
import { conversation, probes, targetFor, TRAIN_STEPS } from './sft.js';
import {
	interpolateDistribution,
	interpolateTokenProb,
	maskedNLL,
	progress
} from '#lib/math/sft.js';
import { renderChat, type Message } from '#lib/templates.js';
import { isSpecial } from '#lib/tokens.js';

const plain: Message[] = conversation.map(({ role, content }) => ({ role, content }));
/** One training example, as the model reads it (an example without a reasoning trace). */
export const tokens = renderChat(plain, {
	template: 'chatml',
	addGenerationPrompt: false,
	enableThinking: false
});
/** What the model receives when someone really asks: the same, up to the assistant's turn. */
export const prompt = renderChat(plain, {
	template: 'chatml',
	addGenerationPrompt: true,
	enableThinking: false
});
/** The reply the trained model is shown writing: the demonstration, up to its stop token. */
const own = tokens.filter((t) => t.role === 'assistant');
export const reply = own.slice(own.findLastIndex((t) => t.text === '\n\n') + 1);

/** Role names, special tokens and line breaks: the wrapping, as opposed to what people wrote. */
export const isMarker = (t: (typeof tokens)[number]) =>
	isSpecial(t.text) || t.role === 'template' || /^\n+$/.test(t.text);

const targets = tokens.map(targetFor);
/** The first token has nothing before it, so it is never predicted. */
export const scoredAll = tokens.map((_, i) => i > 0);
export const scoredOwn = tokens.map((t, i) => i > 0 && !!t.trainable);
const stop = probes('chatml').find((p) => p.id === 'stop')!;
export const stopNames = ['<|im_end|>', '·It', '↵↵', '·The', '<|endoftext|>', 'anything else'];
/** What may come after “Paris.”, with the lab's pace for this probe. */
export const afterAnswer = (step: number) =>
	interpolateDistribution(stop.p0, stop.p1, progress(step, 110));
const STOP = tokens.findLastIndex((t) => t.text === '<|im_end|>');
/**
 * Chance the model gives to each right token after `step` training steps. The stop token follows the
 * same curve as `afterAnswer`, so the strip and the ribbons never show two numbers for one event.
 */
export const chanceAt = (step: number) =>
	targets.map((t, i) =>
		i === STOP ? afterAnswer(step)[0] : interpolateTokenProb(t.p0, t.p1, progress(step, t.tau))
	);
export const loss = Array.from({ length: TRAIN_STEPS + 1 }, (_, s) =>
	maskedNLL(chanceAt(s), scoredOwn)
);

export { TRAIN_STEPS };
