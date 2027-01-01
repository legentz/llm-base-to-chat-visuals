import { describe, expect, it } from 'vitest';
import { attempts, checkers, solved } from '#lib/data/rlvr.js';
import { groupAdvantages, groupWeight, grpoUpdate, mean, std, trainGrpo } from './grpo.js';

describe('group advantages', () => {
	it('are zero-mean, and unit-variance with the std', () => {
		const r = [1, 0, 0, 1, 0, 0, 0, 0];
		const a = groupAdvantages(r);
		expect(mean(a)).toBeCloseTo(0, 12);
		expect(std(a)).toBeCloseTo(1, 12);
		expect(groupAdvantages(r, 'mean')).toEqual(r.map((x) => x - 0.25));
	});
	it('all right or all wrong: no signal', () => {
		for (const n of ['std', 'mean'] as const)
			for (const v of [0, 1]) expect(groupAdvantages([v, v, v, v], n)).toEqual([0, 0, 0, 0]);
	});
	it('groupWeight is the mean |advantage| at that pass rate', () => {
		for (const k of [1, 2, 5, 7])
			for (const n of ['std', 'mean'] as const) {
				const r = Array.from({ length: 8 }, (_, i) => (i < k ? 1 : 0));
				expect(mean(groupAdvantages(r, n).map(Math.abs))).toBeCloseTo(groupWeight(k / 8, n), 12);
			}
	});
	it('dividing by the std boosts very easy and very hard questions relative to p = 1/2', () => {
		const rel = (n: 'std' | 'mean') => groupWeight(1 / 8, n) / groupWeight(1 / 2, n);
		expect(rel('std')).toBeGreaterThan(1.4 * rel('mean'));
	});
});

describe('update', () => {
	it('raises sampled answers with positive advantage and keeps a distribution', () => {
		const pi = [0.2, 0.5, 0.3];
		const next = grpoUpdate(pi, { samples: [0, 1], rewards: [1, 0], advantages: [1, -1] }, 0.5);
		expect(next.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
		expect(next[0]).toBeGreaterThan(pi[0]);
		expect(next[1]).toBeLessThan(pi[1]);
	});
	it('a group without signal leaves the policy unchanged', () => {
		const pi = [0.2, 0.5, 0.3];
		const next = grpoUpdate(pi, { samples: [1, 2], rewards: [0, 0], advantages: [0, 0] }, 0.5);
		next.forEach((p, i) => expect(p).toBeCloseTo(pi[i], 12));
	});
});

describe('chapter 6 showcase', () => {
	const ref = attempts.map((a) => a.ref);
	const run = (c: 'strict' | 'lax', seed: number) =>
		trainGrpo(
			ref,
			attempts.map((a) => checkers[c](a.text)),
			{ steps: 80, groupSize: 8, eta: 0.6, seed }
		);
	const right = (pi: number[]) => pi.reduce((a, p, i) => a + (solved[attempts[i].id] ? p : 0), 0);

	it('starting probabilities sum to 1 and the checkers disagree where intended', () => {
		expect(ref.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
		expect(attempts.map((a) => checkers.strict(a.text))).toEqual([1, 0, 0, 0, 0]);
		expect(attempts.map((a) => checkers.lax(a.text))).toEqual([1, 0, 0, 1, 1]);
	});
	it('strict checker: the worked solution takes over, for every seed the page offers', () => {
		for (let s = 1; s <= 8; s++) expect(run('strict', s).pi[80][0]).toBeGreaterThan(0.9);
	});
	it('lax checker: everything passes, yet many answers never commit to 408', () => {
		for (let s = 1; s <= 8; s++) {
			const end = run('lax', s).pi[80];
			const pass = end[0] + end[3] + end[4];
			expect(pass).toBeGreaterThan(0.95);
			expect(right(end)).toBeLessThan(pass);
		}
	});
});
