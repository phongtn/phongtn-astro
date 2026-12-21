// Data for the cinematic "Start" timeline: universes as lanes, characters as
// lifelines (birth → death), events as markers, and cause → effect links.
// Years are in-universe (as the films and the MCU wiki date them). Each world
// keeps its own calendar, so the shared axis is an illustration, not a claim
// that events in different lanes happened at the same moment.

export type LaneId = "T" | "A" | "V" | "X" | "F";

export interface Lane {
	id: LaneId;
	name: string;
	sub: string;
	color: string;
}

export const LANES: Lane[] = [
	{ id: "T", name: "TVA · Loki", sub: "Ngoài dòng thời gian", color: "#8df3bc" },
	{ id: "A", name: "Earth-616", sub: "Avengers · MCU", color: "#58acff" },
	{ id: "V", name: "Các thực tại khác", sub: "Earth-838 · thế giới Nhện", color: "#c195ff" },
	{ id: "X", name: "Earth-10005", sub: "X-Men · Fox", color: "#ffb655" },
	{ id: "F", name: "Earth-828", sub: "Fantastic Four", color: "#4de8f7" },
];

/** A point in time: an in-universe year, or an event id (its time is used). */
export type When = number | string;

export interface Life {
	id: string; // person id in data.json (portrait + profile)
	lane: LaneId;
	label: string;
	/** Birth year. When unknown, `first` is the first time the films show them. */
	born?: number;
	first?: When;
	approx?: boolean;
	/**
	 * Death, or a permanent exit from the lane (`exit`). `how` is the longer
	 * cause shown on hover; `ev` names the moment (and so the film) it happens
	 * in when `at` is a year.
	 */
	died?: { at: When; text: string; how?: string; ev?: string; z?: number; unsure?: boolean };
	exit?: { at: When; text: string; how?: string; ev?: string };
	/** Returns later (e.g. Steve in the Doomsday footage). */
	back?: { at: When; text: string; z: number };
	/** Periods drawn dashed (frozen, missing…). */
	gaps?: [number, number, string][];
	/** A death in a timeline that was later erased. */
	erased?: { at: number; text: string; how?: string; ev?: string };
	/** Line ends when its world is destroyed (spoiler level 2). */
	world?: boolean;
	/** Survives into Battleworld (spoiler level 2). */
	battleworld?: boolean;
}

