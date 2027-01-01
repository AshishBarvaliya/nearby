import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Live sources are never called here: our API and the map tiles are replaced with fixed replies. */
async function stubSources(page: Page) {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());
  await page.route("**/api/geocode?*", (route) =>
    route.fulfill({
      json: { data: [{ label: "Adelaide, Australia", lat: -34.9285, lng: 138.6007 }] },
    }),
  );
  await page.route("**/api/places?*", (route) => {
    const params = new URL(route.request().url()).searchParams;
    const lat = Number(params.get("lat"));
    const lng = Number(params.get("lng"));
    const name = `${params.get("q")} at ${lat}`;
    return route.fulfill({
      json: {
        data: {
          places: [1, 2].map((id) => ({
            id: `node/${id}`,
            name: `${name} #${id}`,
            category: "Test",
            address: null,
            openingHours: null,
            phone: null,
            website: null,
            sourceUrl: "https://www.openstreetmap.org/",
            lat: lat + id / 1000,
            lng,
            distanceMeters: id * 111,
          })),
          total: 2,
          truncated: false,
          understoodAs: params.get("q"),
          openingTimesIgnored: false,
          radius: Number(params.get("radius")),
          center: { lat, lng },
          centerLabel: null,
        },
      },
    });
  });
}

test("typed location, search, change, go back and reload", async ({ page }) => {
  await stubSources(page);
  await page.goto("/");

  await page.getByLabel("City, suburb or address").fill("Adelaide");
  await page.getByRole("button", { name: "Set" }).click();
  await expect(page.getByText("Adelaide, Australia")).toBeVisible();
  await page.getByRole("searchbox").fill("pharmacies");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("heading", { name: "pharmacies at -34.9285 #1" })).toBeVisible();

  await page.getByRole("button", { name: "Coffee" }).click();
  await expect(page.getByRole("heading", { name: "Coffee at -34.9285 #1" })).toBeVisible();

  await page.getByRole("button", { name: "Coffee at -34.9285 #2" }).click();
  await expect(page.locator("[data-selected=true]")).toContainText("#2");
  await page.getByRole("button", { name: "Show on map" }).last().click();
  await expect(page.getByRole("region", { name: "Map of results" })).toBeInViewport();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("pharmacies");
  await page.reload();
  await expect(page.getByRole("heading", { name: "pharmacies at -34.9285 #1" })).toBeVisible();
});

test("device location drives the results, without sideways scrolling", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 23.0225, longitude: 72.5714 });
  await stubSources(page);
  await page.goto("/?q=Coffee");

  await page.getByRole("button", { name: "Use my location" }).click();

  await expect(page.getByRole("heading", { name: "Coffee at 23.0225 #1" })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test("the API rejects bad input before calling any source", async ({ request }) => {
  for (const url of ["/api/places?lat=200&lng=1&q=cafe", "/api/places?q=cafe", "/api/geocode?q="]) {
    const response = await request.get(url);
    expect(response.status()).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "INVALID_REQUEST" } });
  }
});
