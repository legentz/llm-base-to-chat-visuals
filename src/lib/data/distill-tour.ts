/**
 * Guided tour of chapter 7: the lab's next-token toy, with the lab's seed and learning rate. Every
 * sentence of the tour about an outcome is pinned in `distill-tour.spec.ts`.
 */
import { candidates } from './distill.js';
import { empirical, trainStudent } from '#lib/math/distill.js';
import { kl } from '#lib/math/rlhf.js';
import { softmax } from '#lib/math/sampling.js';

export const STEPS = 60;
export const SAMPLES = 64;
const LR = 0.5;
const SEED = 1;
const start = candidates.map((c) => c.student);
export const teacher = softmax(candidates.map((c) => c.teacher));
export const student0 = softmax(start);

export type Signal = 'one' | 'many' | 'all';
/** What the teacher hands over: one word, the shares among 64 words, or its probabilities. */
export const targets: Record<Signal, number[]> = {
	one: empirical(teacher, 1, SEED),
	many: empirical(teacher, SAMPLES, SEED),
	all: teacher
};
const train = (t: readonly number[]) => trainStudent(t, start, STEPS, LR);
export const runs: Record<Signal, number[][]> = {
	one: train(targets.one),
	many: train(targets.many),
	all: train(targets.all)
};
/** Distance of the student from the teacher (KL divergence) after each step. */
export const distance = (s: Signal) => runs[s].map((p) => kl(teacher, p));
