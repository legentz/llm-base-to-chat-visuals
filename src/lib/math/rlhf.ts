/**
 * Chapter 4 toy RLHF, small enough to run exactly in the browser (docs/research/rlhf.md).
 *
 * 1. Reward model: Bradley–Terry, P(a ≻ b) = σ(r(a) − r(b)), loss −log σ(r_win − r_lose).
 *    Only reward differences are identified: adding a constant to r changes nothing.
 * 2. Policy: maximise E_π[r] − β·KL(π ‖ π_ref) over a categorical distribution of canned responses.
 *    Shaped reward R(y) = r(y) − β·log(π(y)/π_ref(y)); the optimum is π* ∝ π_ref·exp(r/β).
 *
 * The "labelers" are a hidden utility over two hand-assigned features (correctness, length); the
 * reward model is linear in the same features, so it can only be right where it has data.
 */
import { gaussian } from './lowrank.js';
import { mulberry32 } from './rng.js';

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
/** log(1 + eᶻ), stable for large z. */
export const softplus = (z: number) => (z > 30 ? z : Math.log1p(Math.exp(z)));
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

// ── Reward model ────────────────────────────────────────────────────────────────────

/** Bradley–Terry probability that the response with reward `rA` is preferred to the one with `rB`. */
export const preferenceProb = (rA: number, rB: number) => sigmoid(rA - rB);

/** Reward-model loss for one comparison: −log σ(r_win − r_lose). */
export const pairLoss = (rWin: number, rLose: number) => softplus(rLose - rWin);

/** A response reduced to two features: correctness in [0, 1] and length in hundreds of tokens. */
export type Features = [correct: number, length: number];

/** Length (hundreds of tokens) the simulated labelers like best. */
export const BEST_LENGTH = 2;

/**
 * Hidden utility of the simulated labelers: correctness matters most, detail helps up to
 * BEST_LENGTH and padding beyond it hurts. The reward model never sees this function, only
 * noisy comparisons generated from it.
 */
export function labelerUtility([correct, length]: Features): number {
	return 3 * correct - 0.375 * (length - BEST_LENGTH) ** 2;
}

/** Toy reward model: linear in the features (no bias: a constant would cancel in every comparison). */
export const reward = (w: readonly number[], [correct, length]: Features) =>
	w[0] * correct + w[1] * length;

export interface Comparison {
	a: Features;
	b: Features;
	/** True if the simulated labeler preferred `a`. */
	aWins: boolean;
}

/**
 * Where a compared response comes from. 'sft': what the SFT policy typically writes (short to
 * medium answers). 'wide': any length, as if sampled from later RL policies too. 'long': long
 * answers only, used to test the reward model away from its training data.
 */
export type Source = 'sft' | 'wide' | 'long';

export const MAX_LENGTH = 4.5;

function sampleLength(source: Source, rnd: () => number, g: () => number): number {
	if (source === 'sft') return clamp(1.2 + 0.5 * g(), 0.05, MAX_LENGTH);
	if (source === 'wide') return 0.05 + (MAX_LENGTH - 0.05) * rnd();
	return BEST_LENGTH + (MAX_LENGTH - BEST_LENGTH) * rnd();
}

/**
 * n simulated comparisons. Pair i draws both responses from sources[i % sources.length]; the
 * labeler prefers `a` with probability σ(u(a) − u(b)), so labels are noisy the way human ones are.
 */
export function sampleComparisons(n: number, seed: number, sources: Source[] = ['sft']) {
	const rnd = mulberry32(seed);
	const g = gaussian(mulberry32(seed + 7919));
	const out: Comparison[] = [];
	for (let i = 0; i < n; i++) {
		const src = sources[i % sources.length];
		const a: Features = [rnd(), sampleLength(src, rnd, g)];
		const b: Features = [rnd(), sampleLength(src, rnd, g)];
		const aWins = rnd() < preferenceProb(labelerUtility(a), labelerUtility(b));
		out.push({ a, b, aWins });
	}
	return out;
}

export interface RewardModelRun {
	/** Weights after each step; weights[0] is the zero initialisation. */
	weights: [number, number][];
	/** Mean pair loss after each step (ln 2 at step 0). */
	loss: number[];
}

