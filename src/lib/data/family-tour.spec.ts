import { describe, expect, it } from 'vitest';
import { family, nodeById } from './family.js';
import { focus, sameLabel, undeclared } from './family-tour.js';

describe('guided tour of the case study: what the text says is what the data says', () => {
	it('three models share the label “finetune”, and their documents tell three stories', () => {
		expect(sameLabel).toEqual(['chat', 'guard', 'abliterated']);
		const stories = sameLabel.map((id) => nodeById.get(id)!.docs);
		expect(stories).toEqual([
			'distilled from larger Qwen3 models',
			'SFT for one task',
			'refusal direction edited out'
		]);
	});
	it('only the DeepSeek model has a parent that the Hub does not show', () => {
		expect(undeclared.id).toBe('deepseek');
		expect(undeclared.hub).toBeNull();
		expect(family.filter((n) => n.parents.some((p) => p.in === 'docs'))).toHaveLength(1);
	});
	it('the Cantonese model is filed as a merge of the base and the chat model', () => {
		const n = nodeById.get('cantonese')!;
		expect(n.hub).toBe('merge');
		expect(n.parents.map((p) => p.from)).toEqual(['base', 'chat']);
		expect(n.known).toContain('784 million tokens');
	});
	it('nine models, and every id in focus exists', () => {
		expect(family).toHaveLength(9);
		for (const ids of Object.values(focus))
			for (const id of ids) expect(nodeById.has(id)).toBe(true);
	});
});
