/**
 * Merchant-facing storefront appearance (docs/specs/templates-and-skins.md).
 *
 * Layout and look-and-feel belong to the template, not the skin. Values land
 * on `<html>` as `data-*` attributes so every DashCommerce skin (built-in or
 * uploaded) can style the combinations without hiding merchant content.
 *
 * Persistence: Content → Appearance (`appearance` / slug `main`), the same
 * singleton pattern as `site_text`. Env vars supply defaults before first
 * seed. Query overrides apply only when preview is allowed (signed-in admin,
 * DashCommerce `allowSkinPreview`, or `APPEARANCE_PREVIEW=1`).
 */

import { getEmDashEntry } from "emdash";

export const HEADER_LAYOUTS = [
	"classic",
	"centered",
	"overlay",
	"search-first",
	"stacked",
	"minimal",
] as const;
export const DECORATIVE_TEXT = ["off", "mild", "wild"] as const;
export const RADIUS_SCALES = ["sharp", "soft", "pill"] as const;
export const DENSITY_SCALES = ["compact", "balanced", "airy"] as const;
export const FONT_PAIRINGS = ["skin", "editorial", "modern", "mono"] as const;
export const CARD_RATIOS = ["portrait", "square", "landscape"] as const;
export const ANNOUNCEMENT_STYLES = ["off", "minimal", "accent"] as const;
export const FOOTER_LAYOUTS = ["columns", "minimal", "editorial"] as const;

export type HeaderLayout = (typeof HEADER_LAYOUTS)[number];
export type DecorativeText = (typeof DECORATIVE_TEXT)[number];
export type RadiusScale = (typeof RADIUS_SCALES)[number];
export type DensityScale = (typeof DENSITY_SCALES)[number];
export type FontPairing = (typeof FONT_PAIRINGS)[number];
export type CardRatio = (typeof CARD_RATIOS)[number];
export type AnnouncementStyle = (typeof ANNOUNCEMENT_STYLES)[number];
export type FooterLayout = (typeof FOOTER_LAYOUTS)[number];

export interface Appearance {
	headerLayout: HeaderLayout;
	decorativeText: DecorativeText;
	radius: RadiusScale;
	density: DensityScale;
	fontPairing: FontPairing;
	cardRatio: CardRatio;
	announcementStyle: AnnouncementStyle;
	footerLayout: FooterLayout;
	/** True when this request applied query overrides. */
	preview: boolean;
}

export const DEFAULT_APPEARANCE: Appearance = {
	headerLayout: "classic",
	decorativeText: "mild",
	radius: "soft",
	density: "balanced",
	fontPairing: "skin",
	cardRatio: "landscape",
	announcementStyle: "minimal",
	footerLayout: "columns",
	preview: false,
};

/** Query keys merchants (and the README) use to preview a setting. */
export const APPEARANCE_PREVIEW_PARAMS = [
	"header",
	"decorative",
	"radius",
	"density",
	"fonts",
	"cards",
	"announcement",
	"footer",
] as const;

/** Extra aliases accepted on the query string (not documented). */
const PREVIEW_ALIASES: Record<(typeof APPEARANCE_PREVIEW_PARAMS)[number], string[]> = {
	header: ["headerLayout", "header_layout"],
	decorative: ["decorativeText", "decorative_text"],
	radius: ["radiusScale", "radius_scale"],
	density: ["densityScale", "density_scale"],
	fonts: ["fontPairing", "font_pairing", "pairing"],
	cards: ["cardRatio", "card_ratio", "ratio"],
	announcement: ["announcementStyle", "announcement_style"],
	footer: ["footerLayout", "footer_layout"],
};

const ALL_PREVIEW_KEYS: string[] = [
	...APPEARANCE_PREVIEW_PARAMS,
	...Object.values(PREVIEW_ALIASES).flat(),
];

const ADMIN_ROLE = 50;

export interface AppearanceRequest {
	url: URL;
	locals?: { user?: { role?: unknown } | null } | Record<string, unknown>;
}

function asString(raw: unknown): string {
	return typeof raw === "string" ? raw.trim() : String(raw ?? "").trim();
}

