export interface MapInfo {
	slug: string;
	title: string;
	heading: string;
	description: string;
	/** One short line under the title. */
	note: string;
	lat: number;
	lon: number;
	/** Local date used for the sun position, YYYY-MM-DD (UTC+7). */
	date: string;
}

/** Each map also needs data.json and poster.jpg in public/notes/research/running/<slug>/. */
export const maps: MapInfo[] = [
	{
		slug: "cpjp2026-42km",
		title: "CPJP2026 42KM: bản đồ 3D tách lớp",
		heading: "CPJP2026 42KM",
		description:
			"Bản đồ 3D cung đường CPJP2026 42KM: 41 km, leo khoảng 1.205 m, điểm cao nhất 528 m. Xoay, phóng to và tách từng lớp núi, xem được trên điện thoại.",
		note: "Thời gian là ước tính, giả định xuất phát 06:30.",
		lat: 20.32,
		lon: 105.61,
		date: "2026-12-25",
	},
	{
		slug: "langbiang-100k",
		title: "Langbiang 100K: bản đồ 3D tách lớp",
		heading: "Langbiang 100K",
		description:
			"Bản đồ 3D cung 100K Langbiang, Vietnam Highlands Trail 2027: 100,9 km, leo khoảng 5.713 m, qua đỉnh Langbiang và Núi Voi. Xem được trên điện thoại.",
		note: "Xuất phát 03:00 ngày 09/01/2027. Giờ đến các mốc là ước tính.",
		lat: 11.93,
		lon: 108.41,
		date: "2027-01-09",
	},
];