/** Full-batch gradient descent on the mean Bradley–Terry loss, from w = 0. */
export function trainRewardModel(data: Comparison[], steps: number, lr: number): RewardModelRun {
	const w: [number, number] = [0, 0];
	const weights: [number, number][] = [];
	const loss: number[] = [];
	const record = () => {
		weights.push([w[0], w[1]]);
		loss.push(meanPairLoss((x) => reward(w, x), data));
	};
	record();
	for (let s = 0; s < steps; s++) {
		const grad = [0, 0];
		for (const { a, b, aWins } of data) {
			const [win, lose] = aWins ? [a, b] : [b, a];
			const d0 = win[0] - lose[0];
			const d1 = win[1] - lose[1];
			// ∂/∂w −log σ(w·d) = −(1 − σ(w·d))·d
			const k = -(1 - sigmoid(w[0] * d0 + w[1] * d1));
			grad[0] += k * d0;
			grad[1] += k * d1;
		}
		w[0] -= (lr * grad[0]) / data.length;
		w[1] -= (lr * grad[1]) / data.length;
		record();
	}
	return { weights, loss };
}

export function meanPairLoss(score: (x: Features) => number, data: Comparison[]): number {
	let sum = 0;
	for (const { a, b, aWins } of data) {
		sum += aWins ? pairLoss(score(a), score(b)) : pairLoss(score(b), score(a));
	}
	return sum / data.length;
}

/** Share of comparisons where `score` ranks the pair the way the labeler did (a tie counts half). */
export function agreement(score: (x: Features) => number, data: Comparison[]): number {
	let hits = 0;
	for (const { a, b, aWins } of data) {
		const d = score(a) - score(b);
		hits += d === 0 ? 0.5 : d > 0 === aWins ? 1 : 0;
	}
	return hits / data.length;
}

// ── Policy optimisation ─────────────────────────────────────────────────────────────

export function softmax(logits: number[]): number[] {
	const m = Math.max(...logits);
	const e = logits.map((l) => Math.exp(l - m));
	const z = e.reduce((a, b) => a + b, 0);
	return e.map((x) => x / z);
}

export const expectation = (p: number[], v: number[]) =>
	p.reduce((acc, pi, i) => acc + pi * v[i], 0);

/** KL(p ‖ q) in nats. */
export function kl(p: number[], q: number[]): number {
	return p.reduce((acc, pi, i) => (pi > 0 ? acc + pi * Math.log(pi / q[i]) : acc), 0);
}

/** π_λ ∝ π_ref·exp(λ·r): the family every KL-regularised optimum lives in (λ = 1/β). */
export function tilted(ref: number[], r: number[], lambda: number): number[] {
	return softmax(ref.map((p, i) => Math.log(p) + lambda * r[i]));
}

/** What the RL step actually maximises per response: r(y) − β·log(π(y)/π_ref(y)). */
export function shapedReward(pi: number[], ref: number[], r: number[], beta: number): number[] {
	return r.map((ri, i) => ri - beta * Math.log(pi[i] / ref[i]));
}

/**
 * One exact policy-gradient step in logit space (natural gradient for a softmax policy):
 * logit_i += η·A_i with advantage A_i = R_i − E_π[R]. No sampling noise, no critic, no clipping.
 */
export function policyStep(
	pi: number[],
	ref: number[],
	r: number[],
	beta: number,
	eta: number
): number[] {
	const R = shapedReward(pi, ref, r, beta);
	const baseline = expectation(pi, R);
	return softmax(pi.map((p, i) => Math.log(p) + eta * (R[i] - baseline)));
}

/** Policies after 0..steps updates starting from the reference. η·β ≤ 1 makes λ_t rise monotonically to 1/β. */
export function optimisePolicy(
	ref: number[],
	r: number[],
	beta: number,
	steps: number,
	eta: number
): number[][] {
	const out = [ref.slice()];
	for (let s = 0; s < steps; s++) out.push(policyStep(out[s], ref, r, beta, eta));
	return out;
}

/**
 * The step above keeps the policy inside the tilted family: after t steps π_t = tilted(ref, r, λ_t)
 * with λ_t = (1 − (1 − ηβ)ᵗ)/β → 1/β. So β only decides how far along one fixed path training goes.
 */
export function tiltAfter(beta: number, eta: number, t: number): number {
	return beta === 0 ? eta * t : (1 - (1 - eta * beta) ** t) / beta;
}

// ── PPO pieces shown in the article ─────────────────────────────────────────────────

/** PPO's clipped surrogate for one sample: min(ρ·A, clip(ρ, 1−ε, 1+ε)·A), ρ = π_new/π_old. */
export function clippedSurrogate(ratio: number, advantage: number, eps: number): number {
	return Math.min(ratio * advantage, clamp(ratio, 1 - eps, 1 + eps) * advantage);
}

/**
 * Per-token rewards as RLHF implementations compute them: every token pays the KL penalty
 * −β·(log π − log π_ref), and the reward model's score is added once, on the last token.
 */
export function tokenRewards(
	logpPolicy: number[],
	logpRef: number[],
	rmScore: number,
	beta: number
): number[] {
	const last = logpPolicy.length - 1;
	return logpPolicy.map((lp, t) => -beta * (lp - logpRef[t]) + (t === last ? rmScore : 0));
}
