import { chromium } from "@playwright/test";

// PQ-21: makes src/app/opengraph-image.jpg, the picture a pasted link shows (1200 by 630): the home page of the site at that size, after its
// load motion has ended. Run by hand: `npx tsx scripts/previewPicture.ts [address]` (default: the live site). Every call on that page is invented.
async function main() {
  const address = process.argv[2] ?? "https://pinquote.vercel.app";
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(address, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "src/app/opengraph-image.jpg", type: "jpeg", quality: 82 });
  await browser.close();
}
void main();
