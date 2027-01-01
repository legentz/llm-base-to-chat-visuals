import type { Tween } from 'svelte/motion';
import { prefersReducedMotion } from 'svelte/motion';

/**
 * Runs the little animations of a guided tour. Entering a step starts a new one and silently ends
 * the previous one, so skipping ahead or going back can never leave two of them fighting.
 */
export class Player {
	/** True while the scene is moving on its own. */
	moving = $state(false);
	#visit = 0;

	/** `script` checks `alive()` after every wait and stops as soon as it turns false. */
	async play(script: (alive: () => boolean) => Promise<void> | void): Promise<void> {
		const me = ++this.#visit;
		const alive = () => me === this.#visit;
		this.moving = true;
		await script(alive);
		if (alive()) this.moving = false;
	}
	stop() {
		this.#visit++;
		this.moving = false;
	}
	/** Durations collapse to zero when the reader asks for less motion. */
	ms = (t: number) => (prefersReducedMotion.current ? 0 : t);
	wait = (t: number) => new Promise<void>((done) => setTimeout(done, this.ms(t)));
	/** Always start from the same place: a step looks the same whichever way the reader got there. */
	async slide<T>(tween: Tween<T>, from: T, to: T, duration: number) {
		await tween.set(from, { duration: 0 });
		await tween.set(to, { duration: this.ms(duration) });
	}
}
