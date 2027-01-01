/** Geometry of the probability ribbons drawn by the guided scenes (pure, so it can be tested). */

export interface Ribbon {
	/** Closed outline, ready for an SVG `d`. */
	d: string;
	/** Centre line, for dots that travel along the ribbon. */
	mid: string;
	/** Thickness at the start, proportional to the probability. */
	width: number;
}

/**
 * Ribbons that leave one block and fan out to one row each. At the start they are stacked without
 * gaps, so their thicknesses add up to `total` whatever the probabilities are: when one answer
 * gains, the others visibly lose. At the row the thickness is scaled to fit `maxEnd`.
 */
export function fan(
	p: readonly number[],
	from: { x: number; cy: number; total: number },
	to: { x: number; ys: readonly number[]; maxEnd: number }
): Ribbon[] {
	let y = from.cy - from.total / 2;
	const mx = (from.x + to.x) / 2;
	const n = (v: number) => v.toFixed(2);
	return p.map((pi, i) => {
		const width = pi * from.total;
		const [a, b] = [y, y + width];
		y = b;
		const half = (pi * to.maxEnd) / 2;
		const [c, d] = [to.ys[i] - half, to.ys[i] + half];
		const m0 = (a + b) / 2;
		return {
			width,
			d: `M${n(from.x)},${n(a)}C${n(mx)},${n(a)} ${n(mx)},${n(c)} ${n(to.x)},${n(c)}L${n(to.x)},${n(d)}C${n(mx)},${n(d)} ${n(mx)},${n(b)} ${n(from.x)},${n(b)}Z`,
			mid: `M${n(from.x)},${n(m0)}C${n(mx)},${n(m0)} ${n(mx)},${n(to.ys[i])} ${n(to.x)},${n(to.ys[i])}`
		};
	});
}

/** S-shaped line between two points. */
export function link(x0: number, y0: number, x1: number, y1: number): string {
	const mx = (x0 + x1) / 2;
	return `M${x0},${y0}C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
}

/** Zigzag spring of `turns` turns between two heights: it stretches as the ends move apart. */
export function spring(x: number, y0: number, y1: number, amp = 7, turns = 6): string {
	const n = turns * 2;
	const pts = Array.from({ length: n + 1 }, (_, i) => {
		const dx = i === 0 || i === n ? 0 : i % 2 ? amp : -amp;
		return `${(x + dx).toFixed(2)},${(y0 + ((y1 - y0) * i) / n).toFixed(2)}`;
	});
	return 'M' + pts.join('L');
}
