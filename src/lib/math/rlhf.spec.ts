import { describe, expect, it } from 'vitest';
import { candidates, features, stripTokens } from '../data/rlhf';
import {
	BEST_LENGTH,
	agreement,
	clippedSurrogate,
	expectation,
	kl,
	labelerUtility,
	optimisePolicy,
	pairLoss,
	policyStep,
	preferenceProb,
	reward,
	sampleComparisons,
	tiltAfter,
	tilted,
	tokenRewards,
	trainRewardModel
} from './rlhf';

describe('Bradley–Terry reward model', () => {
	it('preference probabilities are complementary and depend only on the reward difference', () => {
		expect(preferenceProb(1.3, 0.2) + preferenceProb(0.2, 1.3)).toBeCloseTo(1, 12);
		expect(preferenceProb(1.3, 0.2)).toBeCloseTo(preferenceProb(101.3, 100.2), 12);
		expect(pairLoss(1.3, 0.2)).toBeCloseTo(pairLoss(-3.7, -4.8), 12);
	});
	it('pair loss is −log σ(Δ): ln 2 for a tie, small when the winner is far ahead', () => {
		expect(pairLoss(0, 0)).toBeCloseTo(Math.LN2, 12);
		expect(pairLoss(2, 0)).toBeCloseTo(-Math.log(preferenceProb(2, 0)), 12);
		expect(pairLoss(50, 0)).toBeLessThan(1e-12);
		expect(pairLoss(0, 50)).toBeCloseTo(50, 9);
	});
	it('simulated labelers like correct answers of moderate length best', () => {
		expect(labelerUtility([1, BEST_LENGTH])).toBeGreaterThan(labelerUtility([1, 0.2]));
		expect(labelerUtility([1, BEST_LENGTH])).toBeGreaterThan(labelerUtility([1, 4]));
		expect(labelerUtility([1, 4])).toBeGreaterThan(labelerUtility([0, 4]));
	});
	it('comparisons are deterministic, nested in n, and noisy', () => {
		const a = sampleComparisons(200, 1);
		expect(sampleComparisons(200, 1)).toEqual(a);
		expect(sampleComparisons(50, 1)).toEqual(a.slice(0, 50));
		// Even the labelers' own utility disagrees with about 3 labels in 10.
		const ceiling = agreement(labelerUtility, sampleComparisons(3000, 99));
		expect(ceiling).toBeGreaterThan(0.66);
		expect(ceiling).toBeLessThan(0.78);
	});

	const held = sampleComparisons(3000, 99, ['sft']);
	const long = sampleComparisons(3000, 98, ['long']);
	const sftRun = trainRewardModel(sampleComparisons(1000, 1, ['sft']), 150, 2);
	const iterRun = trainRewardModel(sampleComparisons(1000, 1, ['sft', 'wide']), 150, 2);

	it('gradient descent starts at ln 2 and lowers the loss at every step', () => {
		expect(sftRun.weights[0]).toEqual([0, 0]);
		expect(sftRun.loss[0]).toBeCloseTo(Math.LN2, 12);
		for (let s = 1; s < sftRun.loss.length; s++)
			expect(sftRun.loss[s]).toBeLessThan(sftRun.loss[s - 1]);
	});
	it('on SFT-like answers the reward model is nearly as good as the labelers allow', () => {
		const w = sftRun.weights.at(-1)!;
		const acc = agreement((x) => reward(w, x), held);
		const ceiling = agreement(labelerUtility, held);
		expect(agreement(() => 0, held)).toBe(0.5);
		expect(acc).toBeGreaterThan(ceiling - 0.02);
		expect(acc).toBeLessThanOrEqual(ceiling + 0.01);
	});
	it('trained only on SFT-like answers it learns "longer is better" and fails on long answers', () => {
		const w = sftRun.weights.at(-1)!;
		expect(w[0]).toBeGreaterThan(2);
		expect(w[1]).toBeGreaterThan(0.3);
		const acc = agreement((x) => reward(w, x), long);
		expect(acc).toBeLessThan(agreement(labelerUtility, long) - 0.08);
	});
	it('with comparisons that cover long answers the length shortcut disappears', () => {
		const w = iterRun.weights.at(-1)!;
		expect(w[0]).toBeGreaterThan(2);
		expect(w[1]).toBeLessThan(0.05);
		const acc = agreement((x) => reward(w, x), long);
		expect(acc).toBeGreaterThan(agreement(labelerUtility, long) - 0.06);
	});
});

