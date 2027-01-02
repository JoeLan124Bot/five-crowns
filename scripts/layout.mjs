// Prüft das große Layout (Eingabe rechts) und die Historie.
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const errors = [];

async function makeContext(width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, locale: "de-DE" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  return { ctx, page };
}

// ---------- Desktop ----------
{
  const { ctx, page } = await makeContext(1440, 900);
  await page.goto(base, { waitUntil: "networkidle" });
  for (const name of ["Daniela", "Johannes"]) {
    await page.getByPlaceholder("Neuer Name").fill(name);
    await page.getByRole("button", { name: "Hinzufügen" }).click();
  }
  await page.screenshot({ path: "/tmp/fc-shots/d0-setup.png" });
  await page.getByRole("button", { name: "Spiel starten" }).click();
  await page.waitForTimeout(250);

  const input = await page.locator("#score-input").boundingBox();
  const table = await page.locator("table").boundingBox();
  console.log("Desktop: input x/y:", Math.round(input.x), Math.round(input.y), "| table right edge:", Math.round(table.x + table.width));
  console.log("Desktop: Eingabe liegt rechts neben der Tabelle:", input.x > table.x + table.width);
  await page.screenshot({ path: "/tmp/fc-shots/d1-spiel.png" });

  await page.locator("#score-input").fill("12");
  await page.getByRole("button", { name: "Eintragen" }).click();
  await page.waitForTimeout(200);
  console.log("Desktop nach Eintrag dran:", (await page.locator("section").first().innerText()).replace(/\n+/g, " | "));

  // Komplettes Spiel durchtippen
  for (let i = 0; i < 21; i++) {
    await page.locator("#score-input").fill(String((i * 3) % 17));
    await page.getByRole("button", { name: /Eintragen|Übernehmen/ }).click();
    await page.waitForTimeout(30);
  }
  await page.waitForTimeout(600);
  await page.screenshot({ path: "/tmp/fc-shots/d2-auswertung.png", fullPage: true });
  console.log("Desktop Ende:", (await page.locator("main").innerText()).slice(0, 80).replace(/\n+/g, " | "));

  // Historie öffnen (aus Auswertung: zurück -> Setup? über Neues Spiel)
  await page.getByRole("button", { name: "Neues Spiel" }).first().click();
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Historie" }).click();
  await page.waitForTimeout(600);
  const hist = (await page.locator("main").innerText()).replace(/\n+/g, " | ");
  console.log("Historie:", hist.slice(0, 200));
  await page.screenshot({ path: "/tmp/fc-shots/d3-historie.png", fullPage: true });
  await ctx.close();
}

// ---------- Mobil ----------
{
  const { ctx, page } = await makeContext(390, 844);
  await page.goto(base, { waitUntil: "networkidle" });
  for (const name of ["Daniela", "Johannes"]) {
    await page.getByPlaceholder("Neuer Name").fill(name);
    await page.getByRole("button", { name: "Hinzufügen" }).click();
  }
  await page.screenshot({ path: "/tmp/fc-shots/m0-setup.png" });
  await page.getByRole("button", { name: "Spiel starten" }).click();
  await page.waitForTimeout(250);
  const input = await page.locator("#score-input").boundingBox();
  console.log("Mobil: input y:", Math.round(input.y), "(unten erwartet, > 600)");
  await page.screenshot({ path: "/tmp/fc-shots/m1-spiel.png" });
  await ctx.close();
}

console.log(errors.length ? `FEHLER:\n${errors.join("\n")}` : "Keine Konsolenfehler.");
await browser.close();
