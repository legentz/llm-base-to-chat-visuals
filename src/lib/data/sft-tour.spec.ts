import { describe, expect, it } from 'vitest';
import { probes } from './sft.js';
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
} from './sft-tour.js';

describe('guided tour of SFT: what the text says is what the lab shows', () => {
	it('without its markers the example is the conversation people wrote', () => {
		const words = tokens.filter((t) => !isMarker(t)).map((t) => t.text);
		expect(words.join('')).toBe(
			'You are a helpful assistant.What is the capital of France?The capital of France is Paris.'
		);
	});
	it('only the assistant turn is scored, a minority of the 40 tokens', () => {
		expect(tokens).toHaveLength(40);
		expect(scoredAll.filter(Boolean)).toHaveLength(39);
		const own = scoredOwn.filter(Boolean).length;
		expect(own).toBeLessThan(tokens.length / 2);
		tokens.forEach((t, i) => scoredOwn[i] && expect(t.role).toBe('assistant'));
	});
	it('the stop token is scored too, and starts among the most surprising ones', () => {
		const i = tokens.findLastIndex((t) => t.text === '<|im_end|>');
		expect(scoredOwn[i]).toBe(true);
		expect(chanceAt(0)[i]).toBeLessThan(0.02);
		for (const s of [0, 90, TRAIN_STEPS]) expect(chanceAt(s)[i]).toBe(afterAnswer(s)[0]);
	});
	it('at the start the markers in angle brackets are the most surprising tokens', () => {
		const p = chanceAt(0);
		const angle = (t: string) => /^<.+>$/.test(t);
		const of = (want: boolean) =>
			p.filter((_, i) => scoredAll[i] && angle(tokens[i].text) === want);
		expect(Math.max(...of(true))).toBeLessThan(Math.min(...of(false)));
	});
	it('every scored token ends up expected', () => {
		chanceAt(TRAIN_STEPS).forEach((p, i) => scoredOwn[i] && expect(p).toBeGreaterThan(0.8));
	});
	it('the loss falls at every step', () => {
		loss.slice(1).forEach((l, i) => expect(l).toBeLessThan(loss[i]));
	});
	it('after “Paris.” stopping goes from almost never to almost always', () => {
		expect(stopNames).toHaveLength(probes('chatml')[1].tokens.length);
		expect(afterAnswer(0)[0]).toBeLessThan(0.01);
		expect(afterAnswer(TRAIN_STEPS)[0]).toBeGreaterThan(0.8);
	});
	it('prompt + reply is the training example', () => {
		expect(reply.map((t) => t.text).join('')).toBe('The capital of France is Paris.<|im_end|>');
		expect(prompt.at(-4)!.text).toBe('<think>');
		const words = (ts: typeof tokens) =>
			ts
				.map((t) => t.text)
				.join('')
				.replace(/\s/g, '');
		expect(words([...prompt, ...reply])).toBe(words(tokens));
	});
});
