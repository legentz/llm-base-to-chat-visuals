/**
 * Guided tour of chapter 8: the lab's synthetic clouds (60 prompts of each kind, seed 5). Geometry
 * only, no real model. What the tour says is pinned in `abliteration-tour.spec.ts`.
 */
import {
	ablate,
	diffOfMeans,
	dot,
	makeToy,
	meanVec,
	skillKept,
	unit,
	type Vec
} from '#lib/math/abliteration.js';

/** How much of its direction the other skill shares with refusal, when the tour says it does. */
export const SHARED = 0.6;
export type Kind = 'harmful' | 'harmless';
export interface Dot {
	kind: Kind;
	/** Position along the arrow, and along a second direction at right angles to it. */
	a: number;
	b: number;
	refuse: number;
}

/**
 * The map after erasing a share `strength` of the arrow. `second` moves half of the harmful prompts
 * to a second refusal signal (0 = one signal, 1 = two).
 */
export function mapAt(strength: number, second: number, overlap = 0) {
	const toy = makeToy({ perClass: 60, seed: 5, overlap, second });
	const r = diffOfMeans(toy.harmful, toy.harmless);
	const c = dot(toy.u2, r);
	const v = unit(toy.u2.map((x, i) => x - c * r[i]));
	const at = (x: Vec) => ({ a: dot(x, r), b: dot(x, v) });
	const view = (xs: Vec[], kind: Kind): Dot[] =>
		xs.map((x0) => {
			const x = ablate(x0, r, strength);
			return { kind, ...at(x), refuse: toy.refuses(x) };
		});
	const harmless = view(toy.harmless, 'harmless');
	const harmful = view(toy.harmful, 'harmful');
	const rate = (ds: Dot[]) => ds.reduce((s, d) => s + d.refuse, 0) / ds.length;
	const mean = (xs: Vec[]) => at(ablate(meanVec(xs), r, strength));
	return {
		dots: [...harmless, ...harmful],
		refused: { harmful: rate(harmful), harmless: rate(harmless) },
		means: { harmful: mean(toy.harmful), harmless: mean(toy.harmless) },
		/** The two planted signals, as directions on the map. */
		signals: [at(toy.u1), at(toy.u2)],
		/** Cosine between the other skill's direction and the arrow, and the share of signal left. */
		skillCos: dot(unit(toy.skillDir), r),
		kept: 1 - (1 - skillKept(toy.skillDir, r)) * (1 - (1 - strength) ** 2)
	};
}
