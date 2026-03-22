import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(scriptDir, "assets");
fs.mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch({ headless: true });

async function captureSketches() {
  const page = await browser.newPage({
    viewport: { width: 1540, height: 1600 },
    colorScheme: "light",
  });
  await page.goto("http://127.0.0.1:8000/part2/sketches.html", { waitUntil: "networkidle" });
  await page.screenshot({
    path: path.join(outputDir, "sketches_overview.png"),
    fullPage: true,
  });
  await page.close();
}

async function captureDashboard() {
  const page = await browser.newPage({
    viewport: { width: 560, height: 1700 },
    colorScheme: "light",
  });

  await page.goto("http://127.0.0.1:8000/part2/dashboard.html", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await page.screenshot({
    path: path.join(outputDir, "dashboard_default.png"),
    fullPage: true,
  });

  await page.selectOption("#userSelect", "USER_00092");
  await page.waitForTimeout(700);
  await page.screenshot({
    path: path.join(outputDir, "dashboard_alt_user.png"),
    fullPage: true,
  });

  await page.close();
}

await captureSketches();
await captureDashboard();
await browser.close();
