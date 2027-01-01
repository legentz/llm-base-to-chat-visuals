/**
 * Guided tour of chapter 3: the lab's 24 × 24 toy (same target, learning rate and seed), plus sizes of
 * the real Qwen3-8B from `lora.ts`. What the tour says is pinned in `lora-tour.spec.ts`.
 */
import {
	loraParams,
	presetModules,
	qwen3_8b,
	totalBytes,
	totalParams,
	trainableParams,
	trainingMemory
} from '#lib/math/lora.js';
import {
	bestRankError,
	lowRankTarget,
	trainFactorization,
	type Trajectory
} from '#lib/math/lowrank.js';

export const N = 24;
export const STEPS = 300;
export const target = lowRankTarget(
	N,
	Array.from({ length: N }, (_, i) => 3 * 0.8 ** i),
	5
);
export const WIDTHS = [1, 2, 4, 8];
export const DEFAULT_WIDTH = 2;
const cache = new Map<number, Trajectory>();
export function runOf(width: number): Trajectory {
	let run = cache.get(width);
	if (!run) cache.set(width, (run = trainFactorization(target, width, STEPS, 0.035)));
	return run;
}
export const floorOf = (width: number) => bestRankError(target.sigmas, width);
/** Numbers in the two strips, against the n × n of the full grid. */
export const stripNumbers = (width: number) => 2 * N * width;

/** The real thing: one 4096 × 4096 matrix of Qwen3-8B, and the whole model at width 16. */
export const REAL_WIDTH = 16;
const q = qwen3_8b.linears[0];
const adapters = trainableParams(qwen3_8b, REAL_WIDTH, presetModules['all-linear']);
export const real = {
	total: totalParams(qwen3_8b),
	side: q.dIn,
	matrix: q.dIn * q.dOut,
	strips: loraParams(REAL_WIDTH, q),
	adapters,
	fullGB: totalBytes(trainingMemory('full', qwen3_8b, 0)) / 1e9,
	loraGB: totalBytes(trainingMemory('lora', qwen3_8b, adapters)) / 1e9
};
