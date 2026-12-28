import { expect, test } from "@playwright/test";
import { HOME } from "../src/app/wording";

// PQ-21, from the walk over the live site. What a pasted link and a tab show, and what the page that adds calls says first. The production build
// of this machine; no call to the network but its own.

test("every page names itself for a pasted link, with a picture that is served, and has a tab icon that is served", async ({ page, request }) => {
  for (const path of ["/", "/demo", "/add", "/example", "/example/shop", "/report", "/report/privacy", "/privacy"]) {
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const content = (selector: string) => page.locator(selector).getAttribute("content");
    expect(await content('meta[property="og:title"]'), path).toBeTruthy();
    expect(await content('meta[property="og:description"]'), path).toBe(HOME.headline);
    expect(await content('meta[name="twitter:card"]'), path).toBe("summary_large_image");
    // The address is the live site's, whatever serves the page: the picture itself is fetched from this server by its path.
    const picture = new URL((await content('meta[property="og:image"]'))!);
    expect(picture.origin).toBe("https://pinquote.vercel.app");
    const served = await request.get(`${picture.pathname}${picture.search}`);
    expect(served.status(), `${path}: the preview picture`).toBe(200);
    expect(served.headers()["content-type"]).toBe("image/jpeg");

    const icon = await page.locator('link[rel="icon"]').first().getAttribute("href");
    expect(icon, `${path}: the tab icon`).toBeTruthy();
    const iconServed = await request.get(icon!);
    expect(iconServed.status()).toBe(200);
    expect(iconServed.headers()["content-type"]).toContain("image/svg+xml");
  }
});

test("the page that adds calls says first that it needs an access code, and leads to the demo", async ({ page }) => {
  await page.goto("/add", { waitUntil: "networkidle" });
  const note = page.getByText(HOME.codeNote, { exact: false });
  await expect(note).toBeVisible();
  // UX-1 (PQ-57): the same note says where to ask, with the address a link to mail.
  await expect(note.getByRole("link")).toHaveAttribute("href", "mailto:contact@chinmaykashyap.com");
  // Before the first field is reached, and in sight on opening.
  await expect(note).toBeInViewport({ ratio: 1 });
  const before = await note.evaluate((el) => el.getBoundingClientRect().top < document.querySelector("textarea")!.getBoundingClientRect().top);
  expect(before).toBe(true);
  await page.getByRole("link", { name: HOME.demo }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/came up in/);
});
