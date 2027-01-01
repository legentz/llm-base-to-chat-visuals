import { describe, expect, it } from 'vitest';
import {
	add,
	dare,
	makeToy,
	relLoss,
	slerp,
	taskArithmetic,
	taskVector,
	ties,
	trim
} from './merging.js';

describe('merging operators', () => {
	it('task arithmetic with λ = 1/n is the average of the models', () => {
		const base = [1, 2, 3];
		const fts = [
			[2, 2, 1],
			[0, 4, 3]
		];
		const merged = add(
			base,
			taskArithmetic(
				fts.map((f) => taskVector(f, base)),
				0.5
			)
		);
		merged.forEach((x, i) => expect(x).toBeCloseTo((fts[0][i] + fts[1][i]) / 2, 12));
	});
	it('trim keeps the largest magnitudes', () => {
		expect(trim([0.1, -3, 2, 0.5], 0.5)).toEqual([0, -3, 2, 0]);
		expect(trim([1, 2], 0)).toEqual([0, 0]);
	});
	it('TIES elects the sign by total magnitude and averages only the agreeing entries', () => {
		const r = ties(
			[
				[3, 1, 1],
				[-1, 3, -4],
				[1, 0, 2]
			],
			1
		);
		expect(r[0]).toBeCloseTo(2, 12); // (3 + 1) / 2, the −1 is dropped
		expect(r[1]).toBeCloseTo(2, 12); // (1 + 3) / 2, zeros don't count
		expect(r[2]).toBeCloseTo(-4, 12); // sum is −1, so the sign is −
	});
	it('DARE is unbiased and drops about a fraction p', () => {
		const tau = Array.from({ length: 20000 }, () => 1);
		const d = dare(tau, 0.9, 3);
		expect(d.reduce((a, b) => a + b, 0) / d.length).toBeCloseTo(1, 1);
		expect(d.filter((x) => x === 0).length / d.length).toBeCloseTo(0.9, 1);
		expect(Math.max(...d)).toBeCloseTo(10, 9);
	});
	it('SLERP hits both ends and keeps the norm of equal-norm vectors', () => {
		const a = [1, 0];
		const b = [0, 1];
		slerp(a, b, 0).forEach((x, i) => expect(x).toBeCloseTo(a[i], 12));
		slerp(a, b, 1).forEach((x, i) => expect(x).toBeCloseTo(b[i], 12));
		expect(Math.hypot(...slerp(a, b, 0.5))).toBeCloseTo(1, 12);
		expect(slerp([1, 1], [2, 2], 0.5)).toEqual([1.5, 1.5]);
	});
});

describe('two-skill toy', () => {
	const evalMerge = (conflict: number, seed = 4) => {
		const t = makeToy({ n: 36, seed, conflict });
		const taus = [taskVector(t.ftA, t.base), taskVector(t.ftB, t.base)];
		const score = (tau: number[]) => {
			const th = add(t.base, tau);
			return [relLoss(t.A, th, t.base), relLoss(t.B, th, t.base)];
		};
		return { t, taus, score };
	};
	it('each fine-tune solves its own skill and not the other', () => {
		const { score, taus } = evalMerge(4);
		const [aa, ab] = score(taus[0]);
		const [ba, bb] = score(taus[1]);
		expect(aa).toBeLessThan(0.05);
		expect(bb).toBeLessThan(0.05);
		expect(ab).toBeGreaterThan(0.8);
		expect(ba).toBeGreaterThan(0.8);
	});
	it('without conflicts the sum of both task vectors keeps both skills, the average halves them', () => {
		const { score, taus } = evalMerge(0);
		for (const l of score(taskArithmetic(taus, 1))) expect(l).toBeLessThan(0.15);
		for (const l of score(taskArithmetic(taus, 0.5))) expect(l).toBeGreaterThan(0.2);
	});
	it('with conflicts no method keeps both skills in full', () => {
		const { score, taus } = evalMerge(8);
		for (const tau of [taskArithmetic(taus, 1), taskArithmetic(taus, 0.5), ties(taus, 0.5)])
			expect(Math.max(...score(tau))).toBeGreaterThan(0.1);
	});
});

describe('chapter 9 showcase (48 weights, seed 4)', () => {
	const run = (conflict: number) => {
		const t = makeToy({ n: 48, seed: 4, conflict });
		const taus = [taskVector(t.ftA, t.base), taskVector(t.ftB, t.base)];
		const learned = (tau: number[]) => {
			const th = add(t.base, tau);
			return [1 - relLoss(t.A, th, t.base), 1 - relLoss(t.B, th, t.base)];
		};
		return { taus, learned };
	};
	it('no conflict: sum and TIES keep both skills, SLERP beats the average on both', () => {
		const { taus, learned } = run(0);
		for (const v of learned(taskArithmetic(taus, 1))) expect(v).toBeGreaterThan(0.9);
		for (const v of learned(ties(taus, 0.5))) expect(v).toBeGreaterThan(0.9);
		const avg = learned(taskArithmetic(taus, 0.5));
		learned(slerp(taus[0], taus[1], 0.5)).forEach((v, k) => expect(v).toBeGreaterThan(avg[k]));
	});
	it('conflicts: no method keeps both; TIES favours A, which made the larger changes', () => {
		for (const c of [6, 12]) {
			const { taus, learned } = run(c);
			const all = [
				taskArithmetic(taus, 0.5),
				taskArithmetic(taus, 1),
				slerp(taus[0], taus[1], 0.5)
			];
			for (const k of [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) {
				const s = learned(ties(taus, k));
				expect(s[0]).toBeGreaterThan(s[1]);
				expect(Math.min(...s)).toBeLessThan(0.8);
			}
			for (const tau of all) expect(Math.min(...learned(tau))).toBeLessThan(0.8);
		}
	});
});
