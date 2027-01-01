import { describe, expect, it } from 'vitest';
import { feedback, studentAnswer } from './distill.js';
import { checkers } from './rlvr.js';

describe('one answer, two kinds of feedback (chapters 6 and 7)', () => {
	it('the checker rejects the answer, whose sum is right apart from the slip', () => {
		expect(checkers.strict(studentAnswer)).toBe(0);
		expect(checkers.strict(studentAnswer.replace('58', '68').replace('398', '408'))).toBe(1);
		expect(340 + 58).toBe(398);
		expect(17 * 20 + 17 * 4).toBe(408);
	});
	it('only the slip is unlikely for the teacher', () => {
		expect(feedback.filter((f) => f.teacher < 0.1).map((f) => f.token)).toEqual(['58']);
	});
});
