import { describe, expect, it } from 'vitest';
import { chapters } from '../chapters.js';
import { family, nodeById } from './family.js';
import { referenceById } from './references.js';

describe('family tree', () => {
	it('parents, chapters and references exist', () => {
		for (const n of family) {
			for (const p of n.parents) expect(nodeById.has(p.from)).toBe(true);
			for (const s of [n.chapter, ...(n.alsoIn ?? [])])
				expect(chapters.some((c) => c.slug === s)).toBe(true);
			for (const id of [n.card, ...n.cites]) if (id) expect(referenceById.has(id)).toBe(true);
		}
	});
	it('a node without a Hub relation has no edge in the Hub view', () => {
		for (const n of family) expect(n.parents.some((p) => p.in === 'both')).toBe(n.hub !== null);
	});
	it('the modified-refusal model is never linked', () => {
		expect(nodeById.get('abliterated')!.card).toBeUndefined();
	});
});
