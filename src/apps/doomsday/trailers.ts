// Official trailers on YouTube (Marvel Entertainment, Sony Pictures, 20th Century
// Studios, or Movieclips for the oldest films), all checked to allow embedding.
export const TRAILERS: Record<string, string> = {
	x1: "VNxwlx6etXI",
	sm: "Lko8OP9_AjQ",
	x2: "KNIdceH7XOw",
	sm2: "b7Ym14wNp78",
	f05: "YP-UetX2qX0",
	x3: "ZQ0v5dXbw7M",
	sm3: "e5wUilOeOmg",
	f07: "Wiu5eZ_7vSY",
	im: "8ugaeA-nMTc",
	hu: "xbqNb2PFKKA",
	xo: "8TQ-gD4UCmI",
	im2: "qsRZghNciIo",
	th: "JOddp-nlNvQ",
	xf: "mQnV4SnxIXw",
	ca: "JerVrbLldXw",
	av: "hIR8Ar-Z4hw",
	asm: "-tnxzJ0SSOw",
	im3: "f_h95mEd4TI",
	tw: "DwG56k6VGOE",
	td: "npvJ9FTgZbM",
	ws: "7SlILk2WMTI",
	asm2: "DlM2CWNTQ84",
	df: "pK2zYHWDZKo",
	gg: "d96cjJhvlMA",
	au: "JAUoeqvedMo",
	am: "pWdKf3MneyI",
	f15: "_rRoD28-WgU",
	dp: "9vN6DHB6bJc",
	cw: "dKrVegVI0Us",
	xa: "PfBVIHgQbYk",
	ds: "Lt-U_t2pUHI",
	lg: "Div0iP65aZo",
	gg2: "dW1BIid8Osg",
	hc: "rk-dF1lIbIg",
	rg: "ue80QwXMRHg",
	bp: "xjDjIWPwcPU",
	iw: "6ZfuNTqbHE8",
	dp2: "20bpjtCbCz0",
	aw: "8_rTIAOohas",
	cm: "Z1BCujX3pw8",
	eg: "TcMBFSGVi1c",
	ph: "1-q8C_c-nlM",
	ff: "LFoz8ZJWmPs",
	wv: "sj9J2ecsSpo",
	fa: "IWBsDaFWyTE",
	l1: "nW948Va-l10",
	bw: "ybji16u608U",
	wi: "x9D0uUKJ5KI",
	sc: "8YjFbMbfXaQ",
	et: "x_me3xsvDgk",
	he: "5VYb3B1ETlk",
	nw: "WgU7P6o-GkM",
	mm: "aWzlQ2N6qqg",
	ms: "m9EX0f6V11Y",
	lt: "Go8nTmfrQd8",
	wf: "_Z3QKkl1WyM",
	qu: "ZlNFpri-Y40",
	gg3: "u3V5KDHRQvk",
	l2: "dug56u8NN7g",
	ma: "wS_qbDztgVY",
	dw: "73_1biulkYk",
	bn: "1pHDWnXmK7Y",
	tb: "v-94Snw-H4o",
	fs: "18QQWa5MEcs",
	nd: "62bIsvRcPv0",
	dd: "Wb8Tq_HD4E8",
};

let box: HTMLDivElement | null = null;
let back: HTMLElement | null = null;
let prevInert: [HTMLElement, boolean][] = [];

function close() {
	if (!box) return;
	box.remove();
	box = null;
	document.removeEventListener("keydown", onKey, true);
	for (const [el, was] of prevInert) {
		if (el.isConnected) el.inert = was;
	}
	prevInert = [];
	if (back?.isConnected) back.focus({ preventScroll: true });
}

export function closeTrailer(): boolean {
	if (!box) return false;
	close();
	return true;
}

function onKey(e: KeyboardEvent) {
	if (e.key === "Escape") {
		e.preventDefault();
		e.stopPropagation();
		close();
	}
}

/** Open the trailer of a film in a modal; the video stops when the modal closes. */
export function openTrailer(id: string, title: string) {
	const video = TRAILERS[id];
	if (!video) return;
	close();
	back = document.activeElement as HTMLElement | null;
	prevInert = [];
	for (const id of ["root", "veil", "player"]) {
		const el = document.getElementById(id) as HTMLElement | null;
		if (el && !el.hidden) {
			prevInert.push([el, el.inert]);
			el.inert = true;
		}
	}
	box = document.createElement("div");
	box.id = "trailer";
	box.setAttribute("role", "dialog");
	box.setAttribute("aria-modal", "true");
	box.setAttribute("aria-label", `Trailer ${title}`);
	const head = document.createElement("div");
	head.className = "tr-head";
	const name = document.createElement("b");
	name.textContent = title;
	const x = document.createElement("button");
	x.type = "button";
	x.className = "tr-x";
	x.setAttribute("aria-label", "Đóng trailer");
	x.textContent = "✕";
	x.addEventListener("click", close);
	head.append(name, x);
	const frame = document.createElement("div");
	frame.className = "tr-frame";
	const iframe = document.createElement("iframe");
	iframe.src = `https://www.youtube.com/embed/${video}?autoplay=1&rel=0&hl=vi&cc_lang_pref=vi`;
	iframe.title = `Trailer ${title}`;
	iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
	iframe.allowFullscreen = true;
	frame.append(iframe);
	const panel = document.createElement("div");
	panel.className = "tr-box";
	panel.append(head, frame);
	box.append(panel);
	box.addEventListener("click", (e) => {
		if (e.target === box) close();
	});
	document.addEventListener("keydown", onKey, true);
	document.body.append(box);
	x.focus();
}