describe('KL-regularised policy', () => {
	const ref = [0.5, 0.3, 0.15, 0.05];
	const r = [0, 1, 2, 4];

	it('a constant reward leaves the policy at the reference', () => {
		const next = policyStep(ref, ref, [3, 3, 3, 3], 0.2, 0.1);
		next.forEach((p, i) => expect(p).toBeCloseTo(ref[i], 12));
	});
	it('each step stays in the tilted family with λ_t = (1 − (1 − ηβ)^t)/β', () => {
		for (const beta of [0, 0.1, 0.5, 2]) {
			const traj = optimisePolicy(ref, r, beta, 60, 0.1);
			for (const t of [0, 1, 7, 60]) {
				const expected = tilted(ref, r, tiltAfter(beta, 0.1, t));
				traj[t].forEach((p, i) => expect(p).toBeCloseTo(expected[i], 9));
			}
		}
	});
	it('converges to π* ∝ π_ref·exp(r/β)', () => {
		const beta = 0.5;
		const last = optimisePolicy(ref, r, beta, 400, 0.1).at(-1)!;
		const z = ref.reduce((a, p, i) => a + p * Math.exp(r[i] / beta), 0);
		last.forEach((p, i) => expect(p).toBeCloseTo((ref[i] * Math.exp(r[i] / beta)) / z, 8));
	});
	it('along the path the proxy reward and the KL to the reference only go up', () => {
		let prevR = -Infinity;
		let prevKl = -1;
		for (let lambda = 0; lambda <= 6; lambda += 0.25) {
			const p = tilted(ref, r, lambda);
			expect(expectation(p, r)).toBeGreaterThanOrEqual(prevR);
			expect(kl(p, ref)).toBeGreaterThanOrEqual(prevKl);
			prevR = expectation(p, r);
			prevKl = kl(p, ref);
		}
		expect(kl(ref, ref)).toBe(0);
	});
	it('a larger β ends closer to the reference', () => {
		const end = (beta: number) => kl(optimisePolicy(ref, r, beta, 400, 0.1).at(-1)!, ref);
		expect(end(2)).toBeLessThan(end(0.5));
		expect(end(0.5)).toBeLessThan(end(0.1));
	});
});

describe('chapter 4 showcase (illustrative data keeps telling the documented story)', () => {
	const X = candidates.map(features);
	const ref = candidates.map((c) => c.ref);
	const gold = X.map(labelerUtility);
	const byId = (id: string) => candidates.findIndex((c) => c.id === id);
	const scores = (sources: ('sft' | 'wide')[]) => {
		const w = trainRewardModel(sampleComparisons(1000, 1, sources), 150, 2).weights.at(-1)!;
		return X.map((x) => reward(w, x));
	};
	const goldGain = (r: number[], lambda: number) =>
		expectation(tilted(ref, r, lambda), gold) - expectation(ref, gold);

	it('reference probabilities sum to 1', () => {
		expect(ref.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
	});
	it('labelers like the clear explanation best; the SFT-trained reward model prefers the padded one', () => {
		expect(gold.indexOf(Math.max(...gold))).toBe(byId('C'));
		const r = scores(['sft']);
		expect(r.indexOf(Math.max(...r))).toBe(byId('H'));
	});
	it('gold reward rises, peaks, then falls below where it started while the proxy keeps rising', () => {
		const r = scores(['sft']);
		const gains = [0.5, 1, 2, 4, 8, 16].map((l) => goldGain(r, l));
		expect(gains[1]).toBeGreaterThan(gains[0]);
		expect(gains[1]).toBeGreaterThan(0.8);
		expect(gains[3]).toBeLessThan(gains[1]);
		expect(gains[5]).toBeLessThan(-0.5);
	});
	it('with comparisons covering long answers there is no collapse', () => {
		const r = scores(['sft', 'wide']);
		for (const l of [1, 2, 4, 8, 16]) expect(goldGain(r, l)).toBeGreaterThan(0.7);
	});
});

describe('PPO pieces', () => {
	it('clipped surrogate equals ρ·A inside the clip range and never exceeds it', () => {
		expect(clippedSurrogate(1.1, 2, 0.2)).toBeCloseTo(2.2, 12);
		expect(clippedSurrogate(0.9, -2, 0.2)).toBeCloseTo(-1.8, 12);
		for (const rho of [0.3, 0.8, 1, 1.2, 1.9])
			for (const adv of [-1.5, 0.7])
				expect(clippedSurrogate(rho, adv, 0.2)).toBeLessThanOrEqual(rho * adv + 1e-12);
	});
	it('no extra credit for moving further than the clip in the good direction', () => {
		expect(clippedSurrogate(1.8, 2, 0.2)).toBeCloseTo(1.2 * 2, 12);
		expect(clippedSurrogate(0.4, -2, 0.2)).toBeCloseTo(0.8 * -2, 12);
	});
	it('moves in the bad direction are still penalised in full', () => {
		expect(clippedSurrogate(0.4, 2, 0.2)).toBeCloseTo(0.8, 12);
		expect(clippedSurrogate(1.8, -2, 0.2)).toBeCloseTo(-3.6, 12);
	});
	it('token rewards: KL penalty on every token, reward-model score on the last one', () => {
		const lp = stripTokens.map((t) => Math.log(t.pi));
		const lr = stripTokens.map((t) => Math.log(t.ref));
		const beta = 0.1;
		const rew = tokenRewards(lp, lr, 1.4, beta);
		const logRatio = lp.reduce((a, x, i) => a + x - lr[i], 0);
		expect(rew.reduce((a, b) => a + b, 0)).toBeCloseTo(1.4 - beta * logRatio, 12);
		expect(rew[0]).toBeCloseTo(-beta * (lp[0] - lr[0]), 12);
		expect(
			tokenRewards(lp, lr, 1.4, 0)
				.slice(0, -1)
				.every((x) => x === 0)
		).toBe(true);
	});
});
