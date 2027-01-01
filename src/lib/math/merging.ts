/**
 * Chapter 9: merging operators on flat weight vectors, as defined in their papers
 * (docs/research/merging.md), plus a toy with two tasks to try them on.
 *
 * Task vector: τ = θ_fine-tuned − θ_base. Every method below returns a merged task vector, to be
 * added to the base weights. All of them assume the models share the same base.
 */
import { gaussian } from './lowrank.js';
import { mulberry32 } from './rng.js';

export type Vec = number[];
export const taskVector = (ft: Vec, base: Vec): Vec => ft.map((x, i) => x - base[i]);
export const add = (a: Vec, b: Vec, scale = 1): Vec => a.map((x, i) => x + scale * b[i]);

/** Task arithmetic: λ·Σ τ_i. λ = 1/n is the plain average of the fine-tuned models. */
export const taskArithmetic = (taus: Vec[], lambda: number): Vec =>
	taus[0].map((_, j) => lambda * taus.reduce((a, t) => a + t[j], 0));

/** TIES step 1: keep the `keep` fraction of entries with the largest magnitude, zero the rest. */
export function trim(tau: Vec, keep: number): Vec {
	const k = Math.round(keep * tau.length);
	if (k <= 0) return tau.map(() => 0);
	const order = tau.map((_, i) => i).sort((a, b) => Math.abs(tau[b]) - Math.abs(tau[a]));
	const kept = new Set(order.slice(0, k));
	return tau.map((x, i) => (kept.has(i) ? x : 0));
}

/**
 * TIES: trim each vector, elect per coordinate the sign with the larger total magnitude, then average
 * only the surviving entries that agree with it. λ rescales the result.
 */
export function ties(taus: Vec[], keep: number, lambda = 1): Vec {
	const t = taus.map((v) => trim(v, keep));
	return taus[0].map((_, j) => {
		const sign = Math.sign(t.reduce((a, v) => a + v[j], 0));
		const agree = t.map((v) => v[j]).filter((x) => x !== 0 && Math.sign(x) === sign);
		return agree.length ? (lambda * agree.reduce((a, b) => a + b, 0)) / agree.length : 0;
	});
}

/** DARE: drop each entry with probability p, divide the survivors by 1 − p (unbiased). */
export function dare(tau: Vec, p: number, seed: number): Vec {
	const rnd = mulberry32(seed);
	return tau.map((x) => (rnd() < p ? 0 : x / (1 - p)));
}

/** SLERP between two vectors; falls back to linear interpolation when they are nearly parallel. */
export function slerp(a: Vec, b: Vec, t: number): Vec {
	const na = Math.hypot(...a);
	const nb = Math.hypot(...b);
	const cos = a.reduce((s, x, i) => s + x * b[i], 0) / (na * nb);
	const w = Math.acos(Math.max(-1, Math.min(1, cos)));
	if (Math.sin(w) < 1e-6) return a.map((x, i) => (1 - t) * x + t * b[i]);
	const ca = Math.sin((1 - t) * w) / Math.sin(w);
	const cb = Math.sin(t * w) / Math.sin(w);
	return a.map((x, i) => ca * x + cb * b[i]);
}

// ── Toy: two skills living in one weight vector ─────────────────────────────────────

export interface Skill {
	/** Weights that solve the skill. */
	target: Vec;
	/** How much the skill cares about each weight (curvature of its quadratic loss). */
	care: Vec;
}

/** Skill loss Σ care·(θ − target)², as a share of the loss of the base model (1 = learned nothing). */
export function relLoss(s: Skill, theta: Vec, base: Vec): number {
	const l = (v: Vec) => v.reduce((a, x, i) => a + s.care[i] * (x - s.target[i]) ** 2, 0);
	return l(theta) / l(base);
}

export interface ToyOptions {
	n: number;
	seed: number;
	/** How many weights the two skills both care about and want to move in opposite directions. */
	conflict: number;
}

/**
 * Two skills over n weights. Each cares about its own block; the first `conflict` weights matter to
 * both, with opposite targets. Fine-tuning is simulated as: reach the target where the skill cares,
 * drift randomly where it does not.
 */
export function makeToy({ n, seed, conflict }: ToyOptions) {
	const g = gaussian(mulberry32(seed));
	const base: Vec = Array.from({ length: n }, () => 0.5 * g());
	const block = Math.floor((n - conflict) / 3);
	const inA = (i: number) => i < conflict || (i >= conflict && i < conflict + block);
	const inB = (i: number) => i < conflict || (i >= conflict + block && i < conflict + 2 * block);
	const dir = Array.from({ length: n }, () => {
		const x = g();
		return Math.sign(x) * (0.6 + 0.5 * Math.abs(x));
	});
	const skill = (mine: (i: number) => boolean, flip: boolean): Skill => ({
		target: base.map((b, i) => (mine(i) ? b + (flip && i < conflict ? -0.7 : 1) * dir[i] : b)),
		care: base.map((_, i) => (mine(i) ? 1 : 0.02))
	});
	const A = skill(inA, false);
	const B = skill(inB, true);
	const fineTune = (s: Skill, mine: (i: number) => boolean) =>
		s.target.map((t, i) => (mine(i) ? t : base[i] + 0.22 * g()));
	return { base, A, B, ftA: fineTune(A, inA), ftB: fineTune(B, inB) };
}
