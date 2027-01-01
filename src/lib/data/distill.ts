/**
 * ILLUSTRATIVE data for the chapter 7 next-token toy: hand-written candidate tokens with assigned
 * teacher and student logits, not values read from a real model.
 */
export const context = 'The capital of Australia is';

export const candidates = [
	{ token: 'Canberra', teacher: 4, student: 1 },
	{ token: 'Sydney', teacher: 2.2, student: 2.2 },
	{ token: 'located', teacher: 2, student: 0.8 },
	{ token: 'Melbourne', teacher: 1.2, student: 1.6 },
	{ token: 'the', teacher: 0.8, student: 0.6 },
	{ token: 'banana', teacher: -3, student: 0.2 }
] as const;

/**
 * ILLUSTRATIVE: one student answer to 17 × 24 with a slip (4 × 17 is 68, not 58), and a hand-written
 * probability the teacher gives each token after the text before it. Used to compare feedback per
 * answer (chapter 6) with feedback per token (chapter 7).
 */
export const feedback = [
	{ token: '340', teacher: 0.91 },
	{ token: '+', teacher: 0.98 },
	{ token: '58', teacher: 0.01 },
	{ token: '=', teacher: 0.97 },
	{ token: '\\boxed{398}', teacher: 0.94 }
];
export const studentAnswer = feedback.map((f) => f.token).join(' ');
