import { describe, expect, it } from 'vitest';
import { learnedFractions } from '../math/lowrank.js';
import {
	DEFAULT_WIDTH,
	N,
	STEPS,
	WIDTHS,
	floorOf,
	real,
	runOf,
	stripNumbers,
	target
} from './lora-tour.js';

const W = WIDTHS[DEFAULT_WIDTH];

describe('guided tour of LoRA: what the text says is what the numbers say', () => {
	it('real sizes: 8.2 billion numbers, 98 GB to train them all, about 17 GB with strips of width 16', () => {
		expect(real.total / 1e9).toBeCloseTo(8.19, 2);
		expect(Math.round(real.fullGB)).toBe(98);
		expect(Math.round(real.loraGB)).toBe(17);
		expect(real.strips / real.matrix).toBeCloseTo(0.0078, 4);
		expect(real.adapters / real.total).toBeLessThan(0.01);
	});
	it('the grid is exactly the product of the strips on screen', () => {
		const run = runOf(W);
		for (const s of [0, 60, STEPS]) {
			const { B, A } = run.factors[s];
			for (const [i, j] of [
				[0, 0],
				[5, 17],
				[23, 9]
			]) {
				let v = 0;
				for (let k = 0; k < W; k++) v += B[i * W + k] * A[k * N + j];
				expect(run.snapshots[s][i * N + j]).toBeCloseTo(v, 4);
			}
		}
	});
	it('one strip starts at zero and the other does not, so the change starts at exactly zero', () => {
		const { B, A } = runOf(W).factors[0];
		expect(B.every((x) => x === 0)).toBe(true);
		expect(A.some((x) => x !== 0)).toBe(true);
		expect(runOf(W).snapshots[0].every((x) => x === 0)).toBe(true);
	});
	it('width 4: a third of the numbers, most of the change', () => {
		expect(stripNumbers(W) / (N * N)).toBeCloseTo(1 / 3, 6);
		const err = runOf(W).relError;
		expect(err[STEPS]).toBeLessThan(0.18);
		err.slice(1).forEach((e, i) => expect(e).toBeLessThanOrEqual(err[i] + 1e-9));
	});
	it('the strips end up with the strongest patterns of the change', () => {
		const got = learnedFractions(target, runOf(W).snapshots[STEPS]);
		got.slice(0, W).forEach((f) => expect(f).toBeGreaterThan(0.8));
		got.slice(W).forEach((f) => expect(Math.abs(f)).toBeLessThan(0.2));
	});
	it('with LoRA almost all the memory left is the locked model', () => {
		expect((2 * real.total) / 1e9 / real.loraGB).toBeGreaterThan(0.9);
	});
	it('wider strips always end closer, each near the best its width allows', () => {
		const ends = WIDTHS.map((w) => runOf(w).relError[STEPS]);
		ends.slice(1).forEach((e, i) => expect(e).toBeLessThan(ends[i]));
		WIDTHS.forEach((w, i) => expect(ends[i] - floorOf(w)).toBeLessThan(0.01));
		expect(target.n).toBe(N);
	});
});
