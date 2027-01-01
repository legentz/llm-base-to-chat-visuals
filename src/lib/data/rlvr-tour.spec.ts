import { describe, expect, it } from 'vitest';
import { attempts } from './rlvr.js';
import {
	STEPS,
	STOP,
	passShare,
	ref,
	rewardsOf,
	runOf,
	runs,
	solvedShare,
	unlucky
} from './rlvr-tour.js';

const [A, , , D, E] = [0, 1, 2, 3, 4];
const letters = (s: number[]) => s.map((i) => attempts[i].id).join('');

describe('guided tour of RLVR: what the text says is what the toy does', () => {
	it('at the start about one answer in five has the right number, one in eight also passes', () => {
		expect(solvedShare(ref)).toBeCloseTo(0.22, 6);
		expect(passShare(ref, 'strict')).toBeCloseTo(0.12, 6);
	});
	it('the strict checker gives 1 to A only: D has the right number but no box', () => {
		expect(rewardsOf('strict')).toEqual([1, 0, 0, 0, 0]);
		expect(rewardsOf('lax')).toEqual([1, 0, 0, 1, 1]);
	});
	it('first group: two passes out of eight, +1.73 each, −0.58 for the others', () => {
		const g = runs.strict.groups[0];
		expect(letters(g.samples)).toBe('DACADCCB');
		expect(g.rewards.filter(Boolean)).toHaveLength(2);
		g.advantages.forEach((a, i) => expect(a).toBeCloseTo(g.rewards[i] ? 1.732 : -0.577, 3));
	});
	it('the unlucky group: all eight fail, so nothing moves', () => {
		expect(unlucky.rewards.every((r) => r === 0)).toBe(true);
		expect(unlucky.advantages.every((a) => a === 0)).toBe(true);
		runOf('strict', 2).pi[1].forEach((p, i) => expect(p).toBeCloseTo(ref[i], 12));
	});
	it('repeated, the strict checker leaves almost only A', () => {
		expect(runs.strict.pi[STOP][A]).toBeGreaterThan(0.95);
		expect(runs.strict.pi[STOP][D]).toBeLessThan(0.01);
	});
	it('the lax checker: almost everything passes, E leads, fewer right answers than at the start', () => {
		const end = runs.lax.pi[STEPS];
		expect(passShare(end, 'lax')).toBeGreaterThan(0.98);
		expect(end[E]).toBeGreaterThan(0.85);
		expect(solvedShare(end)).toBeLessThan(solvedShare(ref) / 2);
	});
	it('other draws end elsewhere, but passing always beats solving by far', () => {
		for (let seed = 1; seed <= 8; seed++) {
			const end = runOf('lax', seed).pi[STEPS];
			expect(passShare(end, 'lax') - solvedShare(end)).toBeGreaterThan(0.3);
		}
	});
});
