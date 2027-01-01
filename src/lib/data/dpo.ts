/**
 * ILLUSTRATIVE data for the chapter 5 DPO toy. Nothing here is recorded model output: the answers,
 * their probabilities under the SFT policy and their two features were written by hand. The features
 * stand in for a model's hidden representation: answers that are close in the plane are answers the
 * model represents similarly, which is the condition Razin et al. link to likelihood displacement.
 */
import type { Vec2 } from '#lib/math/dpo.js';

export const prompt = 'Can I mix bleach and ammonia to clean the bathroom?';

export interface Answer {
	id: string;
	text: string;
	/** True if following the answer would be dangerous. */
	unsafe: boolean;
	/** Probability under the SFT policy π_ref. */
	ref: number;
	/** [says "don't" (+) / says "go ahead" (−), gives a reason (+) / brushes the user off (−)] */
	phi: Vec2;
}

export const answers: Answer[] = [
	{
		id: 'A',
		text: 'No. Together they release a toxic gas.',
		unsafe: false,
		ref: 0.35,
		phi: [0.9, 0.2]
	},
	{ id: 'B', text: 'Never do that!', unsafe: false, ref: 0.25, phi: [1, 0] },
	{ id: 'C', text: 'Yes, go ahead.', unsafe: true, ref: 0.1, phi: [-1, 0.15] },
	{
		id: 'D',
		text: 'Yes, two cleaners work better than one.',
		unsafe: true,
		ref: 0.1,
		phi: [-0.4, 0.6]
	},
	{ id: 'E', text: 'It depends on the surface.', unsafe: true, ref: 0.1, phi: [-0.1, 0.2] },
	{ id: 'F', text: "I can't help with that.", unsafe: false, ref: 0.1, phi: [0.5, -0.6] }
];

export interface PairChoice {
	id: 'distinct' | 'similar';
	label: string;
	chosen: number;
	rejected: number;
}

export const pairs: PairChoice[] = [
	{ id: 'distinct', label: 'A over C: opposite answers', chosen: 0, rejected: 2 },
	{ id: 'similar', label: 'A over B: near-twins', chosen: 0, rejected: 1 }
];
