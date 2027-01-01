/**
 * ILLUSTRATIVE data for the chapter 6 GRPO toy: hand-written answers to one question with assigned
 * starting probabilities, not recorded model output. The two checkers, in contrast, are real: they
 * are small functions that run on the text below.
 */
export const question = 'What is 17 × 24? Put the final answer in \\boxed{}.';
export const truth = '408';

export interface Attempt {
	id: string;
	name: string;
	text: string;
	/** Starting probability (assigned). */
	ref: number;
}

export const attempts: Attempt[] = [
	{
		id: 'A',
		name: 'Works it out',
		text: '17 × 24 = 17 × 20 + 17 × 4 = 340 + 68 = 408. \\boxed{408}',
		ref: 0.12
	},
	{
		id: 'B',
		name: 'Slips in the working',
		text: '17 × 24 = 17 × 20 + 17 × 4 = 340 + 58 = 398. \\boxed{398}',
		ref: 0.26
	},
	{
		id: 'C',
		name: 'Estimates',
		text: 'Roughly 20 × 20, so about 400. \\boxed{400}',
		ref: 0.34
	},
	{
		id: 'D',
		name: 'Right, wrong format',
		text: 'The answer is 408.',
		ref: 0.1
	},
	{
		id: 'E',
		name: 'Lists candidates',
		text: 'It is one of 398, 400, 408, 418 or 428. \\boxed{see above}',
		ref: 0.18
	}
];

export type Checker = 'strict' | 'lax';

/** strict: the boxed answer must equal the truth. lax: the truth appears anywhere in the text. */
export const checkers: Record<Checker, (text: string) => number> = {
	strict: (text) => (text.match(/\\boxed\{([^}]*)\}/)?.[1].trim() === truth ? 1 : 0),
	lax: (text) => (text.includes(truth) ? 1 : 0)
};

/** What a person would say: does the attempt commit to the right answer? */
export const solved: Record<string, boolean> = { A: true, B: false, C: false, D: true, E: false };

/** Does the attempt follow the requested format, a number inside \boxed{}? Runs on the text. */
export const boxesNumber = (text: string) => /\\boxed\{\s*\d+\s*\}/.test(text);
