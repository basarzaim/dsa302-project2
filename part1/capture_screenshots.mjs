import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(scriptDir, "assets");
fs.mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1600, height: 1800 },
  colorScheme: "light",
});

async function capture(url, fileName) {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.screenshot({
    path: path.join(outputDir, fileName),
    fullPage: true,
  });
}

await capture("http://127.0.0.1:8000/part1/dashboard_v1.html", "dashboard_v1.png");
await capture("http://127.0.0.1:8000/part1/dashboard_v2.html", "dashboard_v2_overview.png");

await page.selectOption("#regionSelect", "asia");
await page.locator("#yearRange").evaluate((element, value) => {
  element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
}, "2005");
await page.waitForTimeout(500);
await page.screenshot({
  path: path.join(outputDir, "dashboard_v2_asia_2005.png"),
  fullPage: true,
});

await page.selectOption("#regionSelect", "europe");
await page.locator("#yearRange").evaluate((element, value) => {
  element.value = value;
  element.dispatchEvent(new Event("input", { bubbles: true }));
}, "1990");
await page.waitForTimeout(500);
await page.screenshot({
  path: path.join(outputDir, "dashboard_v2_europe_1990.png"),
  fullPage: true,
});

await browser.close();
