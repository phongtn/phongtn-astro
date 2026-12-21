// The cinematic timeline behind the "Bắt đầu" button: a playhead sweeps from
// Asgard (965) to the convergence of Avengers: Doomsday. Lifelines grow while
// a character lives, end with a cross when they die; events light up in their
// universe's lane and cause → effect arrows connect them.

import {
	END,
	ERAS,
	LANES,
	LINKS,
	LIVES,
	type LaneId,
	type Life,
	MOMENTS,
	SHIFTS,
	type Shift,
	type When,
	ZONE,
	unitOf,
	yearOf,
} from "./chronicle";
import { type Db, db, filmEn, filmVn, imgSrc } from "./db";
import { PORTRAITS, eraCrop } from "./eras";

export interface Host {
	spoiler(): number;
	setSpoiler(level: number): void;
	open(key: string): void;
	/** Rich hover card for a person at a given in-universe year. */
	card?(id: string, when?: number): string;
	syncModal?(): void;
	onClose?(): void;
}

interface Ev {
	id: string;
	ref: string;
	lane: LaneId | "D";
	u: number;
	key: boolean;
	film: string;
	title: string;
	date: string;
	text: string;
	effect: string;
	tag: string;
	z: number;
	cast: string[];
}

interface Line {
	life: Life;
	row: number;
	start: number;
	approx: boolean;
	end: number; // unit where the line stops (death, exit, world end)
	endKind: "death" | "exit" | "unsure" | "fade" | "none";
	worldEnd: boolean;
	endText: string;
	/** Longer cause for the hover card, and the moment it happens in. */
	how: string;
	evId: string;
	back: number | null;
	backText: string;
}

const DEATH = "#ff5d6c";
const GOLD = "#ffd166";
const DOOM = "#70f6ad";
const SPEEDS = [0.5, 1, 2, 4];
const RATE = 1.25; // axis units per second at 1×
const CORE_LIVES = new Set([
	"variant",
	"thor",
	"loki",
	"steve",
	"peggy",
	"tony",
	"nat",
	"wanda",
	"sam",
	"strange",
	"scott",
	"p2",
	"wolv",
	"prof",
	"mag",
	"dead",
	"reed",
	"sue",
	"franklin",
	"doom",
]);

let activeClose: (() => void) | null = null;
export function closePlayer(): boolean {
	if (!activeClose) return false;
	activeClose();
	return true;
}

function events(): Ev[] {
	const ev = new Map(db.ev.map((r) => [r[0], r]));
	const extra = new Map(db.extra.map((r, n) => [r[0], { r, z: n < 5 ? 0 : n === 5 ? 1 : 2 }]));
	return MOMENTS.map((m) => {
		const base = m.ref ? ev.get(m.ref) : undefined;
		const more = m.ref ? extra.get(m.ref) : undefined;
		let film = m.film ?? m.ref ?? "";
		let title = m.title ?? "";
		let date = m.date ?? "";
		let text = m.text ?? "";
		let effect = m.effect ?? "";
		let cast: string[] = m.cast ? m.cast.split(" ") : [];
		let z = m.z ?? 0;
		if (base) {
			film = m.film ?? base[0];
			date ||= base[4];
			title ||= base[5];
			cast = base[6].split(" ");
			text ||= base[7];
			effect ||= base[8];
		} else if (more) {
			const r = more.r;
			film = m.film ?? r[1];
			date ||= r[3];
			title ||= r[4];
			cast = r[5].split(" ");
			text ||= r[6];
			effect ||= r[7];
			z = more.z;
		}
		return {
			id: m.id,
			ref: m.ref ?? "",
			lane: m.lane,
			u: m.u ?? unitOf(m.t ?? 0),
			key: !!m.key,
			film,
			title,
			date,
			text,
			effect,
			tag: m.tag ?? "",
			z,
			cast: cast.filter((c) => c in db.peopleById),
		};
	});
}

const esc = (s: string) =>
	s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

/** Circular portrait using the crop data shared with the map. */
export function faceHtml(id: string, d: number, when?: number): string {
	const p = db.peopleById[id];
	const c = eraCrop(id, when);
	const color = laneColor(p ? p[4] : "A");
	let inside = esc(
		(p ? p[1] : id)
			.split(" ")
			.filter((s) => s !== "·")
			.slice(0, 2)
			.map((s) => s[0])
			.join(""),
	);
	if (c) {
		const [f, x, y, w, b = 1] = c;
		inside = `<img alt="" draggable="false" src="${imgSrc(f)}" style="position:absolute;max-width:none;width:${100 / w}%;left:50%;top:50%;transform:translate(-${100 * x}%,-${100 * y}%);filter:brightness(${b})">`;
	}
	return `<span class="pl-face" style="--d:${d}px;--a:${color}">${inside}</span>`;
}

function laneColor(u: string): string {
	return (
		{
			A: "#58acff",
			X: "#ffb655",
			F: "#4de8f7",
			T: "#8df3bc",
			V: "#c195ff",
			S: "#ff7b86",
			O: "#c3cbd9",
			D: DOOM,
		} as Record<string, string>
	)[u] as string;
}

const yearText = (u: number) => {
	return u >= ZONE ? "Hội tụ" : String(Math.floor(yearOf(u)));
};

