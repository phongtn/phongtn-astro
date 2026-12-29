import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { MAP, type Pt, type Terrain } from "./terrain";

const SIZE = 10;
const RAMP = [
	0xd6d09e, 0xcdca92, 0xbebe82, 0xaab072, 0x96a064, 0xb09e68, 0xc8a470, 0xd8b282, 0xe8c8a0,
	0xf6e4c8,
];
const X = (m: number) => (m / MAP - 0.5) * SIZE;
const mix = THREE.MathUtils.lerp;
const smoothstep = THREE.MathUtils.smoothstep;

export interface Sky {
	/** Unit vector to the sun: east, up, south. */
	sun: [number, number, number];
}

export function createScene(stage: HTMLElement, terrain: Terrain, onFrame: () => void) {
	const small = Math.min(window.innerWidth, window.innerHeight) < 700;
	const renderer = new THREE.WebGLRenderer({
		antialias: true,
		powerPreference: "high-performance",
	});
	renderer.setPixelRatio(Math.min(3, window.devicePixelRatio || 1));
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.autoUpdate = false;
	stage.prepend(renderer.domElement);

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 120);
	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableDamping = true;
	controls.dampingFactor = 0.1;
	controls.minDistance = 4;
	controls.maxDistance = 45;
	controls.maxPolarAngle = 1.42;
	controls.screenSpacePanning = false;
	controls.zoomToCursor = true;

	const hemi = new THREE.HemisphereLight(0xffffff, 0x9a8f78, 1);
	const sun = new THREE.DirectionalLight(0xffffff, 2);
	sun.castShadow = true;
	sun.shadow.mapSize.setScalar(small ? 2048 : 3072);
	sun.shadow.radius = 1.6;
	sun.shadow.bias = -0.0006;
	sun.shadow.normalBias = 0.02;
	Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 50 });
	scene.add(hemi, sun);

	// ---------------------------------------------------------------- printed layer: lakes
	const print = document.createElement("canvas");
	const px = 2048;
	print.width = print.height = px;
	const ink = print.getContext("2d");
	if (ink) {
		ink.scale(px / MAP, px / MAP);
		const lakes = new Path2D(terrain.lakes);
		ink.fillStyle = "#6fa9d1";
		ink.fill(lakes);
		ink.strokeStyle = "#3f7aa3";
		ink.lineWidth = 0.7;
		ink.stroke(lakes);
	}
	const printTex = new THREE.CanvasTexture(print);
	printTex.colorSpace = THREE.SRGBColorSpace;
	printTex.premultiplyAlpha = true;
	printTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
	const paper = (color: THREE.Color) => {
		const m = new THREE.MeshLambertMaterial({ color, map: printTex });
		m.onBeforeCompile = (s) => {
			s.fragmentShader = s.fragmentShader.replace(
				"#include <map_fragment>",
				"vec4 ink = texture2D(map, vMapUv); diffuseColor.rgb = diffuseColor.rgb * (1.0 - ink.a) + ink.rgb;",
			);
		};
		return m;
	};

	// ---------------------------------------------------------------- sheets
	const nb = terrain.bands.length;
	const thick = THREE.MathUtils.clamp(1.5 / nb, 0.13, 0.22);
	const gap = THREE.MathUtils.clamp(4 / nb, 0.36, 0.7);
	const rampAt = (f: number) => {
		const k = f * (RAMP.length - 1);
		const i = Math.min(RAMP.length - 2, Math.floor(k));
		return new THREE.Color(RAMP[i]).lerp(new THREE.Color(RAMP[i + 1]), k - i);
	};

	function sheet(shapes: Terrain["bands"][number]["shapes"], color: THREE.Color) {
		const tp: number[] = [];
		const uv: number[] = [];
		const ti: number[] = [];
		const wp: number[] = [];
		const wn: number[] = [];
		const wi: number[] = [];
		for (const s of shapes) {
			const all = [s.outer, ...s.holes];
			const start = tp.length / 3;
			for (const l of all)
				for (const p of l) {
					tp.push(X(p[0]), 0, X(p[1]));
					uv.push(p[0] / MAP, 1 - p[1] / MAP);
				}
			const flat = all.flat();
			const v = (l: Pt[]) => l.map((p) => new THREE.Vector2(p[0], p[1]));
			for (const f of THREE.ShapeUtils.triangulateShape(v(s.outer), s.holes.map(v))) {
				const [a, b, c] = f as [number, number, number];
				const [A, B, C] = [flat[a]!, flat[b]!, flat[c]!];
				const up = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) < 0;
				ti.push(start + a, start + (up ? b : c), start + (up ? c : b));
			}
			all.forEach((l, h) => {
				const ccw = THREE.ShapeUtils.area(v(l)) > 0;
				const sign = ccw === (h === 0) ? 1 : -1;
				const n = l.length;
				const normals = l.map((p, i) => {
					const q = l[(i + 1) % n]!;
					const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
					return [((q[1] - p[1]) / d) * sign, (-(q[0] - p[0]) / d) * sign] as Pt;
				});
				for (let i = 0; i < n; i++) {
					const p = l[i]!;
					const q = l[(i + 1) % n]!;
					const own = normals[i]!;
					const near = (o: Pt): Pt => {
						if (own[0] * o[0] + own[1] * o[1] < 0.6) return own;
						const k = Math.hypot(own[0] + o[0], own[1] + o[1]);
						return [(own[0] + o[0]) / k, (own[1] + o[1]) / k];
					};
					const a = near(normals[(i - 1 + n) % n]!);
					const b = near(normals[(i + 1) % n]!);
					const k = wp.length / 3;
					wp.push(X(p[0]), 0, X(p[1]), X(q[0]), 0, X(q[1]));
					wp.push(X(q[0]), -thick, X(q[1]), X(p[0]), -thick, X(p[1]));
					wn.push(a[0], 0, a[1], b[0], 0, b[1], b[0], 0, b[1], a[0], 0, a[1]);
					if (sign > 0) wi.push(k, k + 1, k + 2, k, k + 2, k + 3);
					else wi.push(k, k + 2, k + 1, k, k + 3, k + 2);
				}
			});
		}
		const top = new THREE.BufferGeometry();
		top.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3));
		top.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
		top.setAttribute(
			"normal",
			new THREE.Float32BufferAttribute(
				tp.map((_, i) => (i % 3 === 1 ? 1 : 0)),
				3,
			),
		);
		top.setIndex(ti);
		const wall = new THREE.BufferGeometry();
		wall.setAttribute("position", new THREE.Float32BufferAttribute(wp, 3));
		wall.setAttribute("normal", new THREE.Float32BufferAttribute(wn, 3));
		wall.setIndex(wi);
		const face = new THREE.Mesh(top, paper(color));
		const side = new THREE.Mesh(
			wall,
			new THREE.MeshLambertMaterial({
				color: color.clone().lerp(new THREE.Color(0xf4ead4), 0.4),
				side: THREE.DoubleSide,
			}),
		);
		face.material.shadowSide = THREE.DoubleSide;
		const g = new THREE.Group();
		for (const m of [face, side]) {
			m.castShadow = m.receiveShadow = true;
			g.add(m);
		}
		return g;
	}

	/** Vector lines, so they stay sharp at any zoom, unlike a printed texture. */
	function pen(lines: Pt[][], loop: boolean, color: number, opacity: number, y: number) {
		const p: number[] = [];
		for (const l of lines)
			for (let i = loop ? 0 : 1; i < l.length; i++) {
				const a = l[(i - 1 + l.length) % l.length]!;
				const b = l[i]!;
				p.push(X(a[0]), y, X(a[1]), X(b[0]), y, X(b[1]));
			}
		const g = new THREE.BufferGeometry();
		g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
		return new THREE.LineSegments(
			g,
			new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
		);
	}
	const fine = (b: number) => pen(terrain.fineLines[b] ?? [], false, 0x4a3a18, 0.34, 0.006);

	const square: Pt[] = [
		[0, 0],
		[MAP, 0],
		[MAP, MAP],
		[0, MAP],
	];
	const base = sheet([{ outer: square, holes: [] }], new THREE.Color(0xc9c79a));
	base.add(fine(0));
	scene.add(base);
	const board = new THREE.Mesh(
		new THREE.BoxGeometry(SIZE + 0.5, 0.14, SIZE + 0.5),
		new THREE.MeshLambertMaterial({ color: 0xf6f5f1 }),
	);
	board.position.y = -thick - 0.07;
	board.receiveShadow = true;
	const table = new THREE.Mesh(
		new THREE.PlaneGeometry(200, 200),
		new THREE.ShadowMaterial({ opacity: 0.22 }),
	);
	table.rotation.x = -Math.PI / 2;
	table.position.y = -thick - 0.15;
	table.receiveShadow = true;
	scene.add(board, table);
	const sheets = terrain.bands.map((b, i) => {
		const g = sheet(b.shapes, rampAt(nb > 1 ? i / (nb - 1) : 0));
		const rims = b.shapes.flatMap((s) => [s.outer, ...s.holes]);
		g.add(fine(i + 1), pen(rims, true, 0x4a3512, 0.5, 0.004));
		scene.add(g);
		return g;
	});
	for (const m of terrain.heightMarks()) {
		const c = document.createElement("canvas");
		c.width = 256;
		c.height = 96;
		const t = c.getContext("2d");
		if (!t) break;
		t.font = "600 76px 'Be Vietnam Pro', system-ui, sans-serif";
		t.textAlign = "center";
		t.textBaseline = "middle";
		t.fillStyle = "#43340f";
		t.fillText(m.text, 128, 52);
		const tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = printTex.anisotropy;
		const mark = new THREE.Mesh(
			new THREE.PlaneGeometry(0.5, 0.1875),
			new THREE.MeshBasicMaterial({
				map: tex,
				transparent: true,
				opacity: 0.85,
				depthWrite: false,
			}),
		);
		mark.rotation.x = -Math.PI / 2;
		mark.position.set(X(m.x), 0.012, X(m.y));
		sheets[m.b - 1]?.add(mark);
	}

	// ---------------------------------------------------------------- route
	const path: { x: number; y: number; b: number }[] = [];
	for (const r of terrain.route) {
		const b = terrain.bandAt(r[0], r[1]);
		const last = path[path.length - 1];
		if (last && last.b !== b) path.push({ x: r[0], y: r[1], b: last.b });
		path.push({ x: r[0], y: r[1], b });
	}
	const flat = new Float32Array(path.length * 3);
	const ribbon = (color: number, linewidth: number, order: number, through = false) => {
		const line = new Line2(
			new LineGeometry(),
			new LineMaterial({
				color,
				linewidth,
				depthWrite: false,
				depthTest: !through,
				transparent: through,
				opacity: through ? 0.38 : 1,
				polygonOffset: true,
				polygonOffsetFactor: -2,
				polygonOffsetUnits: -8,
			}),
		);
		line.renderOrder = order;
		line.frustumCulled = false;
		scene.add(line);
		return line;
	};
	// the first one shows faintly where a sheet hides the course
	const lines = [ribbon(0xe2482b, 2.6, 3, true), ribbon(0xffffff, 6, 1), ribbon(0xe2482b, 3.4, 2)];

	let explode = 0;
	const topOf = (b: number) => b * (thick + gap * explode);
	const place = (x: number, y: number, b: number, out = new THREE.Vector3()) =>
		out.set(X(x), topOf(b) + 0.02, X(y));

	function setExplode(e: number) {
		explode = e;
		sheets.forEach((s, i) => {
			s.position.y = topOf(i + 1);
		});
		path.forEach((p, i) => {
			flat[3 * i] = X(p.x);
			flat[3 * i + 1] = topOf(p.b) + 0.02;
			flat[3 * i + 2] = X(p.y);
		});
		for (const l of lines) {
			l.geometry.dispose();
			l.geometry = new LineGeometry();
			l.geometry.setPositions(flat);
		}
		if (!touched) aim();
		renderer.shadowMap.needsUpdate = true;
		need();
	}

	// ---------------------------------------------------------------- light
	const day = new THREE.Color(0xd8d4cb);
	const night = new THREE.Color(0x3c4a68);
	const warm = new THREE.Color(0xffb56b);
	const white = new THREE.Color(0xfff6e4);
	const moon = new THREE.Color(0xa9bdf0);
	scene.background = day.clone();
	function setSky({ sun: [e, u, s] }: Sky) {
		const lit = smoothstep(u, -0.12, 0.12);
		const high = smoothstep(u, 0, 0.5);
		if (u > -0.02) sun.position.set(e, Math.max(0.24, u), s);
		else sun.position.set(0.5, 0.75, -0.45);
		sun.position.normalize().multiplyScalar(22);
		sun.color.copy(u > -0.02 ? warm.clone().lerp(white, high) : moon);
		sun.intensity = u > -0.02 ? mix(1.5, 2.7, high) : 1.5;
		hemi.intensity = mix(1.7, 2.05, lit);
		hemi.color.set(0x9fb2e0).lerp(new THREE.Color(0xffffff), lit);
		(scene.background as THREE.Color).copy(night).lerp(day, lit);
		stage.dataset.night = String(lit < 0.5);
		renderer.shadowMap.needsUpdate = true;
		need();
	}

	// ---------------------------------------------------------------- camera and frames
	let touched = false;
	controls.addEventListener("start", () => {
		touched = true;
		stage.dataset.touched = "true";
	});
	controls.addEventListener("change", need);
	/** Outline used to frame the map: its corners and the course, at their present heights. */
	const frame = (): THREE.Vector3[] => [
		...square.map((p) => place(p[0], p[1], terrain.bandAt(p[0], p[1]))),
		...[-1, 1].flatMap((a) => [-1, 1].map((b) => new THREE.Vector3(a * 5.2, -thick, b * 5.2))),
		...terrain.ways.map((w) => place(w.x, w.y, w.band)),
	];
	function aim() {
		const pts = frame();
		const tall = THREE.MathUtils.clamp((1.35 - camera.aspect) / 0.7, 0, 1);
		const dir = new THREE.Vector3(mix(-0.28, -0.1, tall), mix(0.98, 1.75, tall), 1).normalize();
		const h = stage.clientHeight || 1;
		const headroom = (2 * Math.min(92, h * 0.16)) / h;
		const target = new THREE.Vector3(0, topOf(nb) * 0.3, 0);
		const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
		let dist = 30;
		for (let k = 0; k < 9; k++) {
			camera.position.copy(dir).multiplyScalar(dist).add(target);
			camera.lookAt(target);
			camera.updateMatrixWorld();
			const s = pts.map((p) => p.clone().project(camera));
			const xs = s.map((p) => p.x);
			const ys = s.map((p) => p.y);
			const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
			const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
			const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
			const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
			target.addScaledVector(right, ((x0 + x1) / 2) * t * camera.aspect * dist);
			target.addScaledVector(up, ((y0 + y1) / 2 + headroom / 2) * t * dist);
			dist *= Math.max((x1 - x0) / 1.95, (y1 - y0) / (1.92 - headroom));
		}
		camera.position.copy(dir).multiplyScalar(dist).add(target);
		controls.target.copy(target);
		controls.update();
	}
	function resize() {
		const w = stage.clientWidth;
		const h = stage.clientHeight;
		if (!w || !h) return;
		renderer.setSize(w, h);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		if (!touched) aim();
		need();
	}
	new ResizeObserver(resize).observe(stage);

	// a phone that cannot keep up at full sharpness steps down once or twice
	let last = 0;
	let slow = 0;
	function pace(now: number) {
		const ms = now - last;
		last = now;
		if (ms > 250) return;
		slow = ms > 48 ? slow + 1 : Math.max(0, slow - 1);
		if (slow > 24 && renderer.getPixelRatio() > 1.5) {
			renderer.setPixelRatio(Math.max(1.5, renderer.getPixelRatio() - 0.75));
			slow = 0;
		}
	}

	let queued = false;
	function need() {
		if (queued) return;
		queued = true;
		requestAnimationFrame((now) => {
			queued = false;
			pace(now);
			const t = controls.target;
			t.set(
				THREE.MathUtils.clamp(t.x, -5, 5),
				THREE.MathUtils.clamp(t.y, 0, 6),
				THREE.MathUtils.clamp(t.z, -5, 5),
			);
			controls.update(); // keeps asking for frames while the drag settles
			renderer.render(scene, camera);
			onFrame();
		});
	}

	const v = new THREE.Vector3();
	/** Screen position, in stage pixels, of a point on its sheet. */
	function project(x: number, y: number, b: number): Pt {
		place(x, y, b, v).project(camera);
		return [((v.x + 1) / 2) * stage.clientWidth, ((1 - v.y) / 2) * stage.clientHeight];
	}

	resize();
	return {
		setExplode,
		setSky,
		project,
		need,
		reset() {
			touched = false;
			aim();
			need();
		},
	};
}
