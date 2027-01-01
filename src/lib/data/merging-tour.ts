/**
 * Guided tour of chapter 9: the lab's toy (48 weights, seed 4), without and with 6 disputed weights.
 * What the tour says is pinned in `merging-tour.spec.ts`.
 */
import {
	add,
	makeToy,
	relLoss,
	taskArithmetic,
	taskVector,
	ties,
	trim,
	type Vec
} from '#lib/math/merging.js';

export const N = 48;
export const CLASH = 6;
export const KEEP = 0.5;

function scene(conflict: number) {
	const toy = makeToy({ n: N, seed: 4, conflict });
	const a = taskVector(toy.ftA, toy.base);
	const b = taskVector(toy.ftB, toy.base);
	return {
		a,
		b,
		trimmedA: trim(a, KEEP),
		trimmedB: trim(b, KEEP),
		average: taskArithmetic([a, b], 0.5),
		sum: taskArithmetic([a, b], 1),
		ties: ties([a, b], KEEP),
		/** How much of each skill a change gives: 1 = all of it, 0 = as the base, negative = worse. */
		skills: (tau: Vec): [number, number] => {
			const theta = add(toy.base, tau);
			return [1 - relLoss(toy.A, theta, toy.base), 1 - relLoss(toy.B, theta, toy.base)];
		}
	};
}
export const calm = scene(0);
export const clash = scene(CLASH);
export const nothing: Vec = Array.from({ length: N }, () => 0);
