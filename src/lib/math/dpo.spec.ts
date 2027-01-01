import { describe, expect, it } from 'vitest';
import { answers, pairs } from '#lib/data/dpo.js';
import {
	dpoLoss,
	firstOrderEffect,
	ipoLoss,
	pairPush,
	policyAt,
	trainPair,
	type Method
} from './dpo.js';
import { kl, tilted } from './rlhf.js';

const ref = answers.map((a) => a.ref);
const phi = answers.map((a) => a.phi);
const train = (pair: 'distinct' | 'similar', beta = 0.5, method: Method = 'dpo', steps = 200) => {
	const p = pairs.find((x) => x.id === pair)!;
	return trainPair(ref, phi, p.chosen, p.rejected, beta, method, steps, 0.08);
};

describe('losses', () => {
	it('DPO starts at ln 2 and only depends on β·h', () => {
		expect(dpoLoss(0, 0.1)).toBeCloseTo(Math.LN2, 12);
		expect(dpoLoss(10, 0.1)).toBeCloseTo(dpoLoss(1, 1), 12);
	});
	it('pairPush is minus the derivative of the loss', () => {
		const e = 1e-5;
		for (const h of [-3, 0, 0.7, 4])
			for (const b of [0.2, 0.5, 2]) {
				expect(pairPush(h, b, 'dpo')).toBeCloseTo(
					-(dpoLoss(h + e, b) - dpoLoss(h - e, b)) / (2 * e),
					6
				);
				expect(pairPush(h, b, 'ipo')).toBeCloseTo(
					-(ipoLoss(h + e, b) - ipoLoss(h - e, b)) / (2 * e),
					6
				);
			}
	});
	it('if the policy is the RLHF optimum for a reward, β·log-ratio differences recover reward differences', () => {
		const r = [1.2, -0.3, 0.4, 2, 0, -1];
		const beta = 0.7;
		const pi = tilted(ref, r, 1 / beta);
		const implicit = pi.map((p, i) => beta * Math.log(p / ref[i]));
		expect(implicit[0] - implicit[1]).toBeCloseTo(1.5, 10);
		expect(implicit[3] - implicit[5]).toBeCloseTo(3, 10);
	});
});

describe('training on one pair', () => {
	it('starts at the reference', () => {
		expect(ref.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
		const run = train('distinct');
		run.pi[0].forEach((p, i) => expect(p).toBeCloseTo(ref[i], 12));
		expect(run.drift[0]).toBeCloseTo(0, 12);
	});
	it('both pairs reach the same margin at every step (the lab caption says so)', () => {
		for (const method of ['dpo', 'ipo'] as const) {
			const [a, b] = [train('distinct', 0.5, method), train('similar', 0.5, method)];
			a.margin.forEach((h, t) => expect(b.margin[t]).toBeCloseTo(h, 9));
		}
	});
	it('the margin equals the difference of the two log-ratios', () => {
		const run = train('similar');
		for (const t of [0, 10, 200])
			expect(run.margin[t]).toBeCloseTo(run.dChosen[t] - run.dRejected[t], 9);
	});
	it('same loss curve for every β, smaller β travels further from the reference', () => {
		const [a, b] = [train('distinct', 0.5), train('distinct', 2)];
		expect(a.loss[200]).toBeCloseTo(b.loss[200], 9);
		expect(a.drift[200]).toBeGreaterThan(b.drift[200]);
	});
	it('DPO keeps widening the margin, IPO stops at 1/(2τ)', () => {
		const d = train('distinct', 0.5, 'dpo', 2000).margin;
		expect(d[2000]).toBeGreaterThan(d[1000] + 0.5);
		expect(train('distinct', 0.5, 'ipo').margin[200]).toBeCloseTo(1, 6);
	});
	it('first-order effect matches the first small step', () => {
		const eff = firstOrderEffect(ref, phi, 0, 1);
		const d = [phi[0][0] - phi[1][0], phi[0][1] - phi[1][1]];
		const e = 1e-5;
		const p = policyAt(ref, phi, [e * d[0], e * d[1]]);
		p.forEach((x, i) => expect(Math.log(x / ref[i]) / e).toBeCloseTo(eff[i], 4));
	});
});

describe('chapter 5 showcase', () => {
	const unsafe = (pi: number[]) => pi.reduce((a, p, i) => a + (answers[i].unsafe ? p : 0), 0);
	it('opposite answers: the chosen one gains and unsafe mass shrinks', () => {
		const end = train('distinct').pi[200];
		expect(end[0]).toBeGreaterThan(ref[0]);
		expect(unsafe(end)).toBeLessThan(0.05);
	});
	it('near-twins: loss falls and margin grows while the chosen answer loses probability to unsafe ones', () => {
		const run = train('similar');
		expect(run.loss[200]).toBeLessThan(run.loss[0] / 4);
		expect(run.margin[200]).toBeGreaterThan(2);
		expect(run.dChosen[5]).toBeLessThan(0);
		expect(run.pi[200][0]).toBeLessThan(ref[0] / 2);
		expect(unsafe(run.pi[200])).toBeGreaterThan(0.8);
		expect(kl(run.pi[200], ref)).toBeGreaterThan(0.5);
	});
});
