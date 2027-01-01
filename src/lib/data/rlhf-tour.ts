/**
 * Numbers behind the chapter 4 guided tour. Nothing is scripted: the tour replays the lab's own toy
 * (same answers, same 1,000 comparisons, same exact policy update) and only chooses where to stop.
 * Every stop the text talks about is pinned in rlhf-tour.spec.ts.
 */
import { candidates, features } from './rlhf.js';
import {
	expectation,
	kl,
	labelerUtility,
	preferenceProb,
	reward,
	sampleComparisons,
	tiltAfter,
	tilted,
	trainRewardModel
} from '#lib/math/rlhf.js';

export const COMPARISONS = 1000;
export const JUDGE_ROUNDS = 150;
export const UPDATES = 200;
const ETA = 0.05;

const X = candidates.map(features);
export const ref = candidates.map((c) => c.ref);
const gold = X.map(labelerUtility);
const goldRef = expectation(ref, gold);
/** What the simulated people think of each answer, relative to the average starting answer. */
export const people = gold.map((g) => g - goldRef);

const run = trainRewardModel(sampleComparisons(COMPARISONS, 1, ['sft']), JUDGE_ROUNDS, 2);

/** Judge's weights after `round` rounds (interpolated, so that the bars grow smoothly). */
export function judgeWeights(round: number): [number, number] {
	const i = Math.min(JUDGE_ROUNDS - 1, Math.floor(round));
	const f = round - i;
	const [a, b] = [run.weights[i], run.weights[i + 1]];
	return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
}

/** Judge's score of each answer, relative to the average starting answer. */
export function judgeScores(round: number): number[] {
	const w = judgeWeights(round);
	const r = X.map((x) => reward(w, x));
	const mean = expectation(ref, r);
	return r.map((v) => v - mean);
}
export const finalScores = judgeScores(JUDGE_ROUNDS);

/** Chance that a simulated person prefers answer i to answer j. */
export const wouldPrefer = (i: number, j: number) => preferenceProb(gold[i], gold[j]);

/**
 * The policy stays in the family π ∝ π_ref·exp(λ·score) at every update (see tiltAfter), so one
 * number, the push λ, is enough to animate the whole of training.
 */
export const pushAfter = (leash: number, updates: number) => tiltAfter(leash, ETA, updates);
export const policyAt = (push: number) => tilted(ref, finalScores, push);

export interface Outcome {
	/** √KL from the starting model, the distance used by Gao et al. */
	distance: number;
	judge: number;
	people: number;
}
export function outcome(push: number): Outcome {
	const p = policyAt(push);
	return {
		distance: Math.sqrt(Math.max(0, kl(p, ref))),
		judge: expectation(p, finalScores),
		people: expectation(p, people)
	};
}

/** Stops of the unleashed run: near the best point for people, and after all the updates. */
export const GOOD_UPDATES = 30;
export const PUSH_GOOD = pushAfter(0, GOOD_UPDATES);
export const PUSH_FAR = pushAfter(0, UPDATES);

export const leashes = [
	{ beta: 0, name: 'none' },
	{ beta: 0.1, name: 'very loose' },
	{ beta: 0.35, name: 'loose' },
	{ beta: 0.75, name: 'medium' },
	{ beta: 2, name: 'tight' },
	{ beta: 5, name: 'very tight' }
];
export const DEFAULT_LEASH = 3;

export const indexOf = (id: string) => candidates.findIndex((c) => c.id === id);
/** The two answers the reader chooses between. */
export const PAIR = ['B', 'F'] as const;
