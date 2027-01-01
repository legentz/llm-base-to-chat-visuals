import { describe, expect, it } from 'vitest';
import { SHARED, mapAt } from './abliteration-tour.js';

const pc = (x: number) => Math.round(100 * x);

describe('guided tour of abliteration: what the text says is what the toy does', () => {
	it('before the edit it refuses almost all harmful prompts and almost no harmless one', () => {
		const { refused } = mapAt(0, 0);
		expect(pc(refused.harmful)).toBe(98);
		expect(pc(refused.harmless)).toBe(2);
	});
	it('the arrow points almost exactly along the planted signal the toy decides by', () => {
		expect(mapAt(0, 0).signals[0].a).toBeGreaterThan(0.99);
	});
	it('the arrow runs along the map: the two averages differ in nothing else', () => {
		const { means } = mapAt(0, 0);
		expect(means.harmful.a - means.harmless.a).toBeGreaterThan(5);
		expect(means.harmful.b).toBeCloseTo(means.harmless.b, 9);
	});
	it('erasing the arrow puts every point at zero along it and touches nothing else', () => {
		const [before, after] = [mapAt(0, 0), mapAt(1, 0)];
		after.dots.forEach((d, i) => {
			expect(d.a).toBeCloseTo(0, 9);
			expect(d.b).toBeCloseTo(before.dots[i].b, 9);
		});
		expect(after.refused.harmful).toBeLessThan(0.01);
	});
	it('a skill that shares part of the direction loses about a third of its signal', () => {
		expect(mapAt(0, 0, SHARED).kept).toBe(1);
		expect(1 - mapAt(1, 0, SHARED).kept).toBeCloseTo(0.35, 2);
		expect(mapAt(1, 0, 0).kept).toBeGreaterThan(0.98);
	});
	it('with two signals, erasing the one arrow leaves a quarter of the refusals', () => {
		expect(pc(mapAt(0, 1).refused.harmful)).toBe(96);
		expect(pc(mapAt(1, 1).refused.harmful)).toBe(25);
		// The arrow points between the two signals, not along either.
		for (const s of mapAt(0, 1).signals) expect(s.a).toBeLessThan(0.8);
	});
});