function pick<T extends string>(raw: unknown, allowed: readonly T[], fallback: T): T {
	const value = asString(raw);
	return (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function optionalPick<T extends string>(raw: unknown, allowed: readonly T[]): T | undefined {
	if (raw === undefined || raw === null) return undefined;
	const value = asString(raw);
	if (!value) return undefined;
	return (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

export function parseHeaderLayout(raw: unknown): HeaderLayout {
	return pick(raw, HEADER_LAYOUTS, DEFAULT_APPEARANCE.headerLayout);
}
export function parseDecorativeText(raw: unknown): DecorativeText {
	return pick(raw, DECORATIVE_TEXT, DEFAULT_APPEARANCE.decorativeText);
}
export function parseRadius(raw: unknown): RadiusScale {
	return pick(raw, RADIUS_SCALES, DEFAULT_APPEARANCE.radius);
}
export function parseDensity(raw: unknown): DensityScale {
	return pick(raw, DENSITY_SCALES, DEFAULT_APPEARANCE.density);
}
export function parseFontPairing(raw: unknown): FontPairing {
	return pick(raw, FONT_PAIRINGS, DEFAULT_APPEARANCE.fontPairing);
}
export function parseCardRatio(raw: unknown): CardRatio {
	return pick(raw, CARD_RATIOS, DEFAULT_APPEARANCE.cardRatio);
}
export function parseAnnouncementStyle(raw: unknown): AnnouncementStyle {
	return pick(raw, ANNOUNCEMENT_STYLES, DEFAULT_APPEARANCE.announcementStyle);
}
export function parseFooterLayout(raw: unknown): FooterLayout {
	return pick(raw, FOOTER_LAYOUTS, DEFAULT_APPEARANCE.footerLayout);
}

function envValue(name: string): string | undefined {
	const value =
		typeof process !== "undefined" ? process.env?.[name] : undefined;
	if (typeof value !== "string") return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

function envFlag(name: string): boolean {
	const value = envValue(name)?.toLowerCase();
	return value === "1" || value === "true" || value === "yes";
}

export function appearanceFromEnv(
	env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): Partial<Appearance> {
	const read = (key: string) => {
		const value = env[key];
		return typeof value === "string" && value.trim() ? value.trim() : undefined;
	};
	const next: Partial<Appearance> = {};
	const header = optionalPick(read("APPEARANCE_HEADER_LAYOUT"), HEADER_LAYOUTS);
	if (header) next.headerLayout = header;
	const decorative = optionalPick(read("APPEARANCE_DECORATIVE_TEXT"), DECORATIVE_TEXT);
	if (decorative) next.decorativeText = decorative;
	const radius = optionalPick(read("APPEARANCE_RADIUS"), RADIUS_SCALES);
	if (radius) next.radius = radius;
	const density = optionalPick(read("APPEARANCE_DENSITY"), DENSITY_SCALES);
	if (density) next.density = density;
	const fonts = optionalPick(read("APPEARANCE_FONT_PAIRING"), FONT_PAIRINGS);
	if (fonts) next.fontPairing = fonts;
	const cards = optionalPick(read("APPEARANCE_CARD_RATIO"), CARD_RATIOS);
	if (cards) next.cardRatio = cards;
	const announcement = optionalPick(read("APPEARANCE_ANNOUNCEMENT_STYLE"), ANNOUNCEMENT_STYLES);
	if (announcement) next.announcementStyle = announcement;
	const footer = optionalPick(read("APPEARANCE_FOOTER_LAYOUT"), FOOTER_LAYOUTS);
	if (footer) next.footerLayout = footer;
	return next;
}

function firstParam(url: URL, names: string[]): string | null {
	for (const name of names) {
		const value = url.searchParams.get(name);
		if (value !== null && value.trim() !== "") return value;
	}
	return null;
}

export function appearanceFromQuery(url: URL): Partial<Appearance> {
	const next: Partial<Appearance> = {};
	const header = optionalPick(firstParam(url, ["header", ...PREVIEW_ALIASES.header]), HEADER_LAYOUTS);
	if (header) next.headerLayout = header;
	const decorative = optionalPick(
		firstParam(url, ["decorative", ...PREVIEW_ALIASES.decorative]),
		DECORATIVE_TEXT,
	);
	if (decorative) next.decorativeText = decorative;
	const radius = optionalPick(firstParam(url, ["radius", ...PREVIEW_ALIASES.radius]), RADIUS_SCALES);
	if (radius) next.radius = radius;
	const density = optionalPick(firstParam(url, ["density", ...PREVIEW_ALIASES.density]), DENSITY_SCALES);
	if (density) next.density = density;
	const fonts = optionalPick(firstParam(url, ["fonts", ...PREVIEW_ALIASES.fonts]), FONT_PAIRINGS);
	if (fonts) next.fontPairing = fonts;
	const cards = optionalPick(firstParam(url, ["cards", ...PREVIEW_ALIASES.cards]), CARD_RATIOS);
	if (cards) next.cardRatio = cards;
	const announcement = optionalPick(
		firstParam(url, ["announcement", ...PREVIEW_ALIASES.announcement]),
		ANNOUNCEMENT_STYLES,
	);
	if (announcement) next.announcementStyle = announcement;
	const footer = optionalPick(firstParam(url, ["footer", ...PREVIEW_ALIASES.footer]), FOOTER_LAYOUTS);
	if (footer) next.footerLayout = footer;
	return next;
}

export function hasAppearancePreviewParam(url: URL): boolean {
	return ALL_PREVIEW_KEYS.some((key) => url.searchParams.has(key));
}

/** Drop appearance preview keys from a canonical / og:url. */
export function withoutAppearanceParams(url: string | URL): string {
	let parsed: URL;
	try {
		parsed = new URL(url.toString());
	} catch {
		return url.toString();
	}
	for (const key of ALL_PREVIEW_KEYS) {
		parsed.searchParams.delete(key);
	}
	return parsed.toString();
}

function isAdminVisitor(locals: AppearanceRequest["locals"]): boolean {
	const user = (locals as { user?: { role?: unknown } | null } | undefined)?.user;
	return typeof user?.role === "number" && user.role >= ADMIN_ROLE;
}

async function mayPreview(astro: AppearanceRequest): Promise<boolean> {
	if (envFlag("APPEARANCE_PREVIEW")) return true;
	if (isAdminVisitor(astro.locals)) return true;
	try {
		const mod = (await import("emdash")) as {
			getPluginSetting?: (pluginId: string, key: string) => Promise<unknown>;
		};
		return (await mod.getPluginSetting?.("dashcommerce", "allowSkinPreview")) === true;
	} catch {
		return false;
	}
}

async function appearanceFromCollection(): Promise<Partial<Appearance>> {
	try {
		const { entry } = await getEmDashEntry("appearance", "main");
		const data = (entry?.data ?? {}) as Record<string, unknown>;
		if (!entry || Object.keys(data).length === 0) return {};
		const next: Partial<Appearance> = {};
		const header = optionalPick(data.header_layout ?? data.headerLayout, HEADER_LAYOUTS);
		if (header) next.headerLayout = header;
		const decorative = optionalPick(
			data.decorative_text ?? data.decorativeText,
			DECORATIVE_TEXT,
		);
		if (decorative) next.decorativeText = decorative;
		const radius = optionalPick(data.radius, RADIUS_SCALES);
		if (radius) next.radius = radius;
		const density = optionalPick(data.density, DENSITY_SCALES);
		if (density) next.density = density;
		const fonts = optionalPick(data.font_pairing ?? data.fontPairing, FONT_PAIRINGS);
		if (fonts) next.fontPairing = fonts;
		const cards = optionalPick(data.card_ratio ?? data.cardRatio, CARD_RATIOS);
		if (cards) next.cardRatio = cards;
		const announcement = optionalPick(
			data.announcement_style ?? data.announcementStyle,
			ANNOUNCEMENT_STYLES,
		);
		if (announcement) next.announcementStyle = announcement;
		const footer = optionalPick(data.footer_layout ?? data.footerLayout, FOOTER_LAYOUTS);
		if (footer) next.footerLayout = footer;
		return next;
	} catch {
		return {};
	}
}

function mergeAppearance(
	base: Appearance,
	...layers: Array<Partial<Appearance> | undefined>
): Appearance {
	const next = { ...base };
	for (const layer of layers) {
		if (!layer) continue;
		if (layer.headerLayout) next.headerLayout = layer.headerLayout;
		if (layer.decorativeText) next.decorativeText = layer.decorativeText;
		if (layer.radius) next.radius = layer.radius;
		if (layer.density) next.density = layer.density;
		if (layer.fontPairing) next.fontPairing = layer.fontPairing;
		if (layer.cardRatio) next.cardRatio = layer.cardRatio;
		if (layer.announcementStyle) next.announcementStyle = layer.announcementStyle;
		if (layer.footerLayout) next.footerLayout = layer.footerLayout;
	}
	return next;
}

/**
 * Resolve appearance for this request.
 *
 * Layers, last write wins: defaults → env → Appearance collection → preview query.
 */
export async function resolveAppearance(astro: AppearanceRequest): Promise<Appearance> {
	const stored = await appearanceFromCollection();
	const env = appearanceFromEnv();
	const previewAllowed = await mayPreview(astro);
	const query = previewAllowed ? appearanceFromQuery(astro.url) : {};
	const preview = previewAllowed && Object.keys(query).length > 0;
	return { ...mergeAppearance(DEFAULT_APPEARANCE, env, stored, query), preview };
}

/** `data-*` attributes for `<html>`. Skins target these, never class hashes. */
export function appearanceHtmlAttrs(appearance: Appearance): Record<string, string> {
	return {
		"data-header-layout": appearance.headerLayout,
		"data-decorative": appearance.decorativeText,
		"data-radius": appearance.radius,
		"data-density": appearance.density,
		"data-font-pairing": appearance.fontPairing,
		"data-card-ratio": appearance.cardRatio,
		"data-announcement-style": appearance.announcementStyle,
		"data-footer-layout": appearance.footerLayout,
	};
}

/** Extra Google Fonts href when the pairing is not "skin". Null = keep the template/skin stacks. */
export function appearanceFontsHref(pairing: FontPairing): string | null {
	if (pairing === "editorial") {
		return "https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=swap";
	}
	if (pairing === "modern") {
		return "https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap";
	}
	if (pairing === "mono") {
		return "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:ital,wght@0,400;0,500;0,600;1,400&display=swap";
	}
	return null;
}

export function isHomePath(pathname: string): boolean {
	const path = pathname.replace(/\/+$/, "") || "/";
	return path === "/";
}
