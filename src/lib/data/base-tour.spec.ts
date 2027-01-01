import { describe, expect, it } from 'vitest';
import { ROWS, chances, traces, written } from './base-tour.js';

const top = (id: keyof typeof traces, n: number) => {
	const p = chances(traces[id], n);
	const i = p.indexOf(Math.max(...p));
	return { token: traces[id].steps[n].cands[i].token, p: p[i], p0: p };
};
const text = (id: keyof typeof traces) => written(traces[id], 99).join('');

describe('guided tour of chapter 1: what the text says is what the traces show', () => {
	it('chances always add up to 1 and fit the rows', () => {
		for (const g of Object.values(traces))
			g.steps.forEach((_, n) => {
				expect(chances(g, n)).toHaveLength(ROWS);
				expect(chances(g, n).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
			});
	});
	it('plain question: “ What” is the favourite, “ Paris” is possible but unlikely', () => {
		expect(top('base', 0).token).toBe(' What');
		const paris = traces.base.steps[0].cands.findIndex((c) => c.token === ' Paris');
		expect(chances(traces.base, 0)[paris]).toBeGreaterThan(0.05);
		expect(chances(traces.base, 0)[paris]).toBeLessThan(0.1);
	});
	it('temperature: low mostly picks the favourite, high evens things out', () => {
		expect(chances(traces.base, 0, 0.1)[0]).toBeGreaterThan(0.7);
		const hot = chances(traces.base, 0, 2);
		expect(hot[0]).toBeLessThan(chances(traces.base, 0)[0]);
		expect(Math.min(...hot.filter(Boolean))).toBeGreaterThan(
			Math.min(...chances(traces.base, 0).filter(Boolean))
		);
	});
	it('the base model goes on with more questions, then an answer key', () => {
		expect(
			text('base').startsWith(' What is the capital of Germany? What is the capital of Italy?')
		).toBe(true);
		// The trace ends with an answer key, and the text says so.
		expect(text('base')).toMatch(/Answer: Paris, Berlin, Rome\n$/);
	});
	it('as a quiz page it answers Paris, then writes the next questions, and hits the limit', () => {
		expect(top('quiz', 0).token).toBe(' Paris');
		expect(top('quiz', 0).p).toBeGreaterThan(0.7);
		expect(text('quiz')).toContain('Q: What is the capital of Germany?\nA: Berlin');
		expect(traces.quiz.stop.kind).toBe('max_new_tokens');
		expect(traces.base.stop.kind).toBe('max_new_tokens');
	});
	it('the chat model answers in one sentence and picks the stop token, its favourite there', () => {
		const last = traces.chat.steps.length - 1;
		expect(text('chat')).toBe('The capital of France is **Paris**.<|im_end|>');
		expect(top('chat', last).token).toBe('<|im_end|>');
		expect(traces.chat.stop.kind).toBe('eos');
	});
});
