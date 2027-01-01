/**
 * Chapter 6 toy: group-relative policy optimisation with a programmatic checker
 * (docs/research/rlvr.md). The policy is a categorical distribution over canned answers to one
 * question; every step samples a group of G answers, scores them with the checker and moves the
 * logits with the policy gradient weighted by the group-relative advantage.
 */
import { mulberry32 } from './rng.js';
import { softmax } from './rlhf.js';

export type Norm = 'std' | 'mean';

export const mean = (x: readonly number[]) => x.reduce((a, b) => a + b, 0) / x.length;
/** Population standard deviation. */
export const std = (x: readonly number[]) => {
	const m = mean(x);
	return Math.sqrt(mean(x.map((v) => (v - m) ** 2)));
};

/**
 * Advantage of each sample within its group: (r − mean)/std (GRPO) or r − mean (Dr. GRPO).
 * A group whose rewards are all equal carries no signal: every advantage is 0.
 */
export function groupAdvantages(rewards: readonly number[], norm: Norm = 'std'): number[] {
	const m = mean(rewards);
	const s = norm === 'std' ? std(rewards) : 1;
	if (s < 1e-9) return rewards.map(() => 0);
	return rewards.map((r) => (r - m) / s);
}

/** Mean |advantage| of a group with pass rate p: 2√(p(1−p)) with the std, 2p(1−p) without. */
export function groupWeight(p: number, norm: Norm): number {
	const q = p * (1 - p);
	return norm === 'std' ? 2 * Math.sqrt(q) : 2 * q;
}

export function sampleIndex(pi: readonly number[], u: number): number {
	let c = 0;
	for (let i = 0; i < pi.length; i++) {
		c += pi[i];
		if (u < c) return i;
	}
	return pi.length - 1;
}

export interface GroupStep {
	samples: number[];
	rewards: number[];
	advantages: number[];
}

/**
 * One policy-gradient step on the logits of a softmax policy:
 * Δlogit_i = η/G · Σ_k A_k·(1[y_k = i] − π_i). No ratio clipping and no KL term.
 */
export function grpoUpdate(pi: readonly number[], g: GroupStep, eta: number): number[] {
	const G = g.samples.length;
	const total = g.advantages.reduce((a, b) => a + b, 0);
	const grad = pi.map((p) => -p * total);
	g.samples.forEach((y, k) => (grad[y] += g.advantages[k]));
	return softmax(pi.map((p, i) => Math.log(Math.max(p, 1e-300)) + (eta * grad[i]) / G));
}

export interface GrpoRun {
	/** pi[t] is the policy before step t's group is used; pi.length = steps + 1. */
	pi: number[][];
	groups: GroupStep[];
}

export function trainGrpo(
	ref: readonly number[],
	reward: readonly number[],
	opts: { steps: number; groupSize: number; eta: number; seed: number; norm?: Norm }
): GrpoRun {
	const rnd = mulberry32(opts.seed);
	const pi = [[...ref]];
	const groups: GroupStep[] = [];
	for (let t = 0; t < opts.steps; t++) {
		const samples = Array.from({ length: opts.groupSize }, () => sampleIndex(pi[t], rnd()));
		const rewards = samples.map((y) => reward[y]);
		const g = { samples, rewards, advantages: groupAdvantages(rewards, opts.norm) };
		groups.push(g);
		pi.push(grpoUpdate(pi[t], g, opts.eta));
	}
	return { pi, groups };
}
