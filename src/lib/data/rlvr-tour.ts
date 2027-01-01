/**
 * Guided tour of chapter 6: the lab's toy with two fixed sets of random draws. Every sentence of the
 * tour about an outcome is pinned in `rlvr-tour.spec.ts`.
 */
import { attempts, checkers, solved, type Checker } from './rlvr.js';
import { trainGrpo, type GrpoRun } from '#lib/math/grpo.js';

export const STEPS = 80;
export const GROUP = 8;
export const ref = attempts.map((a) => a.ref);
/** Draws used by the tour: with the strict checker the first group has two passes, as the text says. */
export const SEED = { strict: 3, lax: 1 } as const;
/** A first group, from the same starting model, in which every answer fails. */
export const UNLUCKY_SEED = 2;
/** Where the strict run stops in the tour. */
export const STOP = 40;

export const rewardsOf = (c: Checker) => attempts.map((a) => checkers[c](a.text));
export const runOf = (c: Checker, seed: number): GrpoRun =>
	trainGrpo(ref, rewardsOf(c), { steps: STEPS, groupSize: GROUP, eta: 0.6, seed });
export const runs = { strict: runOf('strict', SEED.strict), lax: runOf('lax', SEED.lax) };
export const unlucky = runOf('strict', UNLUCKY_SEED).groups[0];

export const passShare = (pi: readonly number[], c: Checker) =>
	rewardsOf(c).reduce((a, r, i) => a + r * pi[i], 0);
export const solvedShare = (pi: readonly number[]) =>
	attempts.reduce((a, x, i) => a + (solved[x.id] ? pi[i] : 0), 0);
