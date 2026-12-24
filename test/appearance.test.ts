import { describe, expect, test } from "bun:test";
import {
	APPEARANCE_PREVIEW_PARAMS,
	DEFAULT_APPEARANCE,
	appearanceFromEnv,
	appearanceFromQuery,
	appearanceHtmlAttrs,
	hasAppearancePreviewParam,
	isHomePath,
	parseAnnouncementStyle,
	parseCardRatio,
	parseDecorativeText,
	parseDensity,
	parseFontPairing,
	parseFooterLayout,
	parseHeaderLayout,
	parseRadius,
	withoutAppearanceParams,
} from "../src/lib/appearance";

describe("appearance parsers", () => {
	test("header layouts accept the six storefront types and fall back to classic", () => {
		expect(parseHeaderLayout("classic")).toBe("classic");
		expect(parseHeaderLayout("centered")).toBe("centered");
		expect(parseHeaderLayout("overlay")).toBe("overlay");
		expect(parseHeaderLayout("search-first")).toBe("search-first");
		expect(parseHeaderLayout("stacked")).toBe("stacked");
		expect(parseHeaderLayout("minimal")).toBe("minimal");
		expect(parseHeaderLayout("mega")).toBe("classic");
		expect(parseHeaderLayout("")).toBe("classic");
	});

	test("decorative text is off, mild, or wild (default mild)", () => {
		expect(parseDecorativeText("off")).toBe("off");
		expect(parseDecorativeText("mild")).toBe("mild");
		expect(parseDecorativeText("wild")).toBe("wild");
		expect(parseDecorativeText("loud")).toBe("mild");
	});

	test("look-and-feel enums fall back to the seeded defaults", () => {
		expect(parseRadius("pill")).toBe("pill");
		expect(parseRadius("round")).toBe("soft");
		expect(parseDensity("airy")).toBe("airy");
		expect(parseDensity("")).toBe("balanced");
		expect(parseFontPairing("mono")).toBe("mono");
		expect(parseFontPairing("serif")).toBe("skin");
		expect(parseCardRatio("portrait")).toBe("portrait");
		expect(parseCardRatio("wide")).toBe("landscape");
		expect(parseAnnouncementStyle("accent")).toBe("accent");
		expect(parseAnnouncementStyle("banner")).toBe("minimal");
		expect(parseFooterLayout("editorial")).toBe("editorial");
		expect(parseFooterLayout("fat")).toBe("columns");
	});
});

describe("appearance from query and env", () => {
	test("documented preview keys map onto the schema", () => {
		const url = new URL(
			"https://demo.dashcommerce.dev/?header=centered&decorative=wild&radius=pill&density=airy&fonts=editorial&cards=square&announcement=off&footer=minimal",
		);
		expect(appearanceFromQuery(url)).toEqual({
			headerLayout: "centered",
			decorativeText: "wild",
			radius: "pill",
			density: "airy",
			fontPairing: "editorial",
			cardRatio: "square",
			announcementStyle: "off",
			footerLayout: "minimal",
		});
	});

	test("unknown query values are ignored instead of resetting stored settings", () => {
		const url = new URL("https://demo.dashcommerce.dev/?header=nope&decorative=wild");
		expect(appearanceFromQuery(url)).toEqual({ decorativeText: "wild" });
	});

	test("env vars use the APPEARANCE_* names", () => {
		expect(
			appearanceFromEnv({
				APPEARANCE_HEADER_LAYOUT: "stacked",
				APPEARANCE_DECORATIVE_TEXT: "off",
				APPEARANCE_RADIUS: "sharp",
			}),
		).toEqual({
			headerLayout: "stacked",
			decorativeText: "off",
			radius: "sharp",
		});
	});
});

describe("preview URL hygiene", () => {
	test("every documented preview key is stripped from the canonical", () => {
		const url = new URL("https://demo.dashcommerce.dev/shop?q=mug&header=minimal&skin=calm");
		const cleaned = withoutAppearanceParams(url);
		expect(cleaned).toContain("q=mug");
		expect(cleaned).toContain("skin=calm");
		expect(cleaned).not.toContain("header=");
		expect(APPEARANCE_PREVIEW_PARAMS.every((key) => !cleaned.includes(`${key}=`))).toBe(true);
	});

	test("hasAppearancePreviewParam is true only for appearance keys", () => {
		expect(hasAppearancePreviewParam(new URL("https://x.test/shop?q=mug"))).toBe(false);
		expect(hasAppearancePreviewParam(new URL("https://x.test/?header=classic"))).toBe(true);
	});
});

describe("html data attributes", () => {
	test("emit the skin-stable data-* contract", () => {
		expect(appearanceHtmlAttrs(DEFAULT_APPEARANCE)).toEqual({
			"data-header-layout": "classic",
			"data-decorative": "mild",
			"data-radius": "soft",
			"data-density": "balanced",
			"data-font-pairing": "skin",
			"data-card-ratio": "landscape",
			"data-announcement-style": "minimal",
			"data-footer-layout": "columns",
		});
	});

	test("home path detection treats trailing slashes as home", () => {
		expect(isHomePath("/")).toBe(true);
		expect(isHomePath("")).toBe(true);
		expect(isHomePath("/shop")).toBe(false);
	});
});