export const LIVES: Life[] = [
	{
		id: "variant",
		lane: "T",
		label: "Loki (biến thể 2012)",
		first: "escape",
		died: {
			at: "truth",
			text: "Bị Doom giết để lấy Trái tim Thế giới",
			how: "Doom giết Loki để chiếm Trái tim Thế giới (World Heart) của cây thời gian. Không còn người giữ cây, các nhánh bắt đầu sụp đổ và các Trái Đất lao vào nhau.",
			z: 2,
		},
	},

	{
		id: "thor",
		lane: "A",
		label: "Thor",
		born: 965,
		died: {
			at: "end",
			text: "Bị Doom giết ở Latveria",
			how: "Ở Latveria, Thor chần chừ khi thấy gương mặt giống Tony Stark sau mặt nạ của Doom và bị Doom giết.",
			z: 2,
		},
	},
	{
		id: "loki",
		lane: "A",
		label: "Loki",
		born: 965,
		died: {
			at: 2018.3,
			text: "Bị Thanos giết trước Cú búng tay",
			how: "Trên tàu tị nạn của Asgard, Loki giả vờ quy phục để đâm Thanos nhưng bị bóp cổ đến chết. Vì chết trước cú búng tay, anh không được hồi sinh khi cú búng tay được đảo ngược.",
			ev: "iw",
		},
	},
	{
		id: "steve",
		lane: "A",
		label: "Steve Rogers",
		born: 1918.5,
		gaps: [[1945.3, 2011.2, "Đóng băng 66 năm"]],
		exit: {
			at: 2023.85,
			text: "Ở lại quá khứ cùng Peggy",
			how: "Sau khi trả các viên đá về đúng thời điểm, Steve không quay lại năm 2023 mà ở lại quá khứ sống bên Peggy. Anh trở về khi đã già và trao khiên cho Sam.",
			ev: "shield",
		},
		back: { at: "preview", text: "Trở lại cùng Peggy", z: 1 },
		battleworld: true,
	},
	{
		id: "peggy",
		lane: "A",
		label: "Peggy Carter",
		born: 1921.3,
		died: {
			at: 2016.3,
			text: "Qua đời vì tuổi già (Peggy của Earth-616)",
			how: "Peggy của Earth-616 qua đời vì tuổi già ở London. Steve dự tang lễ của bà giữa lúc Avengers chia rẽ vì Hiệp định Sokovia.",
			ev: "cw",
		},
		back: { at: "preview", text: "Peggy ở nhánh của Steve", z: 1 },
		battleworld: true,
	},
	{ id: "bucky", lane: "A", label: "Bucky Barnes", born: 1917.2, battleworld: true },
	{
		id: "tony",
		lane: "A",
		label: "Tony Stark",
		born: 1970.4,
		died: {
			at: 2023.45,
			text: "Hy sinh sau cú búng tay đánh bại Thanos",
			how: "Tony đeo Găng Vô Cực tự chế và búng tay xóa sổ Thanos cùng đội quân của hắn. Sức mạnh của sáu viên đá khiến anh không qua khỏi.",
			ev: "eg",
		},
	},
	{ id: "bruce", lane: "A", label: "Bruce Banner", born: 1969.95, battleworld: true },
	{
		id: "nat",
		lane: "A",
		label: "Natasha Romanoff",
		born: 1984.9,
		died: {
			at: 2023.45,
			text: "Hy sinh trên Vormir để lấy Viên đá Linh hồn",
			how: "Trên hành tinh Vormir, Natasha buông tay rơi xuống vực để Clint lấy được Viên đá Linh hồn. Viên đá đòi một mạng người thân yêu để đổi lấy nó.",
			ev: "eg",
		},
	},
	{ id: "clint", lane: "A", label: "Clint Barton", born: 1971.0 },
	{ id: "carol", lane: "A", label: "Carol Danvers", first: 1989, approx: true },
	{
		id: "wanda",
		lane: "A",
		label: "Wanda Maximoff",
		born: 1989.1,
		died: {
			at: "mm",
			text: "Sập núi Wundagore khi phá Darkhold",
			how: "Wanda phá hủy mọi bản sao cuốn Darkhold và bị ngọn núi Wundagore đổ sập lên người. Phim không cho thấy thi thể, nên chưa chắc cô đã chết.",
			unsure: true,
		},
	},
	{
		id: "vision",
		lane: "A",
		label: "Vision",
		born: 2015.3,
		died: {
			at: 2018.3,
			text: "Thanos giật Viên đá Tâm trí",
			how: "Ở Wakanda, Wanda phá Viên đá Tâm trí cùng Vision, nhưng Thanos dùng Viên đá Thời gian đảo ngược khoảnh khắc ấy rồi giật viên đá khỏi trán Vision.",
			ev: "iw",
		},
	},
	{ id: "sam", lane: "A", label: "Sam Wilson", born: 1978.7, battleworld: true },
	{ id: "yelena", lane: "A", label: "Yelena Belova", first: 1995, approx: true, battleworld: true },
	{ id: "strange", lane: "A", label: "Stephen Strange", first: 2016.8 },
	{ id: "peter", lane: "A", label: "Peter Parker", born: 2001.6 },
	{
		id: "scott",
		lane: "A",
		label: "Scott Lang",
		first: 2015.2,
		gaps: [[2018.4, 2023.3, "Kẹt trong Cõi Lượng tử"]],
		died: {
			at: "fall",
			text: "Hy sinh để phá pháo plasma",
			how: "Scott thu nhỏ chui vào khẩu pháo plasma của Earth-828 để phá nó từ bên trong và không trở ra.",
			z: 2,
		},
	},
	{
		id: "thanos",
		lane: "A",
		label: "Thanos",
		first: 2012.35,
		died: {
			at: 2018.6,
			text: "Bị Thor chém đầu (bản 2014 tan biến năm 2023)",
			how: "Sau cú búng tay, Thanos sống ẩn dật và tự phá hủy các viên đá. Thor chém đầu hắn ở mở đầu Hồi Kết. Thanos của năm 2014 sau đó theo Avengers tới năm 2023 và tan biến vì cú búng tay của Tony.",
			ev: "eg",
		},
	},

	{
		id: "p2",
		lane: "V",
		label: "Peter của Tobey Maguire",
		first: 2002,
		died: {
			at: "opening",
			text: "Chết khi thế giới của anh va vào Earth-10005",
			how: "Khi thế giới của Peter sắp va vào Earth-10005, X-Men cử Wolverine và Deadpool gài bom phản vật chất để hủy thế giới kia. Peter gỡ được bom, nhưng Magneto gài lại. Thế giới của Peter bị phá hủy, Peter chết theo.",
			z: 2,
		},
	},
	{ id: "p3", lane: "V", label: "Peter của Andrew Garfield", first: 2012 },

	{
		id: "wolv",
		lane: "X",
		label: "Logan",
		born: 1832,
		died: {
			at: 2029,
			text: "Hy sinh để cứu Laura · Earth-10005 bắt đầu suy tàn",
			how: "X-24, bản sao của chính Logan, đâm anh trọng thương khi anh bảo vệ Laura và nhóm trẻ dị nhân. Logan là điểm tựa của thế giới mình, nên Earth-10005 bắt đầu lụi tàn sau cái chết của anh.",
			ev: "lg",
		},
	},
	{
		id: "prof",
		lane: "X",
		label: "Charles Xavier",
		born: 1932,
		approx: true,
		died: {
			at: "sentry",
			text: "Bị phù thủy của Doom giết",
			how: "Charles vào tâm trí Bob để kìm Void, giúp Sentry đẩy Earth-828 ra xa. Người tự xưng là mẹ Bob hóa ra là Haazareth Heliodor, phù thủy của Doom, và giết Charles. Trong phim Logan (năm 2029 của Earth-10005), một Charles già cũng chết dưới tay X-24; Doomsday chưa giải thích mâu thuẫn này.",
			z: 2,
		},
	},
	{ id: "mag", lane: "X", label: "Erik Lehnsherr", born: 1930, approx: true, battleworld: true },
	{
		id: "raven",
		lane: "X",
		label: "Mystique",
		born: 1932,
		approx: true,
		died: {
			at: 1992,
			text: "Chết do năng lực mất kiểm soát của Jean",
			how: "Năng lực của Jean bùng phát mất kiểm soát, hất Raven vào thanh gỗ gãy.",
			ev: "ph",
		},
	},
	{
		id: "jean",
		lane: "X",
		label: "Jean Grey",
		born: 1967,
		approx: true,
		erased: {
			at: 2006,
			text: "Dòng cũ: Logan buộc phải giết Jean",
			how: "Ở dòng lịch sử cũ, Jean bị Phượng Hoàng chi phối và Logan buộc phải giết cô. Chuyến về năm 1973 đã xóa dòng lịch sử này, nên Jean vẫn sống ở dòng mới.",
			ev: "x3",
		},
		world: true,
	},
	{
		id: "beast",
		lane: "X",
		label: "Hank McCoy",
		first: 1962,
		died: {
			at: "fall",
			text: "Bị Doom giết",
			how: "Thiệt mạng khi Doom chĩa khẩu pháo của Earth-10005 xuống chính hành tinh ấy và hủy diệt nó.",
			z: 2,
		},
	},
	{
		id: "cyclops",
		lane: "X",
		label: "Scott Summers",
		first: 1983,
		died: {
			at: "fall",
			text: "Mất cùng Earth-10005",
			how: "Cyclops không nằm trong nhóm kịp thoát khi Doom chĩa khẩu pháo của Earth-10005 xuống chính hành tinh ấy. Phim không cho thấy rõ cái chết của anh.",
			z: 2,
			unsure: true,
		},
	},
	{
		id: "night",
		lane: "X",
		label: "Nightcrawler",
		first: 1983,
		died: {
			at: "fall",
			text: "Tử thương",
			how: "Thiệt mạng khi Doom chĩa khẩu pháo của Earth-10005 xuống chính hành tinh ấy và hủy diệt nó.",
			z: 2,
		},
	},
	{ id: "dead", lane: "X", label: "Wade Wilson", first: 2016, battleworld: true },
	{ id: "laura", lane: "X", label: "Laura (X-23)", born: 2018, approx: true, world: true },

	{ id: "reed", lane: "F", label: "Reed Richards", first: 1960, approx: true, battleworld: true },
	{ id: "sue", lane: "F", label: "Sue Storm", first: 1960, approx: true, battleworld: true },
	{ id: "johnny", lane: "F", label: "Johnny Storm", first: 1960, approx: true, battleworld: true },
	{ id: "ben", lane: "F", label: "Ben Grimm", first: 1960, approx: true, battleworld: true },
	{
		id: "franklin",
		lane: "F",
		label: "Franklin Richards",
		born: 1964,
		approx: true,
		battleworld: true,
	},
	{ id: "doom", lane: "F", label: "Victor von Doom", first: "visitor", battleworld: true },
];