export function openPlayer(host: Host): void {
	document.getElementById("player")?.remove();
	const invoker = document.activeElement as HTMLElement | null;
	let coreOnly = innerWidth <= 760 || innerHeight <= 700;
	const activeLives = () => (coreOnly ? LIVES.filter((l) => CORE_LIVES.has(l.id)) : LIVES);
	const root = document.createElement("div");
	root.id = "player";
	root.setAttribute("role", "dialog");
	root.setAttribute("aria-modal", "true");
	root.setAttribute("aria-label", "Dòng thời gian đa vũ trụ");
	root.innerHTML = `
	<div class="pl-top">
		<div class="pl-brand"><b>Dòng thời gian</b><span>Từ Asgard tới Ngày Tận Thế</span></div>
		<div class="pl-year" aria-live="off"><b id="plYear">965</b><span id="plEra">Asgard cổ đại</span></div>
		<button type="button" class="pl-x" data-p="close" aria-label="Đóng">✕</button>
	</div>
	<div class="pl-body">
		<div class="pl-stage"><canvas></canvas><div class="pl-ticker" aria-hidden="true"></div><div class="pl-tip" hidden></div></div>
		<article class="pl-card" aria-live="polite"></article>
	</div>
	<div class="pl-ctrl">
		<button type="button" data-p="restart" aria-label="Phát lại từ đầu">↺</button>
		<button type="button" data-p="play" class="pl-play" aria-label="Tạm dừng">❚❚</button>
		<div class="pl-speed" role="group" aria-label="Tốc độ">${SPEEDS.map((s) => `<button type="button" data-p="speed:${s}" aria-pressed="${s === 1}">${s}×</button>`).join("")}</div>
		<button type="button" class="pl-castmode" data-p="castmode" aria-pressed="${!coreOnly}" title="Chuyển giữa nhóm nhân vật chính và toàn bộ ${LIVES.length} nhân vật">${coreOnly ? `Chính (${CORE_LIVES.size})` : `Tất cả (${LIVES.length})`}</button>
		<input type="range" class="pl-scrub" min="0" max="${END}" step="0.01" value="0" aria-label="Tua dòng thời gian">
	</div>
	<div class="pl-legend"><span><i class="lg-line"></i>Cuộc đời nhân vật</span><span><i class="lg-born"></i>Ra đời · xuất hiện</span><span><i class="lg-dead">✕</i>Qua đời</span><span><i class="lg-shift"></i>Chuyển nhánh · hợp nhất</span><span><i class="lg-ev"></i>Sự kiện</span><span><i class="lg-link"></i>Nguyên nhân → hệ quả</span><span class="muted">Mỗi vũ trụ có lịch riêng, vị trí giữa các làn chỉ để minh họa.</span></div>`;
	document.body.append(root);
	if (host.syncModal) host.syncModal();
	else {
		document.body.style.overflow = "hidden";
		const appRoot = document.getElementById("root") as HTMLElement | null;
		if (appRoot) appRoot.inert = true;
	}

	const $ = <T extends Element>(s: string) => root.querySelector(s) as T;
	const canvas = $<HTMLCanvasElement>("canvas");
	const stage = $<HTMLDivElement>(".pl-stage");
	const card = $<HTMLElement>(".pl-card");
	const ticker = $<HTMLDivElement>(".pl-ticker");
	const tip = $<HTMLDivElement>(".pl-tip");
	const scrub = $<HTMLInputElement>(".pl-scrub");
	const yearEl = $<HTMLElement>("#plYear");
	const eraEl = $<HTMLElement>("#plEra");
	const playBtn = $<HTMLButtonElement>(".pl-play");
	const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
	const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

	const all = events();
	const byId = new Map(all.map((e) => [e.id, e]));
	const at = (w: When): number => (typeof w === "number" ? unitOf(w) : (byId.get(w)?.u ?? 0));

	// Portraits for the canvas.
	const pics = new Map<string, HTMLImageElement>();
	for (const l of LIVES) {
		const crops = [db.crop[l.id], ...(PORTRAITS[l.id] ?? []).map(([, c]) => c)];
		for (const c of crops) {
			if (!c || pics.has(c[0])) continue;
			const im = new Image();
			im.src = imgSrc(c[0]);
			pics.set(c[0], im);
		}
	}

	let level = host.spoiler();
	let list: Ev[] = [];
	let lines: Line[] = [];
	let stop = END;
	let P = 0; // playhead, axis units
	let playing = true;
	let speed = 1;
	let dwell = 0;
	let last = performance.now();
	let shown: Ev | null = null;
	let seen = new Map<string, number>(); // event id → time it appeared
	let lifeSeen = new Set<string>();
	let W = 0;
	let H = 0;
	let wide = false;
	let raf = 0;

	function rebuild() {
		list = all.filter((e) => e.z <= level).sort((a, b) => a.u - b.u);
		const lastEv = list[list.length - 1] as Ev;
		stop = Math.min(END, lastEv.u + 1.2);
		scrub.max = String(stop);
		const convergence = at("dd");
		const pool = activeLives();
		let row = 0;
		lines = LANES.flatMap((lane) =>
			pool
				.filter((l) => l.lane === lane.id)
				.map((life) => {
					const start = life.born !== undefined ? unitOf(life.born) : at(life.first ?? 0);
					let end = stop;
					let endKind: Line["endKind"] = "none";
					let endText = "";
					let how = "";
					let evId = "";
					let worldEnd = false;
					const d = life.died;
					const x = life.exit;
					if (d && (d.z ?? 0) <= level) {
						end = at(d.at);
						endKind = d.unsure ? "unsure" : "death";
						endText = d.text;
						how = d.how ?? d.text;
						evId = d.ev ?? (typeof d.at === "string" ? d.at : "");
					} else if (x) {
						end = at(x.at);
						endKind = "exit";
						endText = x.text;
						how = x.how ?? x.text;
						evId = x.ev ?? (typeof x.at === "string" ? x.at : "");
					} else if (life.lane === "V") {
						end = convergence;
						endKind = "fade";
					} else if (life.lane === "X" && level === 2 && !life.battleworld) {
						end = at("fall");
						endKind = "unsure";
						endText = "Earth-10005 bị hủy diệt";
						how =
							"Doom chĩa khẩu pháo plasma của Earth-10005 xuống chính hành tinh ấy. Chỉ đội của Reed cùng Xavier, Gambit và Magneto kịp thoát; phim không nói rõ số phận của những người còn lại.";
						evId = "fall";
						worldEnd = true;
					} else if (level < 2) {
						end = convergence;
					}
					const back = life.back && life.back.z <= level ? at(life.back.at) : null;
					return {
						life,
						row: row++,
						start,
						approx: !!life.approx || life.born === undefined,
						end,
						endKind,
						endText,
						how,
						evId,
						worldEnd,
						back,
						backText: life.back?.text ?? "",
					};
				}),
		);
		jump(Math.min(P, stop));
	}

	// ---- layout ----
	let ppu = 40;
	let rowH = 14;
	let headH = 20;
	const RULER = 26;
	const laneTop: Record<string, number> = {};
	const laneRows: Record<string, number> = {};
	let cy = 0;

	function layout() {
		const r = stage.getBoundingClientRect();
		W = r.width;
		H = r.height;
		wide = innerWidth >= 1100;
		const dpr = Math.min(devicePixelRatio || 1, 2);
		canvas.width = W * dpr;
		canvas.height = H * dpr;
		canvas.style.width = `${W}px`;
		canvas.style.height = `${H}px`;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ppu = Math.max(34, W / 24);
		headH = H < 520 ? 16 : 20;
		const pool = activeLives();
		for (const l of LANES) laneRows[l.id] = pool.filter((x) => x.lane === l.id).length;
		const rows = Math.max(1, pool.length);
		const gap = H < 520 ? 3 : 6;
		rowH = Math.max(8, Math.min(24, (H - RULER - 8 - LANES.length * (headH + gap)) / rows));
		let y = RULER + 4;
		for (const l of LANES) {
			laneTop[l.id] = y;
			y += headH + (laneRows[l.id] as number) * rowH + gap;
		}
		cy = RULER + (H - RULER) / 2;
	}

	const rowY = (row: number) => {
		let n = row;
		for (const l of LANES) {
			const k = laneRows[l.id] as number;
			if (n < k) return (laneTop[l.id] as number) + headH + n * rowH + rowH / 2;
			n -= k;
		}
		return cy;
	};
	const headY = (lane: LaneId | "D") =>
		lane === "D" ? RULER + 14 : (laneTop[lane] as number) + headH / 2;

	/** y of a lifeline at unit u: rows bend into the convergence point. */
	function lineY(l: Line, u: number): number {
		const base = rowY(l.row);
		const c = at("dd");
		const k0 = ZONE - 2;
		if (u <= k0) return base;
		const toC = Math.min(1, (u - k0) / (c - k0));
		const e = toC * toC * (3 - 2 * toC);
		let y = base + (cy - base) * e;
		if (level === 2 && u > c) {
			// Battleworld: one band for everyone who survives.
			const spread = (l.row - lines.length / 2) * Math.max(2, rowH * 0.28);
			const k = Math.min(1, (u - c) / 1.4);
			y = cy + spread * (k * k * (3 - 2 * k));
		}
		return y;
	}

	const playX = () => (wide ? (W - 0) * 0.6 : W * 0.6);
	const cam = () => {
		const view = W / ppu;
		const want = P - playX() / ppu;
		return Math.max(-0.6, Math.min(want, END + 1.5 - view));
	};
	const X = (u: number, c: number) => (u - c) * ppu;

	// ---- drawing ----
	const endBoxes: [number, number, number, number][] = [];
	/** Hover targets drawn this frame: death crosses, their labels, gold shift markers. */
	interface Mark {
		x: number;
		y: number;
		w: number;
		h: number;
		color: string;
		html: () => string;
		ev: string;
		who: string;
	}
	let marks: Mark[] = [];
	const shiftEvs = new Set(SHIFTS.map((s) => s.ev));
	function draw(now: number) {
		const c = cam();
		ctx.clearRect(0, 0, W, H);
		endBoxes.length = 0;
		marks = [];

		// Ruler: years
		ctx.font = '600 11px "Roboto Condensed", sans-serif';
		ctx.textBaseline = "middle";
		const ticks = [965, 1845, 1900, 1918, 1930, 1945, 1960, 1973, 1990, 2000, 2008];
		for (let y = 2010; y <= 2029; y++) ticks.push(y);
		let lastX = -99;
		for (const t of ticks) {
			const x = X(unitOf(t), c);
			if (x < -20 || x > W + 20) continue;
			ctx.strokeStyle = "rgba(255,255,255,.05)";
			ctx.beginPath();
			ctx.moveTo(x, RULER);
			ctx.lineTo(x, H);
			ctx.stroke();
			if (x - lastX < 34) continue;
			lastX = x;
			ctx.fillStyle = "rgba(205,220,232,.55)";
			ctx.textAlign = "center";
			ctx.fillText(String(t), x, 13);
		}
		const zx = X(ZONE, c);
		if (zx < W) {
			const g = ctx.createLinearGradient(zx, 0, zx + 6 * ppu, 0);
			g.addColorStop(0, "rgba(112,246,173,0)");
			g.addColorStop(1, "rgba(112,246,173,.07)");
			ctx.fillStyle = g;
			ctx.fillRect(zx, RULER, W - zx, H - RULER);
			ctx.fillStyle = DOOM;
			ctx.textAlign = "left";
			ctx.fillText("ĐIỂM HỘI TỤ", zx + 6, 13);
		}

		// Lanes
		for (const lane of LANES) {
			const top = laneTop[lane.id] as number;
			const h = headH + (laneRows[lane.id] as number) * rowH;
			const endX = Math.min(W, X(ZONE - 1, c));
			if (endX > 0) {
				ctx.fillStyle = `${lane.color}0d`;
				ctx.fillRect(0, top, endX, h);
				ctx.fillStyle = `${lane.color}22`;
				ctx.fillRect(0, top, endX, 1);
			}
		}

		// Lifelines
		const P0 = P;
		for (const l of lines) {
			if (l.start > P0) continue;
			const color = laneColor(l.life.lane);
			const to = Math.min(P0, l.end);
			strokeLife(l, l.start, to, c, color, l.approx);
			if (l.back !== null && P0 >= l.back)
				strokeLife(l, l.back, Math.min(P0, stop), c, color, true);
			// birth dot + year
			const sx = X(l.start, c);
			const sy = lineY(l, l.start);
			if (sx > -40 && sx < W) {
				ctx.fillStyle = color;
				ctx.beginPath();
				ctx.arc(sx, sy, 2.6, 0, 7);
				ctx.fill();
				if (rowH >= 11 && sx > 46) {
					ctx.font = `500 ${Math.min(11, rowH * 0.7)}px "Roboto Condensed", sans-serif`;
					ctx.fillStyle = "rgba(220,232,242,.5)";
					ctx.textAlign = "right";
					const y = Math.floor(yearOf(l.start));
					ctx.fillText(
						l.life.born !== undefined ? `${l.approx ? "≈" : "★"}${y}` : `từ ${y}`,
						sx - 5,
						sy,
					);
				}
			}
			// ending
			if (P0 >= l.end && l.endKind !== "none") {
				const ex = X(l.end, c);
				const ey = lineY(l, l.end);
				if (ex > -60 && ex < W + 20) endMark(l, ex, ey);
			}
		}

		// Timeline switches, new branches, merges
		for (const sh of SHIFTS) {
			const e = byId.get(sh.ev);
			if (!e || e.z > level || !seen.has(e.id)) continue;
			const u = at(sh.at);
			if (u > P0) continue;
			const x = X(u, c);
			if (x < -120 || x > W + 40) continue;
			const age = (now - (seen.get(e.id) as number)) / 1000;
			if (sh.who === "all") {
				const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
				g.addColorStop(0, "rgba(255,209,102,0)");
				g.addColorStop(0.5, "rgba(255,209,102,.28)");
				g.addColorStop(1, "rgba(255,209,102,0)");
				ctx.fillStyle = g;
				ctx.fillRect(x - 10, RULER, 20, H - RULER);
				ctx.fillStyle = GOLD;
				ctx.fillRect(x - 0.75, RULER, 1.5, H - RULER);
				const y = RULER + 44;
				shiftIcon(x, y, sh.kind, age, now);
				const box = tagLabel(sh.label.toUpperCase(), x + 12, y);
				marks.push(shiftMark(sh, e, x - 9, y - 9, 18 + (box ? box[2] + 4 : 0), 18));
				continue;
			}
			let labelled = false;
			for (const id of sh.who) {
				const l = lines.find((n) => n.life.id === id);
				if (!l || l.start > u + 0.01) continue;
				const y = lineY(l, u);
				shiftIcon(x, y, sh.kind, age, now);
				let w = 18;
				if (!labelled && rowH >= 9) {
					const box = tagLabel(sh.label, x + 11, y);
					labelled = true;
					if (box) w += box[2];
				}
				marks.push(shiftMark(sh, e, x - 9, y - 9, w, 18));
			}
		}

		// Links
		const lx = (e: Ev) => X(e.u, c);
		ctx.lineWidth = 1.2;
		for (const [a, b] of LINKS) {
			const ea = byId.get(a);
			const eb = byId.get(b);
			if (!ea || !eb || !seen.has(a) || !seen.has(b)) continue;
			if (ea.z > level || eb.z > level) continue;
			const age = (now - (seen.get(b) as number)) / 1000;
			const grow = Math.min(1, age / 0.9);
			const x1 = lx(ea);
			const y1 = headY(ea.lane);
			const x2 = lx(eb);
			const y2 = headY(eb.lane);
			if (Math.max(x1, x2) < -40 || Math.min(x1, x2) > W + 40) continue;
			const fresh = age < 3.2;
			ctx.save();
			ctx.strokeStyle = fresh ? "rgba(255,240,190,.85)" : "rgba(255,255,255,.17)";
			ctx.lineWidth = fresh ? 1.8 : 1;
			ctx.setLineDash([5, 5]);
			ctx.lineDashOffset = reduce ? 0 : -now / 60;
			const dx = Math.max(30, Math.abs(x2 - x1) * 0.5);
			ctx.beginPath();
			ctx.moveTo(x1, y1);
			const steps = 28;
			let px = x1;
			let py = y1;
			for (let i = 1; i <= steps * grow; i++) {
				const t = i / steps;
				const s = 1 - t;
				px =
					s * s * s * x1 + 3 * s * s * t * (x1 + dx) + 3 * s * t * t * (x2 - dx) + t * t * t * x2;
				py = s * s * s * y1 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t * t * t * y2;
				ctx.lineTo(px, py);
			}
			ctx.stroke();
			if (grow >= 1) {
				ctx.setLineDash([]);
				ctx.fillStyle = ctx.strokeStyle;
				ctx.beginPath();
				ctx.moveTo(x2 - 2, y2);
				ctx.lineTo(x2 - 10, y2 - 4.5);
				ctx.lineTo(x2 - 10, y2 + 4.5);
				ctx.fill();
			}
			ctx.restore();
		}

		// Convergence orb
		const ccx = X(at("dd"), c);
		if (P0 >= ZONE - 3 && ccx < W + 200) {
			const k = Math.min(1, (P0 - (ZONE - 3)) / 3);
			const r = (30 + 50 * k) * (reduce ? 1 : 1 + 0.04 * Math.sin(now / 300));
			const g = ctx.createRadialGradient(ccx, cy, 0, ccx, cy, r * 2.2);
			g.addColorStop(0, `rgba(160,255,210,${0.55 * k})`);
			g.addColorStop(0.35, `rgba(40,230,140,${0.25 * k})`);
			g.addColorStop(1, "rgba(0,0,0,0)");
			ctx.fillStyle = g;
			ctx.fillRect(ccx - r * 2.2, cy - r * 2.2, r * 4.4, r * 4.4);
			if (level < 2 && P0 >= at("dd")) {
				ctx.font = '800 34px "Roboto Condensed", sans-serif';
				ctx.textAlign = "center";
				ctx.fillStyle = "#eafff4";
				ctx.fillText("?", ccx, cy);
			}
			if (level === 2 && P0 >= at("end")) {
				ctx.font = '800 15px "Roboto Condensed", sans-serif';
				ctx.textAlign = "left";
				ctx.fillStyle = "#ffe7a3";
				ctx.fillText("BATTLEWORLD", X(at("end"), c) + 14, cy - Math.max(26, rowH * 5.6));
			}
		}

		const wl = lines.filter((l) => l.worldEnd && P0 >= l.end);
		if (wl.length) {
			const first = wl[0] as Line;
			const x = X(first.end, c);
			const ys = wl.map((l) => lineY(l, l.end));
			ctx.font = '800 12px "Roboto Condensed", sans-serif';
			ctx.fillStyle = "#ffb655";
			ctx.textAlign = "left";
			ctx.fillText("EARTH-10005 BỊ HỦY DIỆT", x + 10, Math.max(...ys) + 14);
		}

		// Events
		for (const e of list) {
			if (!seen.has(e.id)) continue;
			const x = X(e.u, c);
			if (x < -150 || x > W + 20) continue;
			const y = headY(e.lane);
			const color = laneColor(e.lane);
			const age = (now - (seen.get(e.id) as number)) / 1000;
			if (age < 1.4 && !reduce) {
				ctx.strokeStyle = color;
				ctx.globalAlpha = 1 - age / 1.4;
				ctx.lineWidth = 2;
				ctx.beginPath();
				ctx.arc(x, y, 6 + age * 26, 0, 7);
				ctx.stroke();
				ctx.globalAlpha = 1;
			}
			const s = e.key ? 6 : 4.5;
			if (shiftEvs.has(e.id)) {
				const pulse = reduce ? 0 : Math.sin(now / 260) * 1.2;
				ctx.strokeStyle = GOLD;
				ctx.globalAlpha = 0.85;
				ctx.lineWidth = 1.6;
				ctx.beginPath();
				ctx.arc(x, y, s + 6 + pulse, 0, 7);
				ctx.stroke();
				ctx.globalAlpha = 1;
			}
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(Math.PI / 4);
			ctx.fillStyle = shown?.id === e.id ? "#fff" : "#0b1219";
			ctx.strokeStyle = color;
			ctx.lineWidth = 2;
			ctx.fillRect(-s, -s, s * 2, s * 2);
			ctx.strokeRect(-s, -s, s * 2, s * 2);
			ctx.restore();
		}
		// Compute sticky lane pill widths first so scrolling event labels never collide with them
		const lanePillRight: Record<string, number> = {};
		for (const lane of LANES) {
			const fx = X(ZONE - 1, c);
			if (fx < 120) continue;
			ctx.font = `800 ${headH < 18 ? 11 : 12}px "Roboto Condensed", sans-serif`;
			lanePillRight[lane.id] = 18 + ctx.measureText(lane.name.toUpperCase()).width + 8;
		}
		// Event labels. In the lanes they sit right of the marker and stop before the next
		// one (cut with "…", or left out). The crowded convergence lane alternates its
		// labels above and below the markers. The open event is drawn last, in full.
		const labelFont = (e: Ev) =>
			`${e.key ? 700 : 500} ${headH < 18 ? 10 : 11}px "Roboto Condensed", sans-serif`;
		const vis = list.filter((e) => seen.has(e.id));
		const dz = vis.filter((e) => e.lane === "D");
		const spot = (e: Ev, i: number) => {
			const ex = X(e.u, c);
			if (e.lane === "D") {
				const k = dz.indexOf(e);
				const x = ex - 6;
				const after = dz[k + 2];
				return {
					x,
					y: headY("D") + (k % 2 === 0 ? -15 : 14),
					room: (after ? X(after.u, c) - 16 : W - 4) - x,
					boxed: true,
				};
			}
			const next = vis.slice(i + 1).find((n) => n.lane === e.lane);
			const x = ex + 10;
			return { x, y: headY(e.lane), room: (next ? X(next.u, c) - 12 : W) - x, boxed: false };
		};
		const overlaps = (box: [number, number, number, number]) =>
			endBoxes.some(
				(b) =>
					box[0] < b[0] + b[2] &&
					b[0] < box[0] + box[2] &&
					box[1] < b[1] + b[3] &&
					b[1] < box[1] + box[3],
			);
		const ends: Record<string, number> = {};
		ctx.textBaseline = "middle";
		ctx.textAlign = "left";
		vis.forEach((e, i) => {
			if (shown?.id === e.id) return;
			const { x, y, room, boxed } = spot(e, i);
			if (x > W || x < -200) return;
			if (!boxed && x < Math.max(ends[e.lane] ?? -999, lanePillRight[e.lane] ?? 0) + 6) return;
			ctx.font = labelFont(e);
			let label = e.title.toUpperCase();
			let w = ctx.measureText(label).width;
			if (w > room) {
				if (room < (boxed ? 36 : 48)) return;
				while (label.length > 1 && ctx.measureText(`${label}…`).width > room)
					label = label.slice(0, -1);
				label = `${label.trimEnd()}…`;
				w = ctx.measureText(label).width;
			}
			if (boxed) {
				const box: [number, number, number, number] = [x - 3, y - 7, w + 6, 14];
				if (overlaps(box)) return;
				endBoxes.push(box);
				ctx.fillStyle = "rgba(11,18,25,.82)";
				ctx.fillRect(box[0], box[1], box[2], box[3]);
			} else ends[e.lane] = x + w;
			ctx.fillStyle = e.key ? laneColor(e.lane) : "rgba(220,232,242,.7)";
			ctx.fillText(label, x, y);
		});
		if (shown && seen.has(shown.id)) {
			const { x, y } = spot(shown, vis.indexOf(shown));
			ctx.font = labelFont(shown);
			const label = shown.title.toUpperCase();
			const w = ctx.measureText(label).width;
			const lx = Math.min(x, W - w - 10);
			if (lx > -w) {
				ctx.fillStyle = "rgba(11,18,25,.94)";
				ctx.fillRect(lx - 5, y - 9, w + 10, 18);
				ctx.strokeStyle = laneColor(shown.lane);
				ctx.lineWidth = 1;
				ctx.strokeRect(lx - 5.5, y - 9.5, w + 11, 19);
				ctx.fillStyle = "#fff";
				ctx.fillText(label, lx, y);
			}
		}

		// Lane names (sticky)
		ctx.textAlign = "left";
		for (const lane of LANES) {
			const y = (laneTop[lane.id] as number) + headH / 2;
			const fx = X(ZONE - 1, c);
			if (fx < 120) continue;
			ctx.font = `800 ${headH < 18 ? 11 : 12}px "Roboto Condensed", sans-serif`;
			const name = lane.name.toUpperCase();
			const w = ctx.measureText(name).width;
			ctx.fillStyle = "rgba(21,21,21,.85)";
			ctx.fillRect(6, y - headH / 2 + 1, w + 12, headH - 2);
			ctx.fillStyle = lane.color;
			ctx.fillText(name, 12, y);
		}

		// Playhead
		const px = X(P0, c);
		const g = ctx.createLinearGradient(px - 30, 0, px, 0);
		g.addColorStop(0, "rgba(236,29,36,0)");
		g.addColorStop(1, "rgba(236,29,36,.16)");
		ctx.fillStyle = g;
		ctx.fillRect(px - 30, RULER, 30, H - RULER);
		ctx.fillStyle = "rgba(255,64,72,.95)";
		ctx.fillRect(px - 1, RULER, 2, H - RULER);

		// Heads: portraits riding the playhead
		for (const l of lines) {
			if (l.start > P0) continue;
			const alive =
				P0 < l.end || (l.endKind === "none" && P0 <= l.end) || (l.back !== null && P0 >= l.back);
			if (!alive) continue;
			const u = P0;
			head(l, X(u, c), lineY(l, u), now);
		}
	}

	function strokeLife(
		l: Line,
		from: number,
		to: number,
		c: number,
		color: string,
		approx: boolean,
	) {
		if (to <= from) return;
		const x0 = X(from, c);
		const x1 = X(to, c);
		if (x1 < -10 || x0 > W + 10) return;
		const gaps = (l.life.gaps ?? []).map(([a, b]) => [unitOf(a), unitOf(b)] as const);
		const step = Math.max(0.05, 6 / ppu);
		ctx.lineWidth = Math.max(1.2, rowH * 0.12);
		ctx.strokeStyle = color;
		let u = Math.max(from, c - 0.5);
		const until = Math.min(to, c + W / ppu + 0.5);
		// Faint, dashed lifelines so events and shifts stand out. Uncertain or
		// interrupted stretches (frozen, missing, approximate) are fainter still.
		let run: boolean | null = null;
		while (u < until) {
			const n = Math.min(until, u + step);
			const faint =
				(approx && u - from < 1.4) ||
				gaps.some(([a, b]) => u >= a && u < b) ||
				u >= (l.back ?? 1e9);
			if (faint !== run) {
				if (run !== null) ctx.stroke();
				run = faint;
				ctx.globalAlpha = faint ? 0.22 : 0.45;
				ctx.setLineDash(faint ? [2, 5] : [7, 5]);
				ctx.lineDashOffset = u * ppu;
				ctx.beginPath();
				ctx.moveTo(X(u, c), lineY(l, u));
			}
			ctx.lineTo(X(n, c), lineY(l, n));
			u = n;
		}
		if (run !== null) ctx.stroke();
		ctx.setLineDash([]);
		ctx.lineDashOffset = 0;
		ctx.globalAlpha = 1;
		// erased-timeline death (Jean in the old X-Men history)
		const er = l.life.erased;
		if (er && unitOf(er.at) <= to) {
			const x = X(unitOf(er.at), c);
			const y = rowY(l.row);
			ctx.globalAlpha = 0.45;
			cross(x, y, 4, DEATH);
			ctx.globalAlpha = 1;
			marks.push({
				x: x - 7,
				y: y - 7,
				w: 14,
				h: 14,
				color: DEATH,
				ev: er.ev ?? "",
				who: l.life.id,
				html: () =>
					endHtml(
						l,
						"Dòng thời gian đã bị xóa",
						er.how ?? er.text,
						er.ev ?? "",
						yearOf(unitOf(er.at)),
					),
			});
		}
	}

	/** Gold marker for a timeline switch (⇄), a new branch (fork) or a merge (join). */
	function shiftIcon(x: number, y: number, kind: Shift["kind"], age: number, now: number) {
		const r = 7;
		if (age < 2 && !reduce) {
			ctx.globalAlpha = 1 - age / 2;
			ctx.strokeStyle = GOLD;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(x, y, r + age * 14, 0, 7);
			ctx.stroke();
			ctx.globalAlpha = 1;
		}
		const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
		g.addColorStop(0, `rgba(255,209,102,${0.32 + (reduce ? 0 : 0.08 * Math.sin(now / 300))})`);
		g.addColorStop(1, "rgba(255,209,102,0)");
		ctx.fillStyle = g;
		ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8);
		ctx.fillStyle = "#151515";
		ctx.strokeStyle = GOLD;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, 7);
		ctx.fill();
		ctx.stroke();
		ctx.lineWidth = 1.4;
		ctx.beginPath();
		if (kind === "switch") {
			ctx.moveTo(x - 3.5, y - 1.8);
			ctx.lineTo(x + 3.5, y - 1.8);
			ctx.lineTo(x + 1.6, y - 3.6);
			ctx.moveTo(x + 3.5, y + 1.8);
			ctx.lineTo(x - 3.5, y + 1.8);
			ctx.lineTo(x - 1.6, y + 3.6);
		} else if (kind === "split") {
			ctx.moveTo(x - 4, y);
			ctx.lineTo(x - 0.5, y);
			ctx.lineTo(x + 3.5, y - 3);
			ctx.moveTo(x - 0.5, y);
			ctx.lineTo(x + 3.5, y + 3);
		} else {
			ctx.moveTo(x - 4, y - 3);
			ctx.lineTo(x + 0.5, y);
			ctx.lineTo(x - 4, y + 3);
			ctx.moveTo(x + 0.5, y);
			ctx.lineTo(x + 4, y);
		}
		ctx.stroke();
	}

	/** Small gold caption on a dark pill; skipped when it would overlap another label. */
	function tagLabel(text: string, x: number, y: number): [number, number, number, number] | null {
		ctx.font = `700 ${Math.max(9, Math.min(11, rowH * 0.7))}px "Roboto Condensed", sans-serif`;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";
		const w = ctx.measureText(text).width + 8;
		const h = Math.max(12, Math.min(16, rowH * 0.9));
		const box: [number, number, number, number] = [x, y - h / 2, w, h];
		const hit = endBoxes.some(
			([bx, by, bw, bh]) => x < bx + bw && bx < x + w && box[1] < by + bh && by < box[1] + h,
		);
		if (hit) return null;
		endBoxes.push(box);
		ctx.fillStyle = "rgba(21,21,21,.9)";
		ctx.fillRect(box[0], box[1], w, h);
		ctx.fillStyle = GOLD;
		ctx.fillText(text, x + 4, y + 0.5);
		return box;
	}

	const KIND: Record<Shift["kind"], string> = {
		switch: "Chuyển dòng thời gian",
		split: "Tách nhánh mới",
		merge: "Hợp nhất dòng thời gian",
	};

	function shiftMark(sh: Shift, e: Ev, x: number, y: number, w: number, h: number): Mark {
		return {
			x,
			y,
			w,
			h,
			color: GOLD,
			ev: e.id,
			who: "",
			html: () => {
				const who =
					sh.who === "all"
						? ""
						: `<div class="hc-faces">${sh.who.map((id) => faceHtml(id, 34, yearOf(e.u))).join("")}</div>`;
				return `<div class="hc-top">${who}<div><span class="hc-tag">${KIND[sh.kind]}</span><h4>${esc(sh.label)}</h4></div></div><p class="hc-bio">${esc(sh.text)}</p>${evRows(e)}<p class="hc-more">Bấm để xem sự kiện</p>`;
			},
		};
	}

	function evRows(e: Ev | undefined): string {
		if (!e) return "";
		return `<div class="hc-row"><span>Sự kiện</span><b>${esc(e.title)}</b></div><div class="hc-row"><span>Phim</span><b>${esc(filmVn(e.film))}</b></div>`;
	}

	function endHtml(l: Line, tag: string, how: string, evId: string, when: number): string {
		const e = byId.get(evId);
		const lane = LANES.find((n) => n.id === l.life.lane)?.name ?? "";
		const yr = when >= yearOf(ZONE) ? "" : ` · ${Math.floor(when)}`;
		return `<div class="hc-top">${faceHtml(l.life.id, 46, when)}<div><span class="hc-tag">${tag}${yr}</span><h4>${esc(l.life.label)}</h4><p>${esc(lane)}</p></div></div><p class="hc-bio"><b class="hc-why">${l.endKind === "exit" ? "Lý do" : "Nguyên nhân"}</b> ${esc(how)}</p>${evRows(e)}<p class="hc-more">Bấm để xem ${e ? "sự kiện" : "hồ sơ"}</p>`;
	}

	function cross(x: number, y: number, r: number, color: string) {
		ctx.strokeStyle = color;
		ctx.lineWidth = 2.2;
		ctx.beginPath();
		ctx.moveTo(x - r, y - r);
		ctx.lineTo(x + r, y + r);
		ctx.moveTo(x + r, y - r);
		ctx.lineTo(x - r, y + r);
		ctx.stroke();
	}

	/** Nhãn cạnh dấu kết thúc: bỏ qua nếu đè lên nhãn đã vẽ. */
	function endLabel(text: string, x: number, y: number): number {
		const w = ctx.measureText(text).width;
		const h = Math.max(9, Math.min(11, rowH * 0.72)) + 1;
		const hit = endBoxes.some(
			([bx, by, bw, bh]) => x < bx + bw && bx < x + w && y - h / 2 < by + bh && by < y + h / 2,
		);
		if (hit) return 0;
		endBoxes.push([x, y - h / 2, w, h]);
		ctx.fillText(text, x, y);
		return w;
	}

	function endMark(l: Line, x: number, y: number) {
		const r = Math.max(3.5, Math.min(6, rowH * 0.34));
		ctx.font = `600 ${Math.max(9, Math.min(11, rowH * 0.72))}px "Roboto Condensed", sans-serif`;
		ctx.textAlign = "left";
		ctx.textBaseline = "middle";
		const yr = Math.floor(yearOf(l.end));
		const when = l.end >= ZONE ? "" : ` ${yr}`;
		let w = 0;
		if (l.worldEnd) {
			cross(x, y, r * 0.8, "#ffb3a0");
		} else if (l.endKind === "death" || l.endKind === "unsure") {
			cross(x, y, r, l.endKind === "unsure" ? "#ffb3a0" : DEATH);
			ctx.fillStyle = l.endKind === "unsure" ? "#ffcbbd" : "#ff9aa4";
			w = endLabel(`${l.life.label}${when}${l.endKind === "unsure" ? " ?" : ""}`, x + r + 4, y);
		} else if (l.endKind === "exit") {
			ctx.fillStyle = laneColor(l.life.lane);
			ctx.beginPath();
			ctx.moveTo(x, y - r);
			ctx.lineTo(x + r * 1.4, y);
			ctx.lineTo(x, y + r);
			ctx.fill();
			ctx.fillStyle = "rgba(225,236,246,.8)";
			w = endLabel(`${l.life.label} · ${l.endText}`, x + r * 1.4 + 4, y);
		} else return;
		const tag =
			l.endKind === "exit"
				? "Rời dòng thời gian"
				: l.endKind === "unsure"
					? "Chưa rõ sống chết"
					: "Qua đời";
		marks.push({
			x: x - r - 3,
			y: y - r - 3,
			w: r * 2 + 10 + w,
			h: r * 2 + 6,
			color: l.endKind === "exit" ? laneColor(l.life.lane) : DEATH,
			ev: l.evId,
			who: l.life.id,
			html: () => endHtml(l, tag, l.how, l.evId, yearOf(l.end)),
		});
	}

	function head(l: Line, x: number, y: number, now: number) {
		const d = Math.max(9, Math.min(24, rowH * 0.92));
		const color = laneColor(l.life.lane);
		const c = eraCrop(l.life.id, yearOf(Math.min(P, l.end)));
		const im = c ? pics.get(c[0]) : undefined;
		ctx.save();
		ctx.beginPath();
		ctx.arc(x, y, d / 2, 0, 7);
		ctx.fillStyle = "#0b141c";
		ctx.fill();
		if (c && im?.complete && im.naturalWidth) {
			ctx.clip();
			const [, cx, cy2, w, b = 1] = c;
			const s = w * im.naturalWidth;
			ctx.filter = b !== 1 ? `brightness(${b})` : "none";
			ctx.drawImage(
				im,
				cx * im.naturalWidth - s / 2,
				cy2 * im.naturalHeight - s / 2,
				s,
				s,
				x - d / 2,
				y - d / 2,
				d,
				d,
			);
			ctx.filter = "none";
		} else {
			ctx.fillStyle = color;
			ctx.font = `700 ${d * 0.42}px "Roboto Condensed", sans-serif`;
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(l.life.label.slice(0, 1), x, y + 0.5);
		}
		ctx.restore();
		ctx.strokeStyle = color;
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.arc(x, y, d / 2, 0, 7);
		ctx.stroke();
		const born = seenLife.get(l.life.id);
		if (born !== undefined && now - born < 1500 && !reduce) {
			ctx.globalAlpha = 1 - (now - born) / 1500;
			ctx.beginPath();
			ctx.arc(x, y, d / 2 + (now - born) / 60, 0, 7);
			ctx.stroke();
			ctx.globalAlpha = 1;
		}
		if (rowH >= 9 && P < ZONE - 2) {
			ctx.font = `600 ${Math.max(9, Math.min(12.5, rowH * 0.75))}px "Roboto Condensed", sans-serif`;
			ctx.fillStyle = "rgba(236,244,250,.92)";
			ctx.textAlign = "left";
			ctx.textBaseline = "middle";
			const age = l.life.born !== undefined ? Math.floor(yearOf(P) - l.life.born) : null;
			ctx.fillText(
				`${l.life.label}${age !== null && age > 0 && age < 200 ? ` · ${age} tuổi` : ""}`,
				x + d / 2 + 5,
				y,
			);
		}
	}

	// ---- card & ticker ----
	function showCard(e: Ev) {
		shown = e;
		const f = db.films[e.film];
		const deaths = lines.filter(
			(l) =>
				(l.endKind === "death" || l.endKind === "unsure") &&
				(l.evId === e.id || Math.abs(l.end - e.u) < 0.01),
		);
		const shifts = SHIFTS.filter((s) => s.ev === e.id);
		const color = laneColor(e.lane);
		const laneName =
			e.lane === "D" ? "Ngày Tận Thế" : (LANES.find((l) => l.id === e.lane)?.name ?? "");
		card.style.setProperty("--a", color);
		card.innerHTML = `
			<div class="pl-cardtop">
				${f ? `<img class="pl-poster" alt="" src="${imgSrc(e.film)}">` : ""}
				<div>
					<div class="pl-tags"><span>${esc(laneName)}</span>${e.key ? "<span class=key>Bước ngoặt</span>" : ""}${e.tag ? `<span class=old>${esc(e.tag)}</span>` : ""}</div>
					<h2>${esc(e.title)}</h2>
					<p class="pl-film">${f ? `${esc(filmVn(e.film))}${filmEn(e.film) !== filmVn(e.film) ? ` <i>(${esc(filmEn(e.film))})</i>` : ""}` : ""}</p>
					<p class="pl-date">${esc(e.date)}</p>
				</div>
			</div>
			<p>${esc(e.text)}</p>
			${e.effect ? `<p class="pl-effect"><b>Hệ quả →</b> ${esc(e.effect)}</p>` : ""}
			${shifts.length ? `<div class="pl-shifts">${shifts.map((s) => `<span><b>${KIND[s.kind]}</b> · ${esc(s.text)}</span>`).join("")}</div>` : ""}
			${deaths.length ? `<div class="pl-deaths">${deaths.map((l) => `<span>✕ <b>${esc(l.life.label)}</b>${l.endKind === "unsure" ? " (chưa rõ)" : ""} · ${esc(l.how)}</span>`).join("")}</div>` : ""}
			<button type="button" class="pl-fold" data-p="fold">${card.classList.contains("open") ? "Thu gọn ▴" : "Xem thêm ▾"}</button>
			<div class="pl-cast">${e.cast
				.slice(0, 7)
				.map(
					(id) =>
						`<button type="button" data-p="person:${id}" data-who="${id}" data-when="${Math.floor(yearOf(e.u))}" aria-label="${esc(db.peopleById[id]?.[1] ?? id)}">${faceHtml(id, 30, yearOf(e.u))}</button>`,
				)
				.join(
					"",
				)}${e.ref ? `<button type="button" class="pl-more" data-p="event:${e.ref}">Chi tiết ↗</button>` : ""}</div>`;
	}

	function notice(html: string, color: string) {
		const n = document.createElement("div");
		n.style.setProperty("--a", color);
		n.innerHTML = html;
		ticker.prepend(n);
		while (ticker.children.length > 4) ticker.lastElementChild?.remove();
		setTimeout(() => n.classList.add("out"), 3600);
		setTimeout(() => n.remove(), 4200);
	}

	const seenLife = new Map<string, number>();
	function crossings(from: number, to: number, now: number, quiet: boolean) {
		for (const e of list) {
			if (e.u > from && e.u <= to && !seen.has(e.id)) {
				seen.set(e.id, quiet ? now - 9e3 : now);
				if (!quiet) {
					showCard(e);
					dwell += e.key ? 2.1 : 0.9;
				}
			}
		}
		for (const l of lines) {
			const name = esc(l.life.label);
			const color = laneColor(l.life.lane);
			if (l.start > from && l.start <= to && !lifeSeen.has(`${l.life.id}+`)) {
				lifeSeen.add(`${l.life.id}+`);
				seenLife.set(l.life.id, quiet ? now - 9e3 : now);
				const y = Math.floor(yearOf(l.start));
				if (!quiet)
					notice(
						`<b>★ ${name}</b> ${l.life.born !== undefined ? `ra đời · ${l.approx ? "khoảng " : ""}${y}` : `xuất hiện · ${l.start >= ZONE ? "" : y}`}`,
						color,
					);
			}
			if (
				(l.endKind === "death" || l.endKind === "unsure") &&
				l.end > from &&
				l.end <= to &&
				!lifeSeen.has(`${l.life.id}-`)
			) {
				lifeSeen.add(`${l.life.id}-`);
				if (!quiet) notice(`<b class="d">✕ ${name}</b> ${esc(l.endText)}`, DEATH);
			}
		}
	}

	function renderEndBtns() {
		card.querySelector(".pl-endbtns")?.remove();
		const more =
			level < 2
				? `<button type="button" class="pl-cta" data-p="spoil:2"><span class="qmark">?</span>Xem tiếp sau Doomsday (có tiết lộ)</button>`
				: "";
		card.insertAdjacentHTML(
			"beforeend",
			`<div class="pl-endbtns">${more}<button type="button" data-p="restart">↺ Xem lại</button><button type="button" data-p="close">Về bản đồ</button></div>`,
		);
	}

	function jump(u: number) {
		P = Math.max(0, Math.min(stop, u));
		seen = new Map();
		lifeSeen = new Set();
		ticker.textContent = "";
		unpinTip();
		const now = performance.now();
		crossings(-1, P, now, true);
		const lastEv = [...list].reverse().find((e) => e.u <= P);
		if (lastEv) showCard(lastEv);
		else intro();
		if (P >= stop - 0.02) renderEndBtns();
		dwell = 0;
	}

	function intro() {
		shown = null;
		card.style.setProperty("--a", DOOM);
		card.innerHTML = `<button type="button" class="pl-fold" data-p="fold">${card.classList.contains("open") ? "Thu gọn ▴" : "Xem thêm ▾"}</button><div class="pl-tags"><span>Hướng dẫn</span></div><h2>Hành trình hơn 1.000 năm</h2>
		<p>Mỗi làn màu là một vũ trụ. Mỗi đường kẻ là cuộc đời một nhân vật: bắt đầu khi họ ra đời hoặc xuất hiện, kết thúc bằng dấu ✕ khi qua đời. Rê chuột vào dấu ✕ để xem nguyên nhân.</p>
		<p>Vòng tròn vàng đánh dấu lúc một nhân vật chuyển sang dòng thời gian khác, một nhánh mới tách ra, hoặc các thế giới hợp nhất.</p>
		<p class="pl-effect"><b>Theo dõi mũi tên đứt nét</b> để thấy sự kiện nào dẫn tới sự kiện nào, cho tới lúc ba thế giới va chạm trong Avengers: Ngày Tận Thế.</p>
		<p class="pl-date">Phím tắt: Space tạm dừng · ← → tua · Esc đóng</p>`;
	}

	// ---- loop ----
	function frame(now: number) {
		const dt = Math.min(0.1, (now - last) / 1000);
		last = now;
		if (playing) {
			if (dwell > 0) dwell -= dt * speed;
			else {
				const next = Math.min(stop, P + dt * RATE * speed);
				crossings(P, next, now, false);
				P = next;
				if (P >= stop) finish();
			}
		}
		scrub.value = String(P);
		yearEl.textContent = yearText(P);
		let era = "";
		for (const [u, name] of ERAS) if (P >= u) era = name;
		eraEl.textContent = era;
		draw(now);
		raf = requestAnimationFrame(frame);
	}

	function setPlaying(on: boolean) {
		playing = on;
		playBtn.textContent = on ? "❚❚" : "▶";
		playBtn.setAttribute("aria-label", on ? "Tạm dừng" : "Phát");
	}

	function finish() {
		setPlaying(false);
		card.classList.add("open");
		const fold = card.querySelector(".pl-fold");
		if (fold) fold.textContent = "Thu gọn ▴";
		renderEndBtns();
	}

	function askSpoil(nextLevel: number) {
		root.querySelector(".pl-confirm")?.remove();
		setPlaying(false);
		const modal = document.createElement("div");
		modal.className = "pl-confirm";
		modal.setAttribute("role", "alertdialog");
		modal.setAttribute("aria-modal", "true");
		modal.setAttribute("aria-labelledby", "plWarnTitle");
		modal.innerHTML = `<div class="pl-confirmbox"><div class="warnbox"><span class="qmark big">!</span><h2 id="plWarnTitle">Cảnh báo tiết lộ nội dung</h2></div><p>Phần tiếp theo kể động cơ của Doom, các bước ngoặt và kết phim Avengers: Doomsday. Nếu chưa xem phim, bạn nên dừng lại ở đây.</p><div class="pl-endbtns"><button type="button" class="pl-cta" data-p="confirmspoil:${nextLevel}">Tôi hiểu, xem tiếp</button><button type="button" data-p="cancelspoil">Để sau</button></div></div>`;
		root.append(modal);
		modal
			.querySelector<HTMLButtonElement>('[data-p="cancelspoil"]')
			?.focus({ preventScroll: true });
	}

	function close() {
		activeClose = null;
		cancelAnimationFrame(raf);
		ro.disconnect();
		removeEventListener("keydown", onKey, true);
		root.remove();
		if (host.syncModal) host.syncModal();
		else {
			document.body.style.overflow = "";
			const appRoot = document.getElementById("root") as HTMLElement | null;
			if (appRoot) appRoot.inert = false;
		}
		host.onClose?.();
		if (invoker?.isConnected) invoker.focus({ preventScroll: true });
	}
	activeClose = close;

	root.addEventListener("click", (ev) => {
		const t = (ev.target as Element).closest<HTMLElement>("[data-p]");
		if (!t) return;
		const [k, v = ""] = (t.dataset.p as string).split(":");
		if (k === "close") close();
		if (k === "fold") {
			card.classList.toggle("open");
			t.textContent = card.classList.contains("open") ? "Thu gọn ▴" : "Xem thêm ▾";
		}
		if (k === "play") {
			if (!playing && P >= stop) jump(0);
			setPlaying(!playing);
		}
		if (k === "restart") {
			jump(0);
			setPlaying(true);
		}
		if (k === "speed") {
			speed = Number(v);
			for (const b of root.querySelectorAll<HTMLButtonElement>("[data-p^=speed]")) {
				const on = b.dataset.p === `speed:${v}`;
				b.classList.toggle("on", on);
				b.setAttribute("aria-pressed", String(on));
			}
		}
		if (k === "castmode") {
			coreOnly = !coreOnly;
			t.textContent = coreOnly ? `Chính (${CORE_LIVES.size})` : `Tất cả (${LIVES.length})`;
			t.setAttribute("aria-pressed", String(!coreOnly));
			const was = P;
			layout();
			rebuild();
			jump(Math.min(was, stop));
		}
		if (k === "spoil") {
			if (Number(v) > level) {
				askSpoil(Number(v));
				return;
			}
			const was = P;
			level = Number(v);
			host.setSpoiler(level);
			rebuild();
			jump(Math.min(was, stop));
			setPlaying(true);
		}
		if (k === "confirmspoil") {
			root.querySelector(".pl-confirm")?.remove();
			const was = P;
			level = Number(v);
			host.setSpoiler(level);
			rebuild();
			jump(Math.min(was, stop));
			setPlaying(true);
		}
		if (k === "cancelspoil") {
			root.querySelector(".pl-confirm")?.remove();
			playBtn.focus({ preventScroll: true });
		}
		if (k === "focus") {
			unpinTip();
			const e = byId.get(v);
			if (e && e.z <= level) showCard(e);
		}
		if (k === "person" || k === "event") {
			unpinTip();
			setPlaying(false);
			host.open(`${k}:${v}`);
		}
	});
	scrub.addEventListener("input", () => {
		jump(Number(scrub.value));
	});

	// Hover / tap on the canvas: event diamonds and portraits.
	function hit(
		ex: number,
		ey: number,
	): { kind: "event" | "person" | "mark"; id: string; label: string; mark?: Mark } | null {
		const c = cam();
		for (const e of list) {
			if (!seen.has(e.id)) continue;
			if (Math.hypot(X(e.u, c) - ex, headY(e.lane) - ey) < 11)
				return { kind: "event", id: e.id, label: e.title };
		}
		for (let i = marks.length - 1; i >= 0; i--) {
			const m = marks[i] as Mark;
			if (ex >= m.x && ex <= m.x + m.w && ey >= m.y && ey <= m.y + m.h)
				return { kind: "mark", id: m.ev, label: "", mark: m };
		}
		for (const l of lines) {
			if (l.start > P) continue;
			const u = P < l.end ? P : l.end;
			if (Math.hypot(X(u, c) - ex, lineY(l, u) - ey) < Math.max(8, rowH * 0.7))
				return { kind: "person", id: l.life.id, label: l.life.label };
		}
		return null;
	}
	let lastPointer = "mouse";
	let pinnedKey = "";
	function unpinTip() {
		pinnedKey = "";
		tip.classList.remove("pinned");
		tip.hidden = true;
	}
	function showTip(ev: PointerEvent | MouseEvent, touchPin = false) {
		const r = canvas.getBoundingClientRect();
		const h = hit(ev.clientX - r.left, ev.clientY - r.top);
		canvas.style.cursor = h ? "pointer" : "default";
		tip.hidden = !h;
		let rich = h?.mark
			? h.mark.html()
			: h?.kind === "person" && host.card
				? host.card(h.id, yearOf(P))
				: "";
		if (touchPin && h && rich) {
			const act =
				h.kind === "mark"
					? byId.get(h.id) && (byId.get(h.id) as Ev).z <= level
						? `focus:${h.id}`
						: h.mark?.who
							? `person:${h.mark.who}`
							: ""
					: `person:${h.id}`;
			if (act)
				rich += `<button type="button" class="pl-tipbtn" data-p="${act}">Xem chi tiết ↗</button>`;
		}
		tip.classList.toggle("rich", !!rich);
		tip.classList.toggle("pinned", touchPin && !!h);
		if (h?.mark) tip.style.setProperty("--a", h.mark.color);
		else if (h?.kind === "person")
			tip.style.setProperty("--a", laneColor(db.peopleById[h.id]?.[4] ?? "A"));
		else tip.style.removeProperty("--a");
		if (h) {
			if (rich) tip.innerHTML = rich;
			else tip.textContent = h.kind === "event" ? h.label : `${h.label} · mở hồ sơ`;
			const tw = tip.offsetWidth;
			const th = tip.offsetHeight;
			let tx = ev.clientX - r.left + 14;
			let ty = ev.clientY - r.top + 14;
			if (tx + tw > r.width - 8) tx = Math.max(8, ev.clientX - r.left - tw - 14);
			if (ty + th > r.height - 8) ty = Math.max(8, r.height - th - 8);
			tip.style.left = `${tx}px`;
			tip.style.top = `${ty}px`;
		}
		return h;
	}
	canvas.addEventListener("pointerdown", (ev) => {
		lastPointer = ev.pointerType || "mouse";
	});
	canvas.addEventListener("pointermove", (ev) => {
		if (ev.pointerType === "touch" || pinnedKey) return;
		showTip(ev);
	});
	canvas.addEventListener("pointerleave", (ev) => {
		if (ev.pointerType === "touch" || pinnedKey) return;
		tip.hidden = true;
	});
	canvas.addEventListener("click", (ev) => {
		if (lastPointer === "touch") {
			const r = canvas.getBoundingClientRect();
			const h = hit(ev.clientX - r.left, ev.clientY - r.top);
			if (!h) {
				unpinTip();
				return;
			}
			setPlaying(false);
			if (h.kind === "event") {
				unpinTip();
				showCard(byId.get(h.id) as Ev);
				return;
			}
			const key = `${h.kind}:${h.id}:${h.mark?.who ?? ""}`;
			if (pinnedKey !== key) {
				pinnedKey = key;
				showTip(ev, true);
				return;
			}
			unpinTip();
			if (h.kind === "mark") {
				const e = byId.get(h.id);
				if (e && e.z <= level) showCard(e);
				else if (h.mark?.who) host.open(`person:${h.mark.who}`);
			} else host.open(`person:${h.id}`);
			return;
		}
		const h = showTip(ev);
		if (!h) return;
		setPlaying(false);
		if (h.kind === "mark") {
			const e = byId.get(h.id);
			if (e && e.z <= level) showCard(e);
			else if (h.mark?.who) host.open(`person:${h.mark.who}`);
		} else if (h.kind === "event") showCard(byId.get(h.id) as Ev);
		else host.open(`person:${h.id}`);
	});

	function onKey(ev: KeyboardEvent) {
		if (
			!root.isConnected ||
			document.getElementById("veil")?.hidden === false ||
			document.getElementById("trailer")
		)
			return;
		if (ev.key === "Escape") {
			ev.preventDefault();
			const confirmEl = root.querySelector(".pl-confirm");
			if (confirmEl) {
				confirmEl.remove();
				playBtn.focus({ preventScroll: true });
				return;
			}
			close();
		} else if (ev.key === " " && !(ev.target as Element).matches("button,input")) {
			ev.preventDefault();
			setPlaying(!playing);
		} else if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
			if ((ev.target as Element).matches("input")) return;
			ev.preventDefault();
			const n = list.find((e) => e.u > P + 0.01);
			const p = [...list].reverse().find((e) => e.u < P - 0.01);
			if (ev.key === "ArrowRight" && n) jump(n.u);
			if (ev.key === "ArrowLeft") jump(p ? p.u : 0);
		}
	}
	const ro = new ResizeObserver(() => layout());
	ro.observe(stage);
	addEventListener("keydown", onKey, true);

	layout();
	rebuild();
	jump(0);
	root.querySelector<HTMLButtonElement>('[data-p="speed:1"]')?.classList.add("on");
	(root.querySelector(".pl-x") as HTMLButtonElement).focus({ preventScroll: true });
	document.fonts?.load('700 12px "Roboto Condensed"').finally(() => {
		last = performance.now();
		raf = requestAnimationFrame(frame);
	});
}

export type { Db };
