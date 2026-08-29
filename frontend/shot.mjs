import { chromium } from "playwright";

const url = process.argv[2] || "http://localhost:3000/kasir";
const w = parseInt(process.argv[3] || "1280", 10);
const h = parseInt(process.argv[4] || "800", 10);
const out = process.argv[5] || "/tmp/shot.png";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: h } });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(800);
const overflow = await page.evaluate(() => ({
  scrollW: document.documentElement.scrollWidth,
  clientW: document.documentElement.clientWidth,
}));
await page.screenshot({ path: out, fullPage: false });
console.log(JSON.stringify(overflow));
await browser.close();
