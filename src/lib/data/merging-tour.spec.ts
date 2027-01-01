import { describe, expect, it } from 'vitest';
import { CLASH, calm, clash, nothing } from './merging-tour.js';

const pc = (s: [number, number]) => s.map((v) => Math.round(100 * v));

describe('guided tour of merging: what the text says is what the toy does', () => {
	it('each model has its own skill and little or none of the other', () => {
		expect(pc(calm.skills(nothing))).toEqual([0, 0]);
		expect(pc(calm.skills(calm.a))).toEqual([100, 9]);
		expect(pc(calm.skills(calm.b))).toEqual([-15, 100]);
	});
	it('average: both skills, each only in part, with every change halved', () => {
		expect(pc(calm.skills(calm.average))).toEqual([71, 77]);
		calm.average.forEach((v, i) => expect(v).toBeCloseTo((calm.a[i] + calm.b[i]) / 2, 12));
	});
	it('sum: almost all of both when the skills use different weights', () => {
		expect(pc(calm.skills(calm.sum))).toEqual([95, 95]);
	});
	it('on the disputed weights the two changes are opposite, and both merges lose', () => {
		for (let i = 0; i < CLASH; i++) expect(clash.a[i] * clash.b[i]).toBeLessThan(0);
		expect(pc(clash.skills(clash.average))).toEqual([63, 56]);
		expect(pc(clash.skills(clash.sum))).toEqual([85, 68]);
	});
	it('TIES gives A every disputed weight, because its changes there are larger', () => {
		for (let i = 0; i < CLASH; i++) {
			expect(Math.abs(clash.a[i])).toBeGreaterThan(Math.abs(clash.b[i]));
			expect(clash.ties[i]).toBeCloseTo(clash.a[i], 12);
		}
		expect(pc(clash.skills(clash.ties))).toEqual([97, 20]);
		expect(clash.trimmedA.filter((v) => v === 0).length).toBe(24);
	});
});
