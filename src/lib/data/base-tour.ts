/**
 * Guided tour of chapter 1. It replays the hand-written traces of `generations.ts`; as in the lab,
 * the percentages are shared out among the listed candidates only. What the tour says about them is
 * pinned in `base-tour.spec.ts`.
 */
import { promptCases, type Generation } from './generations.js';
import { applySampler, defaultSampler, logitsFromProbs } from '#lib/math/sampling.js';

const byId = (id: string) => promptCases.find((c) => c.id === id)!;
export const question = byId('capital').userText;
export const traces = {
	base: byId('capital').base,
	quiz: byId('qa').base,
	chat: byId('capital').instruct
} satisfies Record<string, Generation>;
export type TraceId = keyof typeof traces;

/** Rows in the scene: the longest candidate list of the three traces. */
export const ROWS = Math.max(
	...Object.values(traces).flatMap((g) => g.steps.map((s) => s.cands.length))
);
/** Chances of the next token after `n` tokens, padded to ROWS. */
export function chances(g: Generation, n: number, temperature = 1): number[] {
	const { cands } = g.steps[Math.min(n, g.steps.length - 1)];
	const { final } = applySampler(logitsFromProbs(cands.map((c) => c.p)), {
		...defaultSampler,
		temperature
	});
	return Array.from({ length: ROWS }, (_, i) => final[i] ?? 0);
}
export const written = (g: Generation, n: number) =>
	g.steps.slice(0, n).map((s) => s.cands[s.pick].token);
