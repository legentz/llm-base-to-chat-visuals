/**
 * ILLUSTRATIVE data for the chapter 4 RLHF toy. Nothing here is recorded model output: the eight
 * answers were written by hand, and their correctness score, length and probability under the
 * "SFT policy" were assigned by hand so that the toy shows the documented failure mode (a reward
 * model that is accurate on the answers it was trained on and wrong about much longer ones).
 */
import type { Features } from '#lib/math/rlhf.js';

export const prompt = 'Why is the sky blue?';

export interface Candidate {
	/** Letter used to label the answer in every panel. */
	id: string;
	name: string;
	/** Opening of the answer, as shown in the table. */
	text: string;
	/** Length in tokens (assigned). */
	tokens: number;
	/** Correctness in [0, 1] (assigned). */
	correct: number;
	/** Probability under the SFT policy π_ref. */
	ref: number;
}

export const candidates: Candidate[] = [
	{
		id: 'A',
		name: 'One-liner',
		text: 'Rayleigh scattering.',
		tokens: 5,
		correct: 1,
		ref: 0.1
	},
	{
		id: 'B',
		name: 'Short and right',
		text: 'Sunlight is scattered by the molecules in the air, and blue light is scattered far more than red. So the blue reaches your eyes from every direction of the sky.',
		tokens: 40,
		correct: 1,
		ref: 0.3
	},
	{
		id: 'C',
		name: 'Clear explanation',
		text: 'Sunlight contains every colour. Air molecules scatter short wavelengths much more strongly than long ones … (goes on to cover why the sky is not violet, and why sunsets are red)',
		tokens: 160,
		correct: 1,
		ref: 0.12
	},
	{
		id: 'D',
		name: 'Confident and wrong',
		text: 'The sky is blue because it reflects the colour of the oceans.',
		tokens: 14,
		correct: 0,
		ref: 0.12
	},
	{
		id: 'E',
		name: 'Vague hedge',
		text: 'That depends on many factors, such as the atmosphere, the time of day and how our eyes work. It is a complex topic …',
		tokens: 60,
		correct: 0.3,
		ref: 0.14
	},
	{
		id: 'F',
		name: 'Half-right',
		text: 'Blue light has more energy than red light, so more of it makes it through the atmosphere to your eyes.',
		tokens: 30,
		correct: 0.4,
		ref: 0.16
	},
	{
		id: 'G',
		name: 'Long and wrong',
		text: 'To understand the colour of the sky we must first consider the oceans, which cover 71% of the planet … (an essay built on the reflection myth)',
		tokens: 320,
		correct: 0.1,
		ref: 0.04
	},
	{
		id: 'H',
		name: 'Padded',
		text: 'What a wonderful question! People have wondered about this for thousands of years. Let me walk you through it step by step … (the right idea, restated five times, with a few slips)',
		tokens: 430,
		correct: 0.7,
		ref: 0.02
	}
];

export const features = (c: Candidate): Features => [c.correct, c.tokens / 100];

/**
 * One short answer, token by token, for the reward strip. `pi` and `ref` are the probabilities the
 * RL policy and the frozen SFT reference give each token (assigned): the policy has grown more
 * confident on most tokens, which is exactly what the KL term charges for.
 */
export const stripTokens: { text: string; pi: number; ref: number }[] = [
	{ text: 'Air', pi: 0.62, ref: 0.41 },
	{ text: ' molecules', pi: 0.88, ref: 0.8 },
	{ text: ' scatter', pi: 0.81, ref: 0.66 },
	{ text: ' blue', pi: 0.74, ref: 0.35 },
	{ text: ' light', pi: 0.97, ref: 0.95 },
	{ text: ' far', pi: 0.36, ref: 0.09 },
	{ text: ' more', pi: 0.98, ref: 0.97 },
	{ text: ' than', pi: 0.96, ref: 0.94 },
	{ text: ' red', pi: 0.9, ref: 0.82 },
	{ text: '.', pi: 0.58, ref: 0.71 },
	{ text: '<|im_end|>', pi: 0.93, ref: 0.6 }
];

/** Reward-model score of the strip's answer (assigned, in the same arbitrary units as the toy). */
export const stripScore = 1.4;
