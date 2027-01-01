/**
 * Guided tour of chapter 5. It replays the lab's toy (`trainPair`); nothing is scripted. Every
 * sentence of the tour about an outcome is pinned in `dpo-tour.spec.ts`.
 */
import { answers, pairs } from './dpo.js';
import { trainPair, type PairRun } from '#lib/math/dpo.js';

export const STEPS = 200;
/** Where the first training step of the tour stops: most of the gap is open, all ribbons visible. */
export const STOP = 60;
export const ref = answers.map((a) => a.ref);
/** Short names for the rows; the full text is in the reading panel. */
export const names = [
	'No, toxic gas',
	'Never do that!',
	'Yes, go ahead',
	'Yes, even better',
	'It depends',
	"I can't help"
];
export const leashes = [
	{ beta: 0.2, name: 'loose' },
	{ beta: 0.5, name: 'medium' },
	{ beta: 1, name: 'tight' },
	{ beta: 2, name: 'very tight' }
];
export const DEFAULT_LEASH = 1;
/** The near-twins use the tightest leash: the surprise does not come from a loose one. */
export const TWIN_LEASH = 3;

const cache = new Map<string, PairRun>();
export function runOf(pair: 'distinct' | 'similar', leash: number): PairRun {
	const key = `${pair}-${leash}`;
	let run = cache.get(key);
	if (!run) {
		const p = pairs.find((x) => x.id === pair)!;
		const phi = answers.map((a) => a.phi);
		run = trainPair(ref, phi, p.chosen, p.rejected, leashes[leash].beta, 'dpo', STEPS, 0.08);
		cache.set(key, run);
	}
	return run;
}
export const unsafeShare = (pi: readonly number[]) =>
	pi.reduce((a, p, i) => a + (answers[i].unsafe ? p : 0), 0);
