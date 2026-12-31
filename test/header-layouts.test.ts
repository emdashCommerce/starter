import { describe, expect, test } from "bun:test";
import { HEADER_LAYOUTS } from "../src/lib/appearance";

const header = () => Bun.file(new URL("../src/components/Header.astro", import.meta.url)).text();
const css = () => Bun.file(new URL("../src/styles/appearance.css", import.meta.url)).text();

describe("header layouts", () => {
	test("the template names all six layouts", () => {
		expect([...HEADER_LAYOUTS]).toEqual([
			"classic",
			"centered",
			"overlay",
			"search-first",
			"stacked",
			"minimal",
		]);
	});

	test("Header.astro still has search, cart, and the mobile drawer", async () => {
		const src = await header();
		expect(src).toContain('action="/shop"');
		expect(src).toContain('name="q"');
		expect(src).toContain("data-search-trigger");
		expect(src).toContain("CartDrawer");
		expect(src).toContain('id="mobile-nav"');
		expect(src).toContain("data-nav-trigger");
		expect(src).toContain("main-nav--full");
		expect(src).toContain("main-nav--left");
		expect(src).toContain("header-subbar");
		expect(src).toContain("header-search-bar");
	});

	test("appearance.css has a distinct rule for every layout", async () => {
		const src = await css();
		for (const layout of HEADER_LAYOUTS) {
			expect(src).toContain(`[data-header-layout="${layout}"]`);
		}
		expect(src).toContain('[data-page="home"] .site-header');
		expect(src).toContain('[data-decorative="off"]');
		expect(src).toContain('[data-decorative="wild"]');
		expect(src).toContain('[data-radius="pill"]');
		expect(src).toContain('[data-density="airy"]');
		expect(src).toContain('[data-font-pairing="editorial"]');
		expect(src).toContain('[data-card-ratio="portrait"]');
		expect(src).toContain('[data-footer-layout="editorial"]');
	});

	test("decorative off hides kickers, marquees and watermarks", async () => {
		const src = await css();
		expect(src).toContain('[data-decorative="off"] .hero-eyebrow');
		expect(src).toContain('[data-decorative="off"] .marquee-strip');
		expect(src).toContain('[data-decorative="off"] .deco-watermark');
		expect(src).toContain('[data-decorative="wild"] .deco-watermark');
	});
});