export interface Moment {
	id: string;
	/** Event id in data.json whose text and cast are reused; `film` overrides the poster. */
	ref?: string;
	lane: LaneId | "D";
	/** In-universe year, or a position (axis unit) in the convergence zone via `u`. */
	t?: number;
	u?: number;
	key?: boolean;
	film?: string;
	title?: string;
	date?: string;
	text?: string;
	effect?: string;
	tag?: string;
	z?: number;
	/** Space-separated people ids, for moments without a data.json event. */
	cast?: string;
}

export const MOMENTS: Moment[] = [
	{
		id: "asgard",
		lane: "A",
		t: 965,
		film: "th",
		title: "Hoàng tử của Asgard",
		date: "≈ năm 965",
		text: "Thor ra đời ở Asgard. Odin mang đứa con của vua Người khổng lồ băng về nuôi và đặt tên là Loki.",
		effect: "Hai người anh em sống hơn một nghìn năm trước khi Trái Đất biết tới họ.",
	},
	{
		id: "howlett",
		lane: "X",
		t: 1845,
		film: "xo",
		title: "Cậu bé James Howlett",
		date: "1845",
		text: "Năng lực đột biến của James bộc phát khi cha cậu bị giết. Cậu bỏ trốn cùng người anh Victor.",
		effect: "Khả năng tự chữa lành giúp Logan sống qua nhiều cuộc chiến của thế kỷ 19 và 20.",
	},
	{
		id: "ca",
		ref: "ca",
		lane: "A",
		t: 1943.5,
		key: true,
		title: "Siêu chiến binh đầu tiên",
		date: "1943",
		text: "Steve Rogers nhận huyết thanh siêu chiến binh. Red Skull của HYDRA chiếm được Tesseract, khối lập phương chứa Viên đá Không gian.",
		effect:
			"Tesseract rơi xuống đáy biển và được Howard Stark vớt lên. Khối đá này còn xuất hiện ở nhiều bước ngoặt sau đó, từ Trận chiến New York tới cuộc bỏ trốn của Loki năm 2012.",
	},
	{
		id: "ice",
		lane: "A",
		t: 1945.3,
		film: "ca",
		title: "Lời hẹn khiêu vũ",
		date: "1945",
		text: "Để cứu thành phố, Steve lao chiếc máy bay xuống băng Bắc Cực ngay trước buổi hẹn khiêu vũ với Peggy.",
		effect:
			"Steve bỏ lỡ cả cuộc đời bên Peggy. Mong ước ấy sẽ quyết định lựa chọn của anh năm 2023.",
	},
	{ id: "xf", ref: "xf", lane: "X", t: 1962.8 },
	{
		id: "flight",
		lane: "F",
		t: 1960,
		film: "fs",
		title: "Chuyến bay vũ trụ",
		date: "≈ 1960 · Earth-828",
		text: "Bốn phi hành gia của Earth-828 bay qua một cơn bão vũ trụ và trở về với năng lực đặc biệt.",
		effect: "Họ trở thành Fantastic Four, gia đình siêu anh hùng nổi tiếng nhất thế giới của mình.",
	},
	{
		id: "fs",
		ref: "fs",
		lane: "F",
		t: 1964,
		key: true,
		text: "Franklin chào đời. Galactus đòi đổi sự sống của Trái Đất lấy cậu bé. Cả gia đình từ chối và hợp lực đẩy Galactus đi.",
	},
	{
		id: "visitor",
		ref: "visitor",
		lane: "F",
		t: 1968,
		key: true,
		title: "Doctor Doom xuất hiện",
		text: "Lần đầu Doom có mặt trong MCU: cảnh giữa danh đề của Bước Đi Đầu Tiên (2025). Bốn năm sau khi Franklin chào đời, Sue thấy một người áo choàng xanh ngồi bên con mình, tay cầm chiếc mặt nạ kim loại. Đó là Victor von Doom của Earth-828, thiên tài khoa học ngang Reed.",
		effect:
			"Phim chưa cho biết ông muốn gì ở Franklin. Doom sẽ là phản diện chính của Avengers: Ngày Tận Thế.",
	},
	{ id: "df", ref: "df", lane: "X", t: 1973.3, key: true },
	{ id: "xo", ref: "xo", lane: "X", t: 1979 },
	{ id: "xa", ref: "xa", lane: "X", t: 1983 },
	{ id: "ph", ref: "ph", lane: "X", t: 1992 },
	{ id: "cm", ref: "cm", lane: "A", t: 1995.4 },
	{ id: "x1", ref: "x1", lane: "X", t: 2000, tag: "Dòng thời gian cũ" },
	{ id: "sm", ref: "sm", lane: "V", t: 2002 },
	{ id: "x3", ref: "x3", lane: "X", t: 2006, tag: "Dòng thời gian cũ" },
	{ id: "im", ref: "im", lane: "A", t: 2008.3 },
	{ id: "th", ref: "th", lane: "A", t: 2010.5 },
	{
		id: "thaw",
		lane: "A",
		t: 2011.2,
		film: "ca",
		title: "Người lính tỉnh giấc",
		date: "2011",
		text: "S.H.I.E.L.D. tìm thấy Steve trong băng. Anh tỉnh dậy ở New York, gần 70 năm sau buổi hẹn với Peggy.",
		effect: "Nick Fury mời Steve gia nhập nhóm Avengers.",
	},
	{ id: "av", ref: "av", lane: "A", t: 2012.35, key: true },
	{ id: "ws", ref: "ws", lane: "A", t: 2014.3 },
	{ id: "au", ref: "au", lane: "A", t: 2015.3, key: true },
	{ id: "dp", ref: "dp", lane: "X", t: 2016 },
	{ id: "cw", ref: "cw", lane: "A", t: 2016.4, key: true },
	{ id: "ds", ref: "ds", lane: "A", t: 2016.8 },
	{ id: "iw", ref: "iw", lane: "A", t: 2018.3, key: true },
	{ id: "eg", ref: "eg", lane: "A", t: 2023.45, key: true },
	{
		id: "escape",
		ref: "escape",
		lane: "T",
		t: 2023.6,
		key: true,
		date: "2012 · trong chuyến du hành từ 2023",
	},
	{ id: "shield", ref: "shield", lane: "A", t: 2023.85, key: true },
	{
		id: "wv",
		ref: "wv",
		lane: "A",
		t: 2023.98,
		key: true,
		text: "Ba tuần sau Hồi Kết, Wanda không chấp nhận cái chết của Vision. Cô vô thức bao thị trấn Westview trong một thực tại tự tạo, nơi Vision sống lại và hai con trai Billy, Tommy ra đời.",
		effect:
			"Khi giải phóng thị trấn, Wanda mất cả Vision lẫn hai con. Cô tìm đến Darkhold, mở đường cho cuộc săn America Chavez trong Đa Vũ Trụ Hỗn Loạn. Monica Rambeau có năng lực sau khi đi qua lớp vỏ thực tại.",
	},
	{ id: "l1", ref: "l1", lane: "T", t: 2024.15, key: true },
	{ id: "fa", ref: "fa", lane: "A", t: 2024.3 },
	{ id: "dw", ref: "dw", lane: "X", t: 2024.5, key: true },
	{ id: "nw", ref: "nw", lane: "V", t: 2024.7, key: true },
	{ id: "mm", ref: "mm", lane: "V", t: 2024.95, key: true },
	{ id: "portal", ref: "portal", lane: "V", t: 2025.15 },
	{ id: "l2", ref: "l2", lane: "T", t: 2025.4, key: true },
	{ id: "ma", ref: "ma", lane: "V", t: 2026 },
	{ id: "bn", ref: "bn", lane: "A", t: 2027 },
	{ id: "tb", ref: "tb", lane: "A", t: 2027.3, key: true },
	{ id: "nd", ref: "nd", lane: "A", t: 2028.8 },
	{ id: "ship", ref: "ship", lane: "A", t: 2028.5, key: true },
	{ id: "lg", ref: "lg", lane: "X", t: 2029, key: true, date: "2029 · tương lai của Earth-10005" },
	{ id: "dd", ref: "dd", lane: "D", u: 90, key: true, date: "Điểm hội tụ · ra rạp 18/12/2026" },
	{
		id: "opening",
		lane: "D",
		u: 91,
		key: true,
		z: 2,
		film: "dd",
		title: "Thế giới của Peter Parker bị hủy diệt",
		cast: "p2 wolv2 dead cyclops mag",
		date: "Mở đầu phim",
		text: "Earth-10005 sắp va vào thế giới của Peter Parker do Tobey Maguire đóng. Đàm phán thất bại, Cyclops cử Wolverine và Deadpool gài bom phản vật chất. Peter gỡ được bom, nhưng Magneto gài lại.",
		effect:
			"Thế giới của Peter bị phá hủy và Peter chết. Earth-10005 sống sót, nhưng Wolverine và Deadpool tưởng như đã hy sinh cùng quả bom.",
	},
	{ id: "preview", ref: "preview", lane: "D", u: 92, key: true },
	{ id: "three", ref: "three", lane: "D", u: 93.8, key: true },
	{ id: "truth", ref: "truth", lane: "D", u: 95.4, key: true },
	{
		id: "doompower",
		lane: "D",
		u: 96.2,
		key: true,
		z: 2,
		film: "dd",
		title: "Sức mạnh của Doom đến từ đâu",
		cast: "doom variant reed steve",
		date: "Hồi II · tiết lộ",
		text: "Doom có ba nguồn sức mạnh: trí tuệ và bộ giáp của chính ông; pháo plasma ông cùng Reed chế tạo, mỗi người giữ một chìa khóa; và Trái tim Thế giới (World Heart) của cây thời gian, lấy được sau khi giết Loki.",
		effect:
			"Không còn Loki giữ cây thời gian, các nhánh sụp đổ và các Trái Đất lao vào nhau. Pháo plasma dùng để hủy Earth-10005; Trái tim Thế giới cùng vật hiến tế James giúp Doom hợp nhất hai Trái Đất còn lại thành Battleworld.",
	},
	{ id: "fall", ref: "fall", lane: "D", u: 97, key: true },
	{
		id: "sentry",
		lane: "D",
		u: 98,
		key: true,
		z: 2,
		film: "dd",
		title: "Sentry gục ngã",
		cast: "bob prof yelena gambit mag shang",
		date: "Hồi III",
		text: "Những người sống sót đẩy Earth-828 ra xa để làm chậm vụ va chạm. Magneto dồn tầng điện ly vào Thập Luân của Shang-Chi. Charles vào tâm trí Bob để kìm Void, giúp Sentry đẩy hành tinh lên.",
		effect:
			"Haazareth Heliodor, phù thủy của Doom giả làm mẹ Bob, giết Charles và làm Yelena bị thương trước khi bị Yelena hạ. Void thức tỉnh, Sentry tan biến, Earth-828 tiếp tục lao xuống.",
	},
	{ id: "end", ref: "end", lane: "D", u: 98.8, key: true },
];

