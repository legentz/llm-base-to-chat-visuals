import { describe, expect, it } from 'vitest';
import { fan, spring } from './ribbon.js';

describe('ribbons', () => {
	const at = (p: number[]) =>
		fan(p, { x: 0, cy: 100, total: 80 }, { x: 50, ys: [20, 100, 180], maxEnd: 30 });
	it('thickness is proportional to probability and the stack is always full', () => {
		for (const p of [
			[0.2, 0.3, 0.5],
			[0.01, 0.01, 0.98]
		]) {
			const r = at(p);
			r.forEach((x, i) => expect(x.width).toBeCloseTo(80 * p[i], 10));
			expect(r.reduce((a, x) => a + x.width, 0)).toBeCloseTo(80, 10);
			expect(r[0].d.startsWith('M0.00,60.00')).toBe(true);
			expect(r[2].d.endsWith('0.00,140.00Z')).toBe(true);
		}
	});
	it('the centre line ends at its row', () => {
		at([0.2, 0.3, 0.5]).forEach((x, i) =>
			expect(x.mid.endsWith(`50.00,${[20, 100, 180][i].toFixed(2)}`)).toBe(true)
		);
	});
	it('the spring joins its two ends', () => {
		const s = spring(10, 5, 65);
		expect(s.startsWith('M10.00,5.00')).toBe(true);
		expect(s.endsWith('L10.00,65.00')).toBe(true);
	});
});
