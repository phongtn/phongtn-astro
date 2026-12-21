import { type Crop, db } from "./db";

/**
 * Chân dung theo từng giai đoạn: [từ năm, khung cắt]. Mốc trước mục đầu tiên
 * dùng mục đầu tiên; không truyền năm thì dùng chân dung mặc định trong data.json.
 */
const base = (id: string): Crop => db.crop[id] as Crop;

export const PORTRAITS: Record<string, [number, Crop][]> = {
	prof: [
		[0, ["e-prof-1962", 0.5, 0.5, 1]],
		[1990, ["e-prof-2000", 0.5, 0.5, 1]],
		[2024, base("prof")],
	],
	mag: [
		[0, ["e-mag-1962", 0.5, 0.5, 1]],
		[1990, ["e-mag-2000", 0.5, 0.5, 1]],
		[2024, base("mag")],
	],
	wolv: [
		[0, ["e-wolv-1979", 0.5, 0.5, 1]],
		[2024, base("wolv")],
	],
	variant: [
		[0, ["e-loki-2012", 0.5, 0.5, 1]],
		[2024, base("variant")],
		[2025.4, ["e-variant-2025", 0.5, 0.5, 1]],
	],
	steve: [
		[0, ["e-steve-1943", 0.5, 0.5, 1]],
		[2011, ["e-steve-2012", 0.5, 0.5, 1]],
		[2016.5, ["e-steve-2018", 0.5, 0.5, 1]],
		[2023, base("steve")],
	],
	tony: [
		[0, ["e-tony-2008", 0.5, 0.5, 1]],
		[2012, ["e-tony-2012", 0.5, 0.5, 1]],
		[2016, ["e-tony-2018", 0.5, 0.5, 1]],
	],
	thor: [
		[0, ["e-thor-2011", 0.5, 0.5, 1]],
		[2017, ["e-thor-2017", 0.5, 0.5, 1]],
		[2023, ["e-thor-2023", 0.5, 0.5, 1]],
	],
	loki: [
		[0, ["e-loki-2011", 0.5, 0.5, 1]],
		[2012, ["e-loki-2012", 0.5, 0.5, 1]],
		[2017, ["e-loki-2017", 0.5, 0.5, 1]],
	],
	bruce: [
		[0, ["e-bruce-2012", 0.5, 0.5, 1]],
		[2023, ["e-bruce-2023", 0.5, 0.5, 1]],
	],
	wanda: [
		[0, ["e-wanda-2015", 0.5, 0.5, 1]],
		[2023.9, ["e-wanda-2023", 0.5, 0.5, 1]],
	],
	sam: [
		[0, ["e-sam-2014", 0.5, 0.5, 1]],
		[2024, ["e-sam-2024", 0.5, 0.5, 1]],
	],
	bucky: [
		[0, ["e-bucky-1943", 0.5, 0.5, 1]],
		[1945, ["e-bucky-2014", 0.5, 0.5, 1]],
		[2027, ["e-bucky-2027", 0.5, 0.5, 1]],
	],
	strange: [
		[0, ["e-strange-2016", 0.5, 0.5, 1]],
		[2024.9, ["e-strange-2025", 0.5, 0.5, 1]],
	],
	peter: [
		[0, ["e-peter-2016", 0.5, 0.5, 1]],
		[2027, ["e-peter-2027", 0.5, 0.5, 1]],
	],
	raven: [[0, ["e-raven-1962", 0.5, 0.5, 1]]],
};

export function eraCrop(id: string, when?: number): Crop | undefined {
	const list = PORTRAITS[id];
	const first = list?.[0];
	if (!list || !first || when === undefined || Number.isNaN(when)) return db.crop[id];
	let pick = first[1];
	for (const [from, crop] of list) if (when >= from) pick = crop;
	return pick;
}
