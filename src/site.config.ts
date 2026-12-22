import type { SiteConfig } from "@/types";

export const siteConfig: SiteConfig = {
	// Used as both a meta property (src/components/BaseHead.astro) & the generated satori png (src/pages/og-image/[...slug].[ext].ts)
	author: "Phong TN",
	// Date.prototype.toLocaleDateString() parameters, found in src/utils/date.ts.
	date: {
		locale: "en-GB",
		options: {
			day: "numeric",
			month: "short",
			year: "numeric",
		},
	},
	// Used as the default description meta property and webmanifest description
	description:
		"Personal blog of Phong TN — Solution Architecture, AI Engineering, Macroeconomics, and Ultra Running.",
	// HTML lang property, found in src/layouts/Base.astro & astro.config.ts
	lang: "en-GB",
	// Meta property, found in src/components/BaseHead.astro
	ogLocale: "en_GB",
	// Used to construct the meta title property found in src/components/BaseHead.astro, and webmanifest name found in astro.config.ts
	title: "Free as a bird",
};

// Used to generate links in both the Header & Footer.
export const menuLinks: { path: string; title: string }[] = [
	{
		path: "/",
		title: "Home",
	},
	{
		path: "/posts/",
		title: "Blog",
	},
	{
		path: "/notes/",
		title: "Notes",
	},
	{
		path: "/about/",
		title: "About",
	},
];