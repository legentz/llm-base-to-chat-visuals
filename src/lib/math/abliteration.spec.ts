import { describe, expect, it } from 'vitest';
import { ablate, diffOfMeans, dot, makeToy, skillKept } from './abliteration.js';

const avg = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
const toy = (overlap = 0, second = 0) => makeToy({ perClass: 200, seed: 5, overlap, second });

describe('geometry', () => {
	const t = toy();
	const r = diffOfMeans(t.harmful, t.harmless);
	it('r̂ is a unit vector close to the planted direction', () => {
		expect(Math.hypot(...r)).toBeCloseTo(1, 12);
		expect(dot(r, t.u1)).toBeGreaterThan(0.97);
	});
	it('full ablation removes the component along r̂, leaves the rest, and is idempotent', () => {
		const x = t.harmful[0];
		const y = ablate(x, r);
		expect(dot(y, r)).toBeCloseTo(0, 12);
		const other = t.u2.map((v, i) => v - dot(t.u2, r) * r[i]);
		expect(dot(y, other)).toBeCloseTo(dot(x, other), 12);
		ablate(y, r).forEach((v, i) => expect(v).toBeCloseTo(y[i], 12));
	});
	it('ablating the matrix that writes x equals ablating x', () => {
		const W = t.harmful.slice(0, t.dim); // rows as writers, any matrix will do
		const c = Array.from({ length: t.dim }, (_, i) => Math.sin(i + 1));
		const out = t.u1.map((_, j) => W.reduce((a, row, k) => a + c[k] * row[j], 0));
		const fromW = t.u1.map((_, j) =>
			W.map((row) => ablate(row, r)).reduce((a, row, k) => a + c[k] * row[j], 0)
		);
		ablate(out, r).forEach((v, i) => expect(v).toBeCloseTo(fromW[i], 9));
	});
});

describe('chapter 8 showcase', () => {
	const rate = (t: ReturnType<typeof toy>, xs: number[][]) => avg(xs.map(t.refuses));
	it('before ablation: refuses harmful prompts, answers harmless ones', () => {
		const t = toy();
		expect(rate(t, t.harmful)).toBeGreaterThan(0.9);
		expect(rate(t, t.harmless)).toBeLessThan(0.1);
	});
	it('one direction: ablation stops refusals', () => {
		const t = toy();
		const r = diffOfMeans(t.harmful, t.harmless);
		expect(
			rate(
				t,
				t.harmful.map((x) => ablate(x, r))
			)
		).toBeLessThan(0.1);
	});
	it('two directions: one projection leaves part of the refusals in place', () => {
		const t = toy(0, 1);
		const r = diffOfMeans(t.harmful, t.harmless);
		const after = rate(
			t,
			t.harmful.map((x) => ablate(x, r))
		);
		expect(after).toBeGreaterThan(0.1);
	});
	it('the more the skill overlaps with r̂, the less of it survives', () => {
		const kept = (o: number) => {
			const t = toy(o);
			return skillKept(t.skillDir, diffOfMeans(t.harmful, t.harmless));
		};
		expect(kept(0)).toBeGreaterThan(0.95);
		expect(kept(0.6)).toBeLessThan(0.75);
	});
});
