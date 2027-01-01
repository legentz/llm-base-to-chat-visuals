import { describe, expect, it } from 'vitest';
import { candidates, feedback } from './distill.js';
import { STEPS, distance, runs, student0, targets, teacher } from './distill-tour.js';

const at = (t: string) => candidates.findIndex((c) => c.token === t);
const best = (p: readonly number[]) => p.indexOf(Math.max(...p));

describe('guided tour of distillation: what the text says is what the toy does', () => {
	it('the student starts with Sydney in front, the teacher is mostly sure of Canberra', () => {
		expect(best(student0)).toBe(at('Sydney'));
		expect(student0[at('Canberra')]).toBeLessThan(0.15);
		expect(teacher[at('Canberra')]).toBeGreaterThan(0.7);
	});
	it('for the teacher, Sydney is far likelier than banana; for the student they are closer', () => {
		const ratio = (p: readonly number[]) => p[at('Sydney')] / p[at('banana')];
		expect(ratio(teacher)).toBeGreaterThan(100);
		expect(ratio(student0)).toBeLessThan(10);
	});
	it('one word: the sampled word is Canberra; the student first approaches the teacher, then overshoots', () => {
		expect(targets.one[at('Canberra')]).toBe(1);
		const d = distance('one');
		const low = d.indexOf(Math.min(...d));
		expect(low).toBeGreaterThan(0);
		expect(low).toBeLessThan(STEPS / 2);
		expect(d[STEPS]).toBeGreaterThan(3 * d[low]);
		expect(runs.one[STEPS][at('Canberra')]).toBeGreaterThan(teacher[at('Canberra')] + 0.2);
	});
	it('64 words: close to the teacher; probabilities: closer still', () => {
		const end = (s: 'one' | 'many' | 'all') => distance(s)[STEPS];
		expect(end('many')).toBeLessThan(end('one') / 5);
		expect(end('all')).toBeLessThan(end('many'));
		runs.all[STEPS].forEach((p, i) => expect(Math.abs(p - teacher[i])).toBeLessThan(0.02));
	});
	it('in the 17 × 24 example the teacher flags one token only', () => {
		expect(feedback.filter((f) => f.teacher < 0.1).map((f) => f.token)).toEqual(['58']);
		feedback.filter((f) => f.token !== '58').forEach((f) => expect(f.teacher).toBeGreaterThan(0.9));
	});
});