/**
 * Moments when a character changes timeline, a new branch splits off, or
 * worlds merge. Drawn as gold markers on the lifelines (`who`), or across the
 * whole stage when `who` is "all".
 */
export interface Shift {
	who: string[] | "all";
	at: When;
	kind: "switch" | "split" | "merge";
	label: string;
	text: string;
	/** Moment id: gates the marker by spoiler level and opens on click. */
	ev: string;
}

export const SHIFTS: Shift[] = [
	{
		who: ["wolv"],
		at: "df",
		kind: "switch",
		label: "Về năm 1973",
		text: "Ý thức của Logan được gửi về năm 1973 để ngăn Raven giết Trask. Khi anh tỉnh lại, lịch sử dị nhân đã được viết lại và dòng thời gian cũ bị xóa.",
		ev: "df",
	},
	{
		who: ["variant"],
		at: "escape",
		kind: "split",
		label: "Tách nhánh 2012",
		text: "Loki năm 2012 cướp Tesseract và trốn thoát, tạo ra một nhánh thời gian mới. Từ đây, Loki này sống một cuộc đời khác hẳn Loki gốc.",
		ev: "escape",
	},
	{
		who: ["steve"],
		at: 2023.85,
		kind: "switch",
		label: "Sang nhánh của Peggy",
		text: "Steve ở lại quá khứ và sống bên Peggy, tạo ra một nhánh đời riêng. Anh trở về dòng chính khi đã già.",
		ev: "shield",
	},
	{
		who: ["dead"],
		at: "dw",
		kind: "switch",
		label: "Tới TVA",
		text: "Wade tới TVA rồi tìm một Logan ở thế giới khác đưa về, để cứu Earth-10005 khỏi bị xóa sổ.",
		ev: "dw",
	},
	{
		who: ["p2", "p3"],
		at: "nw",
		kind: "switch",
		label: "Sang Earth-616",
		text: "Phép thuật của Strange kéo hai Peter từ thế giới của họ sang Earth-616. Họ trở về khi Peter của MCU đóng vết nứt.",
		ev: "nw",
	},
	{
		who: ["variant"],
		at: "l2",
		kind: "merge",
		label: "Giữ các nhánh",
		text: "Loki ngồi lên ngai vàng Thời gian và dùng phép giữ mọi nhánh lại thành một cây thời gian, để chúng không sụp đổ.",
		ev: "l2",
	},
	{
		who: "all",
		at: "dd",
		kind: "merge",
		label: "Ba Trái Đất hội tụ",
		text: "Earth-616, Earth-828 và Earth-10005 tiến sát nhau. Mọi dòng đời được kéo về một điểm.",
		ev: "dd",
	},
	{
		who: ["steve", "peggy"],
		at: "preview",
		kind: "switch",
		label: "Trở lại",
		text: "Loki tìm tới Steve và Peggy ở nhánh đời riêng của họ và kéo họ trở lại câu chuyện chính.",
		ev: "preview",
	},
	{
		who: "all",
		at: "end",
		kind: "merge",
		label: "Battleworld",
		text: "Earth-616 và Earth-828 hợp nhất thành Battleworld do Doom cai trị.",
		ev: "end",
	},
];

