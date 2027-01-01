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
