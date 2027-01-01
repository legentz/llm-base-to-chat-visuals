/** Guided tour of chapter 10: which models each step talks about. Pinned in `family-tour.spec.ts`. */
import { family } from './family.js';

/** Three different operations, one label on the Hub. */
export const sameLabel = family.filter((n) => n.hub === 'finetune').map((n) => n.id);
/** Parent named only in the card's text. */
export const undeclared = family.filter((n) => n.parents.some((p) => p.in === 'docs'))[0];
export const focus = {
	root: ['base'],
	chat: ['base', 'chat'],
	crowd: family.map((n) => n.id),
	label: sameLabel,
	missing: ['base', undeclared.id],
	merge: ['base', 'chat', 'cantonese'],
	loop: family.map((n) => n.id)
} satisfies Record<string, string[]>;
