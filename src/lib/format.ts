/** Percentages for probabilities: a positive value never prints as 0. */
export function pct(p: number, digits = 1): string {
	const floor = 0.5 * 10 ** -digits;
	if (p > 0 && 100 * p < floor) return `<${floor}%`;
	return `${(100 * p).toFixed(digits)}%`;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** Scientific notation with real superscripts: 6.2 × 10⁻¹⁰. */
export function sci(x: number, digits = 1): string {
	const [m, e] = x.toExponential(digits).split('e');
	const n = Number(e);
	const exp = [...String(Math.abs(n))].map((d) => SUP[Number(d)]).join('');
	return `${m} × 10${n < 0 ? '⁻' : ''}${exp}`;
}
