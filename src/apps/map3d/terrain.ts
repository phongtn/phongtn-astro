/** Data and geometry of a layered map: height grid, contour loops, route. No DOM, no Three.js. */

export type Pt = [number, number];
/** map x, map y, km, metres, minutes since the start */
export type RouteRow = [number, number, number, number, number];

export interface Way {
	id: string;
	name: string;
	kind: string;
	km: number;
	el: number;
	u?: number;
	v?: number;
	minor?: boolean;
	lake?: boolean;
	top?: boolean;
}

export interface MapData {
	km: number;
	n: number;
	base: number;
	step: number;
	bands: number;
	scale: number;
	offset: number;
	grid: string;
	route: RouteRow[];
	lakes: string;
	way: Way[];
	stats: { km: number; up: number; sec: number };
	t0: number;
}

/** Side of the map square in the units used by the route and the lakes. */
export const MAP = 660;
const MIN_ISLAND = 13;

export interface Band {
	level: number;
	shapes: { outer: Pt[]; holes: Pt[][] }[];
}

const area = (p: Pt[]) => {
	let s = 0;
	for (let i = 0, j = p.length - 1; i < p.length; j = i++)
		s += (p[j]![0] - p[i]![0]) * (p[j]![1] + p[i]![1]);
	return s / 2;
};

const inside = (p: Pt[], [x, y]: Pt) => {
	let c = false;
	for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
		const a = p[i]!;
		const b = p[j]!;
		if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
	}
	return c;
};