/** Cause → effect. Drawn once both ends are on screen. */
export const LINKS: [string, string][] = [
	["ca", "cm"],
	["ca", "av"],
	["cm", "av"],
	["ice", "thaw"],
	["thaw", "av"],
	["av", "au"],
	["au", "cw"],
	["cw", "iw"],
	["iw", "eg"],
	["eg", "escape"],
	["escape", "l1"],
	["l1", "l2"],
	["l1", "mm"],
	["eg", "shield"],
	["shield", "fa"],
	["fa", "bn"],
	["bn", "tb"],
	["tb", "ship"],
	["wv", "mm"],
	["wv", "ma"],
	["visitor", "doompower"],
	["doompower", "fall"],
	["nw", "mm"],
	["mm", "portal"],
	["xf", "df"],
	["df", "xa"],
	["xa", "ph"],
	["lg", "dw"],
	["flight", "fs"],
	["fs", "visitor"],
	["visitor", "ship"],
	["ship", "dd"],
	["l2", "dd"],
	["mm", "dd"],
	["dw", "dd"],
	["dd", "preview"],
	["preview", "three"],
	["l2", "truth"],
	["shield", "truth"],
	["three", "truth"],
	["truth", "fall"],
	["fall", "sentry"],
	["sentry", "end"],
	["dd", "opening"],
];

