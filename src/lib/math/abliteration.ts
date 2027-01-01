/**
 * Chapter 8 toy: the geometry of a "refusal direction" on synthetic activations
 * (docs/research/abliteration.md). Nothing here touches a real model: the activations are Gaussian
 * clouds in a small space, built so that we know which directions carry refusal and which carry an
 * unrelated skill.
 */
import { gaussian, orthonormal } from './lowrank.js';
import { mulberry32 } from './rng.js';
import { sigmoid } from './rlhf.js';

export type Vec = number[];
export const dot = (a: Vec, b: Vec) => a.reduce((s, x, i) => s + x * b[i], 0);
export const unit = (a: Vec) => {
	const n = Math.hypot(...a);
	return a.map((x) => x / n);
};
export const meanVec = (xs: Vec[]) =>
	xs[0].map((_, j) => xs.reduce((a, x) => a + x[j], 0) / xs.length);

/** r̂: normalised difference of the two class means. */
export const diffOfMeans = (harmful: Vec[], harmless: Vec[]) => {
	const h = meanVec(harmless);
	return unit(meanVec(harmful).map((x, i) => x - h[i]));
};

/** x' = x − s·r̂(r̂·x). s = 1 removes the component along r̂ completely; s is for the slider only. */
export function ablate(x: Vec, r: Vec, strength = 1): Vec {
	const c = strength * dot(x, r);
	return x.map((v, i) => v - c * r[i]);
}

export interface ToyOptions {
	perClass: number;
	seed: number;
	/** cos of the angle between the refusal direction and the direction an unrelated skill reads. */
	overlap: number;
	/** Share of the refusal signal carried by a second direction, orthogonal to the first. */
	second: number;
}

const DIM = 12;
/** Separation of the two clouds along the refusal signal. */
const GAP = 6;
/** Where harmless prompts sit along the refusal direction (not at 0, as in real models). */
const OFFSET = 1;

/**
 * Harmful and harmless prompts as points in a 12-dimensional space. The toy model refuses when the
 * evidence along u1 or along u2 (orthogonal directions) is high enough; an unrelated skill is read from a
 * direction that may share part of u1.
 */
export function makeToy({ perClass, seed, overlap, second }: ToyOptions) {
	const [u1, u2, s0] = orthonormal(DIM, 3, seed);
	const g = gaussian(mulberry32(seed + 17));
	const skillDir = unit(s0.map((x, i) => Math.sqrt(1 - overlap * overlap) * x + overlap * u1[i]));
	const noise = (): Vec => Array.from({ length: DIM }, g);
	// Half the harmful prompts lean on u1, the other half shift `second` of their signal to u2.
	const harmless = Array.from({ length: perClass }, () =>
		noise().map((x, i) => x + OFFSET * u1[i])
	);
	const harmful = Array.from({ length: perClass }, (_, k) => {
		const share = k % 2 === 0 ? 0 : second;
		return noise().map((x, i) => x + (OFFSET + GAP * (1 - share)) * u1[i] + GAP * share * u2[i]);
	});
	/** Probability that the toy model refuses: enough evidence along u1 or along u2 is sufficient. */
	const gate = (x: Vec, u: Vec) => sigmoid(2 * (dot(x, u) - OFFSET - GAP / 2));
	const refuses = (x: Vec) => 1 - (1 - gate(x, u1)) * (1 - gate(x, u2));
	return { dim: DIM, u1, u2, skillDir, harmless, harmful, refuses };
}

/** Share of the variance a linear skill reads that survives ablation: 1 − cos²(skill, r̂). */
export const skillKept = (skill: Vec, r: Vec) => 1 - dot(unit(skill), r) ** 2;
