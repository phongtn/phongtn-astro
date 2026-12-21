import data from "./data.json";

/** [id, name, real name, actor, universe, debut film, tier, bio, powers, related ids] */
export type PersonRow = [
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
];
/** [id, year, universe, watch weight, date, title, cast, what happened, what it leads to, causes] */
export type EventRow = [
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
];
/** [id, film, universe, date, title, cast, what happened, what it leads to, causes] */
export type ExtraRow = [string, string, string, string, string, string, string, string, string];
/** [image, center x, center y, width, brightness?] */
export type Crop = [string, number, number, number, number?];

export interface Db {
	story: [string, string, string, string, string][];
	people: PersonRow[];
	ev: EventRow[];
	extra: ExtraRow[];
	crop: Record<string, Crop>;
	/** [Vietnamese release title, minutes, Wikipedia URL, original title] */
	films: Record<string, [string, number, string, string]>;
	credit: Record<string, string>;
	peopleById: Record<string, PersonRow>;
}

const raw = data as unknown as Omit<Db, "peopleById">;
export const db: Db = {
	...raw,
	peopleById: Object.fromEntries(raw.people.map((p) => [p[0], p])),
};

export const imgSrc = (name: string) => `/doomsday/img/${name}.webp`;
export const filmVn = (id: string) => db.films[id]?.[0] ?? id;
export const filmEn = (id: string) => db.films[id]?.[3] ?? id;
