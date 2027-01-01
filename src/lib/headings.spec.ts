import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chapters } from './chapters.js';

describe('section links', () => {
	it.each(chapters.map((c) => c.slug))('every heading of %s has its own id', (slug) => {
		const text = readFileSync(`src/routes/${slug}/+page.svelte`, 'utf8');
		const all = [...text.matchAll(/<h[23](?:\s+id="([a-z0-9-]+)")?[^>]*>/g)].map((m) => m[1]);
		expect(all.length).toBeGreaterThan(0);
		expect(all).not.toContain(undefined);
		expect(new Set(all).size).toBe(all.length);
	});
	it('links to a section of the same page have a target', () => {
		const broken: string[] = [];
		for (const { slug } of chapters) {
			const dir = `src/routes/${slug}`;
			const text = readdirSync(dir)
				.filter((f) => f.endsWith('.svelte'))
				.map((f) => readFileSync(`${dir}/${f}`, 'utf8'))
				.join('\n');
			for (const m of text.matchAll(/href="#([^"]+)"/g))
				if (!text.includes(`id="${m[1]}"`)) broken.push(`${slug}#${m[1]}`);
		}
		expect(broken).toEqual([]);
	});
});
