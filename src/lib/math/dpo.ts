/**
 * Chapter 5 toy: direct preference optimisation on one prompt, small enough to run exactly
 * (docs/research/dpo.md).
 *
 * The policy is a categorical distribution over canned answers with a shared parameter vector θ:
 *   π_θ(y) ∝ π_ref(y)·exp(φ(y)·θ),   θ = 0 at the reference.
 * Because θ is shared, pushing one pair apart also moves every other answer, which is what makes
 * likelihood displacement possible. The partition function cancels in the margin, so
 *   h = log[π(y_w)/π_ref(y_w)] − log[π(y_l)/π_ref(y_l)] = (φ(y_w) − φ(y_l))·θ.
 */
import { kl, sigmoid, softmax, softplus } from './rlhf.js';

export type Vec2 = readonly [number, number];
export type Method = 'dpo' | 'ipo';

const dot = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1];
const sub = (a: Vec2, b: Vec2): Vec2 => [a[0] - b[0], a[1] - b[1]];

/** DPO loss on one pair: −log σ(β·h), h = difference of the two log-ratios. */
export const dpoLoss = (h: number, beta: number) => softplus(-beta * h);

/** IPO loss on one pair: (h − 1/(2τ))². Zero at a finite margin, unlike DPO. */
export const ipoLoss = (h: number, tau: number) => (h - 1 / (2 * tau)) ** 2;

/** −∂loss/∂h: how hard the pair still pushes its two answers apart (negative = pulls back). */
export function pairPush(h: number, beta: number, method: Method): number {
	return method === 'dpo' ? beta * sigmoid(-beta * h) : -2 * (h - 1 / (2 * beta));
}

/** π_θ ∝ π_ref·exp(φ·θ). */
export const policyAt = (ref: readonly number[], phi: readonly Vec2[], theta: Vec2) =>
	softmax(ref.map((p, i) => Math.log(p) + dot(phi[i], theta)));

export interface PairRun {
	theta: Vec2[];
	pi: number[][];
	/** Margin h after each step. */
	margin: number[];
	loss: number[];
	/** log π_θ(y) − log π_ref(y) for the chosen and the rejected answer. */
	dChosen: number[];
	dRejected: number[];
	/** KL(π_θ ‖ π_ref). */
	drift: number[];
}

/**
 * Gradient descent on one pair from θ = 0. `rate` is the learning rate in units that make runs
 * comparable: the raw step is divided by ‖φ_w − φ_l‖² (so both pairs move at the same pace) and, for
 * DPO, by β² (so every β follows the same loss curve and only the distance travelled differs).
 */
export function trainPair(
	ref: readonly number[],
	phi: readonly Vec2[],
	chosen: number,
	rejected: number,
	beta: number,
	method: Method,
	steps: number,
	rate: number
): PairRun {
	const d = sub(phi[chosen], phi[rejected]);
	const scale = rate / (dot(d, d) * (method === 'dpo' ? beta * beta : 1));
	const run: PairRun = {
		theta: [],
		pi: [],
		margin: [],
		loss: [],
		dChosen: [],
		dRejected: [],
		drift: []
	};
	let theta: Vec2 = [0, 0];
	for (let s = 0; s <= steps; s++) {
		const pi = policyAt(ref, phi, theta);
		const h = dot(d, theta);
		run.theta.push(theta);
		run.pi.push(pi);
		run.margin.push(h);
		run.loss.push(method === 'dpo' ? dpoLoss(h, beta) : ipoLoss(h, beta));
		run.dChosen.push(Math.log(pi[chosen] / ref[chosen]));
		run.dRejected.push(Math.log(pi[rejected] / ref[rejected]));
		run.drift.push(kl(pi, [...ref]));
		// ∇_θ h = φ_w − φ_l exactly: the expected feature vector cancels between the two log-probs.
		const g = scale * pairPush(h, beta, method);
		theta = [theta[0] + g * d[0], theta[1] + g * d[1]];
	}
	return run;
}

/**
 * First-order change of log π(y) for every answer when the pair is pushed apart:
 * φ(y)·d − E_π[φ·d] with d = φ_w − φ_l. The chosen answer itself can come out negative.
 */
export function firstOrderEffect(
	pi: readonly number[],
	phi: readonly Vec2[],
	chosen: number,
	rejected: number
): number[] {
	const d = sub(phi[chosen], phi[rejected]);
	const s = phi.map((f) => dot(f, d));
	const mean = s.reduce((a, x, i) => a + pi[i] * x, 0);
	return s.map((x) => x - mean);
}
