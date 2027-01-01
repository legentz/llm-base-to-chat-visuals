import { describe, expect, it } from 'vitest';
import { pct, sci } from './format.js';

describe('format', () => {
	it('never shows a positive probability as zero', () => {
		expect(pct(6.2e-10)).toBe('<0.05%');
		expect(pct(0.0004)).toBe('<0.05%');
		expect(pct(0.0005)).toBe('0.1%');
		expect(pct(0)).toBe('0.0%');
		expect(pct(0.4216)).toBe('42.2%');
	});
	it('prints small numbers in scientific notation', () => {
		expect(sci(6.2e-10)).toBe('6.2 × 10⁻¹⁰');
	});
});
