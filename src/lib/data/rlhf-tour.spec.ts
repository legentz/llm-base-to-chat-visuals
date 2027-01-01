import { describe, expect, it } from 'vitest';
import { candidates } from './rlhf.js';
import {
	COMPARISONS,
	DEFAULT_LEASH,
	JUDGE_ROUNDS,
	PAIR,
	PUSH_FAR,
	PUSH_GOOD,
	UPDATES,
	finalScores,
	indexOf,
	judgeScores,
	leashes,
	outcome,
	people,
	policyAt,
	pushAfter,
	ref,
	wouldPrefer
} from './rlhf-tour.js';
import { optimisePolicy, sampleComparisons } from '#lib/math/rlhf.js';

const [A, B, C, D, E, F, G, H] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(indexOf);
const best = (v: number[]) => v.indexOf(Math.max(...v));

describe('guided tour: what the text says is what the toy does', () => {
	it('the animated policy is the one the lab trains, update by update', () => {
		for (const { beta } of leashes) {
			const lab = optimisePolicy(ref, finalScores, beta, UPDATES, 0.05);
			for (const t of [0, 30, UPDATES])
				policyAt(pushAfter(beta, t)).forEach((p, i) => expect(p).toBeCloseTo(lab[t][i], 8));
		}
	});
	it('people usually, not always, pick the short correct answer', () => {
		const p = wouldPrefer(indexOf(PAIR[0]), indexOf(PAIR[1]));
		expect(p).toBeGreaterThan(0.8);
		expect(p).toBeLessThan(0.95);
	});
	it('the judge starts from equal scores and ends by liking C, disliking D and putting H first', () => {
		judgeScores(0).forEach((s) => expect(s).toBeCloseTo(0, 12));
		const s = judgeScores(JUDGE_ROUNDS);
		expect(best(s)).toBe(H);
		expect(s[C]).toBeGreaterThan(1);
		expect(s.indexOf(Math.min(...s))).toBe(D);
		expect(best(people)).toBe(C);
		expect(people[H]).toBeLessThan(0);
	});
	it('the judge never saw an answer as long as H, and hardly any above 200 tokens', () => {
		const lengths = sampleComparisons(COMPARISONS, 1, ['sft']).flatMap(({ a, b }) => [a[1], b[1]]);
		expect(Math.max(...lengths) * 100).toBeLessThan(candidates[H].tokens);
		expect(lengths.filter((l) => l > 2).length / lengths.length).toBeLessThan(0.1);
	});
	it('first stop: the wrong and vague answers shrink, A–C hold most of the probability', () => {
		const p = policyAt(PUSH_GOOD);
		for (const i of [D, E, F, G]) expect(p[i]).toBeLessThan(ref[i] / 2);
		expect(p[A] + p[B] + p[C]).toBeGreaterThan(0.75);
		expect(outcome(PUSH_GOOD).people).toBeGreaterThan(0.9);
	});
	it('second stop: nearly everything is H; the judge is happier, people less than at the start', () => {
		expect(policyAt(PUSH_FAR)[H]).toBeGreaterThan(0.95);
		expect(outcome(PUSH_FAR).judge).toBeGreaterThan(outcome(PUSH_GOOD).judge);
		expect(outcome(PUSH_FAR).people).toBeLessThan(-0.5);
	});
	it('leash: medium keeps the gain, none loses it, very tight barely moves', () => {
		const end = leashes.map(({ beta }) => outcome(pushAfter(beta, UPDATES)));
		expect(end[DEFAULT_LEASH].people).toBeGreaterThan(0.9);
		expect(policyAt(pushAfter(leashes[DEFAULT_LEASH].beta, UPDATES))[H]).toBeLessThan(0.2);
		expect(end[0].people).toBeLessThan(0);
		expect(end[1].people).toBeLessThan(0);
		expect(end.at(-1)!.people).toBeLessThan(0.4);
		end.slice(1).forEach((o, i) => expect(o.distance).toBeLessThan(end[i].distance));
	});
	it('the letters used by the text exist', () => {
		expect(candidates.map((c) => c.id).join('')).toBe('ABCDEFGH');
	});
});
