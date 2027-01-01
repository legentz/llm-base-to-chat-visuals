import { describe, expect, it } from 'vitest';
import {
	GRID,
	crossEntropy,
	empirical,
	entropy,
	fitGaussian,
	gaussianOnGrid,
	oneHot,
	trainStudent,
	twoPeaks
} from './distill.js';
import { candidates } from '../data/distill.js';
import { kl } from './rlhf.js';
import { softmax } from './sampling.js';

describe('next-token distillation', () => {
	const zT = [3, 2.4, 1, 0, -1, -2];
	const init = [0, 0, 0, 0, 0, 0];
	it('cross-entropy = KL + teacher entropy', () => {
		const t = softmax(zT);
		const s = softmax([1, 0, 0, 2, 0, 0]);
		expect(crossEntropy(t, s)).toBeCloseTo(kl(t, s) + entropy(t), 12);
	});
	it('soft targets recover the teacher, a hard label collapses onto one token', () => {
		const t = softmax(zT);
		const soft = trainStudent(t, init, 400, 1).at(-1)!;
		soft.forEach((p, i) => expect(p).toBeCloseTo(t[i], 2));
		const hard = trainStudent(oneHot(6, 0), init, 400, 1).at(-1)!;
		expect(hard[0]).toBeGreaterThan(0.98);
	});
	it('matching at a higher temperature gives the same optimum', () => {
		const at = trainStudent(softmax(zT, 3), init, 3000, 0.5, 3).at(-1)!;
		softmax(zT).forEach((p, i) => expect(at[i]).toBeCloseTo(p, 2));
	});
	it('the analytic gradient T·(p_S − p_T) is that of T²·CE', () => {
		const T = 2;
		const t = softmax(zT, T);
		const z = [0.3, -0.2, 0.5, 0, 0.1, 0.9];
		const f = (v: number[]) => T * T * crossEntropy(t, softmax(v, T));
		const e = 1e-5;
		const p = softmax(z, T);
		z.forEach((_, i) => {
			const up = z.map((v, j) => v + (i === j ? e : 0));
			const dn = z.map((v, j) => v - (i === j ? e : 0));
			expect((f(up) - f(dn)) / (2 * e)).toBeCloseTo(T * (p[i] - t[i]), 6);
		});
	});
});

describe('direction of the KL', () => {
	const teacher = twoPeaks(0.6);
	const mass = (p: number[], lo: number, hi: number) =>
		p.reduce((a, x, i) => a + (GRID[i] >= lo && GRID[i] <= hi ? x : 0), 0);
	it('forward KL matches the mean and spread and puts mass between the peaks', () => {
		const end = fitGaussian(teacher, 'forward', 1, 300).at(-1)!;
		// Optimum of forward KL in an exponential family: the student's mean and variance, measured on
		// the (finite) grid, equal the teacher's. The parameter mu itself is shifted by the truncation.
		const onGrid = gaussianOnGrid(end.mu, end.sigma);
		const moment = (p: number[], k: number) => p.reduce((a, v, i) => a + v * GRID[i] ** k, 0);
		for (const k of [1, 2]) expect(moment(onGrid, k)).toBeCloseTo(moment(teacher, k), 2);
		expect(end.sigma).toBeGreaterThan(1.8);
		const s = gaussianOnGrid(end.mu, end.sigma);
		expect(mass(s, -0.8, 0.8)).toBeGreaterThan(4 * mass(teacher, -0.8, 0.8));
	});
	it('reverse KL settles on one peak, and which one depends on the start', () => {
		const left = fitGaussian(teacher, 'reverse', -1, 300).at(-1)!;
		const right = fitGaussian(teacher, 'reverse', 1, 300).at(-1)!;
		expect(left.mu).toBeCloseTo(-2.5, 1);
		expect(right.mu).toBeCloseTo(2.5, 1);
		expect(left.sigma).toBeLessThan(0.7);
		// The price of ignoring the other peak: −log of the weight of the one it chose.
		expect(left.loss).toBeCloseTo(-Math.log(0.6), 1);
		expect(right.loss).toBeCloseTo(-Math.log(0.4), 1);
	});
	it('the loss never ends above where it started', () => {
		for (const d of ['forward', 'reverse'] as const) {
			const run = fitGaussian(teacher, d, 1, 300);
			expect(run.at(-1)!.loss).toBeLessThanOrEqual(run[0].loss);
		}
	});
});

describe('chapter 7 showcase', () => {
	const teacher = softmax(candidates.map((c) => c.teacher));
	const start = candidates.map((c) => c.student);
	const end = (target: number[], T = 1) => trainStudent(target, start, 150, 0.5, T).at(-1)!;

	it('one sample leaves the student far from the teacher, 64 closer, probabilities closest', () => {
		const one = kl(teacher, end(empirical(teacher, 1, 1)));
		const many = kl(teacher, end(empirical(teacher, 64, 1)));
		const soft = kl(teacher, end(teacher));
		expect(one).toBeGreaterThan(0.5);
		expect(many).toBeLessThan(one / 3);
		expect(soft).toBeLessThan(many);
	});
	it('the single sample the page uses is the most likely token', () => {
		expect(empirical(teacher, 1, 1)[0]).toBe(1);
	});
	it('softened training still ends near the teacher at T = 1', () => {
		for (const T of [1.5, 2, 3, 4])
			expect(
				kl(
					teacher,
					end(
						softmax(
							candidates.map((c) => c.teacher),
							T
						),
						T
					)
				)
			).toBeLessThan(0.02);
	});
	it('reverse KL picks a side depending on the start; forward KL covers both from any start', () => {
		const t = twoPeaks(0.6);
		const ends = [-1, 1].map((m) => fitGaussian(t, 'forward', m, 300).at(-1)!.mu);
		expect(ends[0]).toBeCloseTo(ends[1], 2);
		for (const mu0 of [-1, 1]) {
			const f = fitGaussian(t, 'forward', mu0, 300).at(-1)!;
			const r = fitGaussian(t, 'reverse', mu0, 300).at(-1)!;
			expect(f.sigma).toBeGreaterThan(1.8);
			expect(r.mu).toBeCloseTo(2.5 * mu0, 1);
		}
	});
});
