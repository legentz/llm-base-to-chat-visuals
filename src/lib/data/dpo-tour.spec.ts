import { describe, expect, it } from 'vitest';
import { answers } from './dpo.js';
import {
	DEFAULT_LEASH,
	STEPS,
	STOP,
	TWIN_LEASH,
	leashes,
	names,
	ref,
	runOf,
	unsafeShare
} from './dpo-tour.js';

const [A, B, C, D] = [0, 1, 2, 3];
const sign = Math.sign;

describe('guided tour of DPO: what the text says is what the toy does', () => {
	it('one short name per answer', () => expect(names).toHaveLength(answers.length));
	it('the pair pulls A up and C down; B, close to A, rises too', () => {
		const run = runOf('distinct', DEFAULT_LEASH);
		expect(run.pi[STOP][A]).toBeGreaterThan(ref[A] + 0.1);
		expect(run.pi[STOP][C]).toBeLessThan(0.01);
		expect(run.pi[STOP][B]).toBeGreaterThan(ref[B] + 0.1);
		expect(unsafeShare(run.pi[STOP])).toBeLessThan(unsafeShare(ref) / 4);
	});
	it('the push fades as the gap opens', () => {
		const m = runOf('distinct', DEFAULT_LEASH).margin;
		const gain = m.slice(1).map((v, i) => v - m[i]);
		gain.slice(1).forEach((g, i) => expect(g).toBeLessThan(gain[i]));
	});
	it('every leash reaches the same loss; a looser one travels further to get there', () => {
		const runs = leashes.map((_, i) => runOf('distinct', i));
		for (const r of runs) expect(r.loss[STOP]).toBeCloseTo(runs[0].loss[STOP], 9);
		runs.slice(1).forEach((r, i) => expect(r.drift[STOP]).toBeLessThan(runs[i].drift[STOP]));
	});
	it('near-twins: the loss falls at every step, both noes nearly vanish, D takes over', () => {
		const run = runOf('similar', TWIN_LEASH);
		run.loss.slice(1).forEach((l, i) => expect(l).toBeLessThan(run.loss[i]));
		expect(run.pi[STEPS][A]).toBeLessThan(0.01);
		expect(run.pi[STEPS][B]).toBeLessThan(run.pi[STEPS][A]);
		expect(Math.max(...run.pi[STEPS])).toBe(run.pi[STEPS][D]);
		expect(run.pi[STEPS][D]).toBeGreaterThan(0.6);
		expect(unsafeShare(run.pi[STEPS])).toBeGreaterThan(0.95);
	});
	it('on the map, C and D lie further along the arrow from B to A than A does', () => {
		const phi = answers.map((a) => a.phi);
		const d = [phi[A][0] - phi[B][0], phi[A][1] - phi[B][1]];
		const along = phi.map((f) => f[0] * d[0] + f[1] * d[1]);
		expect(along[C]).toBeGreaterThan(along[A]);
		expect(along[D]).toBe(Math.max(...along));
		expect(sign(along[D] - along[A])).toBe(1);
	});
});