export function createTerrain(data: MapData) {
	const N = data.n;
	const W = N + 1;
	const raw = atob(data.grid);
	const grid = new Float32Array(W * W);
	for (let k = 0; k < grid.length; k++)
		grid[k] = (raw.charCodeAt(2 * k) | (raw.charCodeAt(2 * k + 1) << 8)) / data.scale + data.offset;
	const at = (i: number, j: number) => grid[j * W + i]!;

	function elev(x: number, y: number) {
		const gx = Math.max(0, Math.min(N - 1e-4, (x / MAP) * N));
		const gy = Math.max(0, Math.min(N - 1e-4, (y / MAP) * N));
		const i = Math.floor(gx);
		const j = Math.floor(gy);
		const fx = gx - i;
		const fy = gy - j;
		const a = at(i, j);
		const b = at(i + 1, j);
		const c = at(i, j + 1);
		return a + (b - a) * fx + (c - a) * fy + (a - b - c + at(i + 1, j + 1)) * fx * fy;
	}

	/** Marching squares. `closed` pads the grid so that every line closes along the map edge. */
	function contour(level: number, closed: boolean) {
		const P = closed ? 1 : 0;
		const G = W + 2 * P;
		const val = (i: number, j: number) => {
			const a = i - P;
			const b = j - P;
			return a < 0 || b < 0 || a > N || b > N ? level - 1e4 : at(a, b);
		};
		const pos = (i: number) => (Math.max(0, Math.min(N, i - P)) / N) * MAP;
		const pts = new Map<number, Pt>();
		const adj = new Map<number, number[]>();
		const push = (a: number, b: number) => {
			const l = adj.get(a);
			if (l) l.push(b);
			else adj.set(a, [b]);
		};
		const link = (a: number, b: number) => {
			push(a, b);
			push(b, a);
		};
		const edge = (i: number, j: number, across: boolean) => {
			const key = (j * G + i) * 2 + (across ? 0 : 1);
			if (!pts.has(key)) {
				const a = val(i, j);
				const b = across ? val(i + 1, j) : val(i, j + 1);
				const t = Math.max(0, Math.min(1, (level - a) / (b - a)));
				const x = pos(i);
				const y = pos(j);
				pts.set(key, [
					x + (across ? pos(i + 1) - x : 0) * t,
					y + (across ? 0 : pos(j + 1) - y) * t,
				]);
			}
			return key;
		};
		for (let j = 0; j < G - 1; j++)
			for (let i = 0; i < G - 1; i++) {
				const code =
					(val(i, j) >= level ? 8 : 0) |
					(val(i + 1, j) >= level ? 4 : 0) |
					(val(i + 1, j + 1) >= level ? 2 : 0) |
					(val(i, j + 1) >= level ? 1 : 0);
				if (code === 0 || code === 15) continue;
				const T = () => edge(i, j, true);
				const B = () => edge(i, j + 1, true);
				const L = () => edge(i, j, false);
				const R = () => edge(i + 1, j, false);
				if (code === 1 || code === 14) link(L(), B());
				else if (code === 2 || code === 13) link(B(), R());
				else if (code === 3 || code === 12) link(L(), R());
				else if (code === 4 || code === 11) link(T(), R());
				else if (code === 6 || code === 9) link(T(), B());
				else if (code === 7 || code === 8) link(T(), L());
				else {
					const mid = (val(i, j) + val(i + 1, j) + val(i + 1, j + 1) + val(i, j + 1)) / 4 >= level;
					if ((code === 5) === mid) {
						link(T(), L());
						link(B(), R());
					} else {
						link(T(), R());
						link(L(), B());
					}
				}
			}
		const seen = new Set<number>();
		const lines: Pt[][] = [];
		const walk = (start: number) => {
			const line = [start];
			seen.add(start);
			let cur = start;
			for (;;) {
				const next = adj.get(cur)!.find((k) => !seen.has(k));
				if (next === undefined) break;
				seen.add(next);
				line.push(next);
				cur = next;
			}
			lines.push(
				smooth(
					line.map((k) => pts.get(k)!),
					closed,
				),
			);
		};
		if (!closed) for (const [k, l] of adj) if (l.length === 1 && !seen.has(k)) walk(k);
		for (const k of adj.keys()) if (!seen.has(k)) walk(k);
		return lines.filter((l) => l.length > 4);
	}

	/** Drops points that add nothing, then rounds the corners once, except on the map edge. */
	function smooth(p: Pt[], loop: boolean): Pt[] {
		const out: Pt[] = [];
		for (const q of p) {
			const l = out[out.length - 1];
			if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1.1) out.push(q);
		}
		const n = out.length;
		return out.map((a, i) => {
			const onEdge = a[0] < 0.01 || a[1] < 0.01 || a[0] > MAP - 0.01 || a[1] > MAP - 0.01;
			if (onEdge || (!loop && (i === 0 || i === n - 1))) return a;
			const b = out[(i - 1 + n) % n]!;
			const c = out[(i + 1) % n]!;
			return [a[0] / 2 + (b[0] + c[0]) / 4, a[1] / 2 + (b[1] + c[1]) / 4];
		});
	}

	const bands: Band[] = [];
	for (let b = 0; b < data.bands; b++) {
		const level = data.base + b * data.step;
		const loops = contour(level, true)
			.filter((l) => {
				const xs = l.map((q) => q[0]);
				const ys = l.map((q) => q[1]);
				return (
					Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) >=
					MIN_ISLAND
				);
			})
			.map((p) => ({ p, a: Math.abs(area(p)) }))
			.sort((a, c) => c.a - a.a);
		const shapes: (Band["shapes"][number] & { a: number })[] = [];
		loops.forEach((l, i) => {
			const around = loops.slice(0, i).filter((o) => inside(o.p, l.p[0]!));
			if (around.length % 2 === 0) shapes.push({ outer: l.p, holes: [], a: l.a });
			else {
				const parent = around[around.length - 1]!.p;
				shapes.find((s) => s.outer === parent)?.holes.push(l.p);
			}
		});
		if (!shapes.length) break;
		bands.push({ level, shapes });
	}

	/** The sheet a point lies on: 0 is the base, 1 to bands.length the layers. */
	const bandAt = (x: number, y: number) => {
		const top = Math.max(
			0,
			Math.min(bands.length, Math.floor((elev(x, y) - data.base) / data.step) + 1),
		);
		for (let b = top; b > 0; b--) {
			const hit = bands[b - 1]!.shapes.some(
				(s) => inside(s.outer, [x, y]) && !s.holes.some((h) => inside(h, [x, y])),
			);
			if (hit) return b;
		}
		return 0;
	};

	/** Fine contours, every 20 to 25 m, grouped by the sheet they are printed on. */
	const cuts = data.step >= 100 ? 5 : 2;
	const fineLines = Array.from({ length: bands.length + 1 }, (_, b) => {
		const lines: Pt[][] = [];
		const last = b === bands.length ? 3 * cuts : cuts;
		for (let m = 1; m < last; m++)
			lines.push(...contour(data.base + (b - 1) * data.step + (m * data.step) / cuts, false));
		return lines;
	});

	/** Roomy spots for the printed height of each sheet, away from the course and the place names. */
	function heightMarks() {
		const busy: Pt[] = [
			...data.route.filter((_, i) => i % 6 === 0).map((r): Pt => [r[0], r[1]]),
			...ways.map((w): Pt => [w.x, w.y]),
		];
		const marks: { x: number; y: number; b: number; text: string }[] = [];
		const raw = (x: number, y: number) => Math.floor((elev(x, y) - data.base) / data.step) + 1;
		bands.forEach((band, i) => {
			const b = i + 1;
			const spots: { x: number; y: number; s: number }[] = [];
			for (let y = 16; y < MAP - 10; y += 7)
				for (let x = 26; x < MAP - 26; x += 7) {
					if (raw(x, y) !== b) continue;
					let fits = true;
					for (let u = -18; u <= 18 && fits; u += 6)
						for (const w of [-6, 0, 6]) if (raw(x + u, y + w) !== b) fits = false;
					if (!fits) continue;
					let near = 60;
					for (const q of busy) near = Math.min(near, Math.hypot(x - q[0], y - q[1]));
					if (near > 24) spots.push({ x, y, s: near });
				}
			for (let k = 0; k < 3; k++) {
				let best: (typeof spots)[number] | undefined;
				let top = 0;
				for (const p of spots) {
					let d = 220;
					for (const m of marks)
						d = Math.min(d, Math.hypot(p.x - m.x, p.y - m.y) * (m.b === b ? 1 : 2.5));
					if (d > 90 && p.s + d > top) {
						top = p.s + d;
						best = p;
					}
				}
				if (!best) break;
				marks.push({ x: best.x, y: best.y, b, text: String(band.level) });
			}
		});
		return marks;
	}

	const route = data.route;
	const total = route[route.length - 1]![2];
	/** Interpolated route row at a distance or, with key 4, at a number of minutes. */
	function along(v: number, key: 2 | 4 = 2): RouteRow {
		let a = 0;
		let b = route.length - 1;
		while (b - a > 1) {
			const m = (a + b) >> 1;
			if (route[m]![key] <= v) a = m;
			else b = m;
		}
		const p = route[a]!;
		const q = route[b]!;
		const f = Math.max(0, Math.min(1, (v - p[key]) / Math.max(1e-6, q[key] - p[key])));
		return p.map((x, i) => x + (q[i]! - x) * f) as RouteRow;
	}

	const ways = data.way.map((w) => {
		const p = along(w.km);
		const x = w.u === undefined ? p[0] : w.u * MAP;
		const y = w.v === undefined ? p[1] : w.v * MAP;
		return { ...w, x, y, band: bandAt(x, y) };
	});

	return { bands, bandAt, fineLines, heightMarks, route, total, along, ways, lakes: data.lakes };
}

export type Terrain = ReturnType<typeof createTerrain>;
export type PlacedWay = Terrain["ways"][number];
