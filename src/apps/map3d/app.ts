import type { MapInfo } from "./maps";
import { createScene } from "./scene";
import { type MapData, type PlacedWay, createTerrain } from "./terrain";

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const vi = (v: number, digits = 0) =>
	v.toLocaleString("vi-VN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Direction to the sun (east, up, south) at local clock minutes, UTC+7. */
function sunAt(info: MapInfo, minutes: number): [number, number, number] {
	const [y = 2026, m = 1, d = 1] = info.date.split("-").map(Number);
	const doy = (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5;
	const rad = Math.PI / 180;
	const b = (2 * Math.PI * (doy - 81)) / 364;
	const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
	const dec = 23.44 * rad * Math.sin((2 * Math.PI * (doy - 81)) / 365.25);
	const lat = info.lat * rad;
	const hour = ((minutes - (720 - 4 * (info.lon - 105) - eot)) / 4) * rad;
	const east = -Math.cos(dec) * Math.sin(hour);
	const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour);
	const north = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(hour) * Math.sin(lat);
	return [east, up, -north];
}

async function start(info: MapInfo) {
	const stage = $("#stage");
	const res = await fetch(`/notes/research/running/${info.slug}/data.json`);
	if (!res.ok) throw new Error(`data.json: ${res.status}`);
	const data = (await res.json()) as MapData;
	const terrain = createTerrain(data);
	const { ways, total, route } = terrain;
	const main = ways.filter((w) => !w.minor);
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

	// ---------------------------------------------------------------- numbers and list
	$("#s-km").textContent = `${vi(data.stats.km, 1)} km`;
	$("#s-up").textContent = `${vi(data.stats.up)} m`;
	const mins = Math.round(data.stats.sec / 60);
	$("#s-time").textContent = `${Math.floor(mins / 60)} giờ ${mins % 60} phút`;

	const list = $("#ways");
	const letter = (i: number) => String.fromCharCode(65 + i);
	const rows = new Map<string, HTMLButtonElement>();
	main.forEach((w, i) => {
		const li = document.createElement("li");
		const b = document.createElement("button");
		b.type = "button";
		for (const [cls, text] of [
			["badge", letter(i)],
			["name", w.name],
			["meta", `${w.kind} · ${vi(w.el)} m`],
		] as const) {
			const s = document.createElement("span");
			s.className = cls;
			s.textContent = text;
			b.append(s);
		}
		b.addEventListener("click", () => select(w));
		li.append(b);
		list.append(li);
		rows.set(w.id, b);
	});

	// ---------------------------------------------------------------- labels on the map
	const layer = $("#labels");
	const labels = ways.map((w) => {
		const el = document.createElement(w.lake ? "span" : "button");
		el.className = `label${w.minor ? " minor" : ""}${w.lake ? " lake" : ""}`;
		const name = document.createElement("span");
		name.className = "name";
		name.textContent = w.name;
		const i = main.indexOf(w);
		if (i >= 0) {
			const b = document.createElement("span");
			b.className = "badge";
			b.textContent = letter(i);
			el.append(b);
		}
		el.append(name);
		if (!w.lake) {
			el.setAttribute("type", "button");
			el.setAttribute("aria-label", w.name);
			el.addEventListener("click", () => select(w));
		}
		layer.append(el);
		return { w, el, full: el.offsetWidth, h: el.offsetHeight };
	});
	const runner = $("#runner");
	let selected: PlacedWay | undefined = ways.find((w) => w.top) ?? main[0];
	let km = selected?.km ?? 0;

	/** Main labels win over small ones. One without room shrinks to its letter, or hides. */
	function layout() {
		const W = stage.clientWidth;
		const H = stage.clientHeight;
		const r = terrain.along(km);
		const [rx, ry] = scene.project(r[0], r[1], terrain.bandAt(r[0], r[1]));
		runner.style.transform = `translate(${rx}px,${ry}px)`;
		type Box = [number, number, number, number];
		const apart = (b: Box, t: Box) => b[2] < t[0] || b[0] > t[2] || b[3] < t[1] || b[1] > t[3];
		const taken = new Map<unknown, Box>([[runner, [rx - 9, ry - 9, rx + 9, ry + 9]]]);
		const free = (b: Box, own: unknown) =>
			[...taken].every(([k, t]) => k === own || (k === runner && own === selected) || apart(b, t));
		const rank = (w: PlacedWay) => (w === selected ? 0 : w.lake ? 3 : w.minor ? 2 : 1);
		const placed = [...labels]
			.sort((a, b) => rank(a.w) - rank(b.w))
			.map((l) => {
				const [x, y] = scene.project(l.w.x, l.w.y, l.w.band);
				return { l, x, y, top: y - (l.w.lake ? l.h / 2 : l.h + 9) };
			});
		const boxAt = (left: number, top: number, w: number, h: number): Box => [
			left - 1,
			top - 1,
			left + w + 1,
			top + h + 1,
		];
		const seen = (b: Box) => b[0] >= 2 && b[2] <= W - 2 && b[1] > 0 && b[3] < H + 10;
		// every main point keeps at least its letter; names then take the room that is left
		for (const { l, x, top } of placed) {
			if (l.w.minor) continue;
			const b = boxAt(x - l.h / 2, top, l.h, l.h);
			if (seen(b) && free(b, l.w)) taken.set(l.w, b);
		}
		for (const { l, x, top } of placed) {
			const full = [0.5, 0.12, 0.88]
				.map((f) => boxAt(x - l.full * f, top, l.full, l.h))
				.find((b) => seen(b) && free(b, l.w));
			if (full) taken.set(l.w, full);
			const box = taken.get(l.w);
			l.el.classList.toggle("off", !box);
			l.el.classList.toggle("short", !full && !!box);
			if (!box) continue;
			const left = Math.round(box[0] + 1);
			l.el.style.transform = `translate(${left}px,${Math.round(top)}px)`;
			l.el.style.setProperty("--tip", `${Math.round(x - left)}px`);
		}
	}

	const scene = createScene(stage, terrain, layout);

	// Labels let touches through, so a drag may start on one; a tap is matched to a label here.
	let down: { x: number; y: number; id: number } | undefined;
	stage.addEventListener("pointerdown", (e) => {
		down = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : undefined;
	});
	stage.addEventListener("pointerup", (e) => {
		const d = down;
		down = undefined;
		if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
		const hit = labels.find((l) => {
			if (l.w.lake || l.el.classList.contains("off")) return false;
			const b = l.el.getBoundingClientRect();
			const pad = 6;
			return (
				e.clientX > b.left - pad &&
				e.clientX < b.right + pad &&
				e.clientY > b.top - pad &&
				e.clientY < b.bottom + pad
			);
		});
		if (hit) select(hit.w);
	});

	// ---------------------------------------------------------------- profile: drag to move the runner
	const prof = $("#profile");
	const svg = $<SVGSVGElement>("#profile svg");
	const lo = Math.min(...route.map((r) => r[3]));
	const hi = Math.max(...route.map((r) => r[3]));
	const PH = 58;
	let PW = 0;
	const px = (d: number) => 10 + (d / total) * (PW - 20);
	const py = (e: number) => PH - 6 - ((e - lo) / (hi - lo)) * (PH - 18);
	function drawProfile() {
		PW = prof.clientWidth;
		if (!PW) return;
		svg.setAttribute("viewBox", `0 0 ${PW} ${PH}`);
		const line = route
			.filter((_, i) => i % 3 === 0 || i === route.length - 1)
			.map((r, i) => `${i ? "L" : "M"}${px(r[2]).toFixed(1)} ${py(r[3]).toFixed(1)}`)
			.join("");
		$("#p-area").setAttribute("d", `${line}V${PH}H${px(0)}Z`);
		$("#p-line").setAttribute("d", line);
		$("#p-ticks").setAttribute(
			"d",
			main
				.map((w) => `M${px(w.km).toFixed(1)} ${py(terrain.along(w.km)[3]).toFixed(1)}V${PH}`)
				.join(""),
		);
		cursor();
	}
	function cursor() {
		const r = terrain.along(km);
		const x = px(km).toFixed(1);
		$("#p-cur").setAttribute("d", `M${x} 0V${PH}`);
		const dot = $("#p-dot");
		dot.setAttribute("cx", x);
		dot.setAttribute("cy", py(r[3]).toFixed(1));
	}

	function setKm(v: number) {
		km = clamp(v, 0, total);
		const r = terrain.along(km);
		const clock = Math.round(data.t0 + r[4]);
		const time = `${String(Math.floor(clock / 60) % 24).padStart(2, "0")}:${String(clock % 60).padStart(2, "0")}`;
		$("#r-km").textContent = `Km ${vi(km, 1)}`;
		$("#r-el").textContent = `${vi(selected?.km === km ? selected.el : Math.round(r[3]))} m`;
		$("#r-time").textContent = `≈ ${time}`;
		prof.setAttribute("aria-valuenow", km.toFixed(1));
		prof.setAttribute("aria-valuetext", `Km ${vi(km, 1)}, ${Math.round(r[3])} mét, ${time}`);
		if (PW) cursor();
		scene.setSky({ sun: sunAt(info, clock % 1440) });
	}
	function mark() {
		for (const [id, b] of rows) b.setAttribute("aria-current", String(id === selected?.id));
		for (const l of labels) l.el.classList.toggle("on", l.w === selected);
	}
	function select(w: PlacedWay) {
		stop();
		open(false);
		selected = w;
		mark();
		setKm(w.km);
	}
	function scrub(v: number) {
		stop();
		selected = undefined;
		mark();
		setKm(v);
	}
	const fromEvent = (e: PointerEvent) => {
		const b = prof.getBoundingClientRect();
		scrub(((e.clientX - b.left - 10) / (b.width - 20)) * total);
	};
	prof.setAttribute("aria-valuemax", total.toFixed(1));
	prof.addEventListener("pointerdown", (e) => {
		prof.setPointerCapture(e.pointerId);
		fromEvent(e);
	});
	prof.addEventListener("pointermove", (e) => {
		if (prof.hasPointerCapture(e.pointerId)) fromEvent(e);
	});
	prof.addEventListener("keydown", (e) => {
		const step: Record<string, number> = {
			ArrowLeft: km - 0.5,
			ArrowDown: km - 0.5,
			ArrowRight: km + 0.5,
			ArrowUp: km + 0.5,
			Home: 0,
			End: total,
		};
		const to = step[e.key];
		if (to === undefined) return;
		e.preventDefault();
		scrub(to);
	});
	new ResizeObserver(drawProfile).observe(prof);

	// ---------------------------------------------------------------- play along the course
	const play = $<HTMLButtonElement>("#play");
	let playing = 0;
	function stop() {
		cancelAnimationFrame(playing);
		playing = 0;
		play.setAttribute("aria-label", "Chạy thử");
		play.setAttribute("aria-pressed", "false");
	}
	play.addEventListener("click", () => {
		if (playing) {
			stop();
			return;
		}
		if (km > total - 0.05) setKm(0);
		selected = undefined;
		mark();
		play.setAttribute("aria-label", "Dừng");
		play.setAttribute("aria-pressed", "true");
		let last = performance.now();
		const tick = (now: number) => {
			setKm(km + (Math.min(100, now - last) / 40000) * total);
			last = now;
			if (km >= total) stop();
			else playing = requestAnimationFrame(tick);
		};
		playing = requestAnimationFrame(tick);
	});

	// ---------------------------------------------------------------- the drawer with the details (phones)
	const panel = $("#panel");
	const grip = $<HTMLButtonElement>("#grip");
	function open(on: boolean) {
		panel.dataset.open = String(on);
		grip.setAttribute("aria-expanded", String(on));
		if (!on) $("#more").scrollTop = 0;
	}
	let from: number | undefined;
	let swiped = false;
	grip.addEventListener("pointerdown", (e) => {
		from = e.clientY;
		swiped = false;
		grip.setPointerCapture(e.pointerId);
	});
	grip.addEventListener("pointermove", (e) => {
		if (from === undefined || Math.abs(e.clientY - from) < 18) return;
		open(e.clientY < from);
		from = undefined;
		swiped = true;
	});
	grip.addEventListener("click", () => {
		if (!swiped) open(panel.dataset.open !== "true");
		swiped = false;
	});

	// ---------------------------------------------------------------- pull the sheets apart
	const range = $<HTMLInputElement>("#explode");
	const toggle = $<HTMLButtonElement>("#toggle");
	let anim = 0;
	const apply = (e: number) => {
		range.value = String(Math.round(e * 100));
		toggle.textContent = e > 0.05 ? "Ráp lại" : "Tách lớp";
		scene.setExplode(e);
	};
	function glide(to: number) {
		cancelAnimationFrame(anim);
		const from = Number(range.value) / 100;
		if (reduced) {
			apply(to);
			return;
		}
		const t0 = performance.now();
		const tick = (now: number) => {
			const f = clamp((now - t0) / 1100, 0, 1);
			apply(from + (to - from) * (f * f * (3 - 2 * f)));
			if (f < 1) anim = requestAnimationFrame(tick);
		};
		anim = requestAnimationFrame(tick);
	}
	range.addEventListener("input", () => {
		cancelAnimationFrame(anim);
		apply(Number(range.value) / 100);
	});
	toggle.addEventListener("click", () => glide(Number(range.value) > 5 ? 0 : 1));
	$("#reset").addEventListener("click", () => scene.reset());

	apply(0);
	mark();
	setKm(km);
	drawProfile();
	document.body.dataset.ready = "true";
	// label widths are measured again once the web font is in
	document.fonts.ready.then(() => {
		for (const l of labels) {
			l.el.classList.remove("short");
			l.full = l.el.offsetWidth;
			l.h = l.el.offsetHeight;
		}
		scene.need();
	});
	setTimeout(() => glide(0.5), reduced ? 0 : 500);
}

const info = JSON.parse($("#map-info").textContent ?? "{}") as MapInfo;
start(info).catch((e) => {
	console.error(e);
	document.body.dataset.ready = "failed";
});