/** Axis: in-universe year → unit (0‥100). Units past 88 are the convergence zone. */
const STOPS: [number, number][] = [
	[960, 0],
	[1830, 2.6],
	[1915, 6.5],
	[1950, 18],
	[1990, 27.5],
	[2008, 37],
	[2022, 60],
	[2029.5, 87.5],
];
export const ZONE = 88;
export const END = 100;

export function unitOf(year: number): number {
	const first = STOPS[0] as [number, number];
	if (year <= first[0]) return first[1];
	for (let i = 1; i < STOPS.length; i++) {
		const [y1, u1] = STOPS[i] as [number, number];
		const [y0, u0] = STOPS[i - 1] as [number, number];
		if (year <= y1) return u0 + ((year - y0) / (y1 - y0)) * (u1 - u0);
	}
	return (STOPS[STOPS.length - 1] as [number, number])[1];
}

export function yearOf(unit: number): number {
	for (let i = 1; i < STOPS.length; i++) {
		const [y1, u1] = STOPS[i] as [number, number];
		const [y0, u0] = STOPS[i - 1] as [number, number];
		if (unit <= u1) return y0 + ((unit - u0) / (u1 - u0)) * (y1 - y0);
	}
	return 2029.5;
}

export const ERAS: [number, string][] = [
	[0, "Asgard cổ đại"],
	[unitOf(1830), "Thế kỷ 19"],
	[unitOf(1915), "Thế chiến"],
	[unitOf(1950), "Thời Chiến tranh Lạnh"],
	[unitOf(1990), "Trước kỷ nguyên anh hùng"],
	[unitOf(2008), "Kỷ nguyên Avengers"],
	[unitOf(2018.3), "Sau Cú búng tay"],
	[unitOf(2023.4), "Đa vũ trụ mở ra"],
	[ZONE, "Ngày Tận Thế"],
];
