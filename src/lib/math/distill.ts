/**
 * Chapter 7 toys (docs/research/distillation.md).
 *
 * 1. Next-token distillation: a student with free logits trained on one position, either on the token
 *    the teacher sampled (hard label) or on the teacher's whole distribution (soft targets).
 * 2. Direction of the KL: a student that is too simple for its teacher (one Gaussian for a two-peak
 *    teacher, on a grid) fitted with forward KL(p_T ‖ p_S) or reverse KL(p_S ‖ p_T).
 */
import { sampleIndex } from './grpo.js';
import { kl } from './rlhf.js';
import { mulberry32 } from './rng.js';
import { softmax } from './sampling.js';

/** −Σ target·log p. Equals KL(target ‖ p) + H(target). */
export function crossEntropy(target: readonly number[], p: readonly number[]): number {
	return -target.reduce((a, t, i) => (t > 0 ? a + t * Math.log(Math.max(p[i], 1e-300)) : a), 0);
}

export const entropy = (p: readonly number[]) => crossEntropy(p, p);

export const oneHot = (n: number, k: number) => Array.from({ length: n }, (_, i) => +(i === k));

/** Share of each token among n draws from p: the target you get from n sampled continuations. */
export function empirical(p: readonly number[], n: number, seed: number): number[] {
	const rnd = mulberry32(seed);
	const count = p.map(() => 0);
	for (let k = 0; k < n; k++) count[sampleIndex(p, rnd())]++;
	return count.map((c) => c / n);
}

/**
 * Gradient descent on T²·CE(softmax(z_T/T), softmax(z_S/T)) from z_S = init. The gradient with
 * respect to z_S is T·(p_S − p_T), both at temperature T: the T² keeps its size comparable as T grows.
 */
export function trainStudent(
	target: readonly number[],
	init: readonly number[],
	steps: number,
	lr: number,
	T = 1
): number[][] {
	let z = [...init];
	const out = [softmax(z)];
	for (let s = 0; s < steps; s++) {
		const p = softmax(z, T);
		z = z.map((v, i) => v - lr * T * (p[i] - target[i]));
		out.push(softmax(z));
	}
	return out;
}

// ── Direction of the KL ─────────────────────────────────────────────────────────────

export const GRID = Array.from({ length: 121 }, (_, i) => -6 + i * 0.1);

const normalise = (w: number[]) => {
	const z = w.reduce((a, b) => a + b, 0);
	return w.map((x) => x / z);
};

/** Discretised N(mu, sigma²) on GRID. A tiny floor keeps every KL finite. */
export const gaussianOnGrid = (mu: number, sigma: number) =>
	normalise(GRID.map((x) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2) + 1e-12));

/** Two-peak teacher: weight·N(−2.5, 0.6²) + (1 − weight)·N(2.5, 0.6²). */
export function twoPeaks(weight: number): number[] {
	const a = gaussianOnGrid(-2.5, 0.6);
	const b = gaussianOnGrid(2.5, 0.6);
	return a.map((x, i) => weight * x + (1 - weight) * b[i]);
}

export type Direction = 'forward' | 'reverse';

export const divergence = (teacher: number[], student: number[], dir: Direction) =>
	dir === 'forward' ? kl(teacher, student) : kl(student, teacher);

export interface GaussianFit {
	mu: number;
	sigma: number;
	loss: number;
}

/** Gradient descent on (mu, log sigma) with central differences; returns every iterate. */
export function fitGaussian(
	teacher: number[],
	dir: Direction,
	mu0: number,
	steps: number,
	lr = 0.15,
	sigma0 = 0.8
): GaussianFit[] {
	let mu = mu0;
	let ls = Math.log(sigma0);
	const f = (m: number, l: number) => divergence(teacher, gaussianOnGrid(m, Math.exp(l)), dir);
	const e = 1e-4;
	const clip = (g: number) => Math.max(-1, Math.min(1, g));
	const out = [{ mu, sigma: Math.exp(ls), loss: f(mu, ls) }];
	for (let s = 0; s < steps; s++) {
		const gm = (f(mu + e, ls) - f(mu - e, ls)) / (2 * e);
		const gs = (f(mu, ls + e) - f(mu, ls - e)) / (2 * e);
		// Clipped steps with a linearly decaying rate, so the run settles instead of oscillating.
		const rate = lr * (1 - s / steps);
		mu -= rate * clip(gm);
		ls -= rate * clip(gs);
		out.push({ mu, sigma: Math.exp(ls), loss: f(mu, ls) });
	}
	return out;
}
