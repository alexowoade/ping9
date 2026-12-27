// Optional browser smoke. Run after installing Playwright: npm i -D playwright && npx playwright install chromium
// Usage: node scripts/browser-smoke.mjs http://127.0.0.1:4173/
let chromium;
try { ({ chromium } = await import("playwright")); } catch { console.error("Playwright not installed. Soak proof still runs with npm run soak."); process.exit(2); }
const url = process.argv[2] || "http://127.0.0.1:4173/";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
page.on("pageerror", (error) => errors.push(error.message));
await page.goto(url, { waitUntil: "networkidle" });
await page.getByText("Steer cyan packet").waitFor();
await page.getByRole("button", { name: "Start run" }).click();
await page.waitForTimeout(1500);
await page.keyboard.press("p");
await page.keyboard.press("p");
await page.getByRole("button", { name: "Staff booth controls" }).click();
await page.getByRole("button", { name: "Export scores CSV" }).waitFor();
await browser.close();
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(JSON.stringify({ ok: true, url, consoleErrors: 0 }));
