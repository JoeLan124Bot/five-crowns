// Edge-Case-Checks: Neuladen mitten im Spiel, komplettes Spiel bis Runde 11,
// dritter Spieler, ungültige Eingaben, dunkles Schema.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const outDir = process.env.SHOT_DIR ?? "/tmp/fc-shots";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "de-DE",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

async function enter(value) {
  await page.locator("#score-input").fill(String(value));
  await page.getByRole("button", { name: /Eintragen|Übernehmen/ }).click();
  await page.waitForTimeout(50);
}

await page.goto(base, { waitUntil: "networkidle" });

// Drei Namen anlegen, den dritten wieder löschen
for (const name of ["Daniela", "Johannes", "Carla"]) {
  await page.getByPlaceholder("Neuer Name").fill(name);
  await page.getByRole("button", { name: "Hinzufügen" }).click();
}
await page.screenshot({ path: `${outDir}/a1-drei-spieler.png` });

// Doppelter Name wird abgelehnt
await page.getByPlaceholder("Neuer Name").fill("daniela");
await page.getByRole("button", { name: "Hinzufügen" }).click();
const dup = await page.getByText("gibt es schon").count();
console.log("Doppelter Name abgelehnt:", dup > 0);

// Carla abwählen -> nur Daniela & Johannes
await page.getByRole("button", { name: "Carla" }).first().click();
// Johannes beginnt
await page.getByRole("button", { name: /^Johannes$/ }).last().click();
console.log("Stats vor Start:", await page.getByRole("button", { name: /^Johannes$/ }).last().getAttribute("aria-pressed"));
await page.getByRole("button", { name: "Spiel starten" }).click();
await page.waitForTimeout(150);
const first = (await page.locator("section").first().innerText()).replace(/\n+/g, " | ");
console.log("Runde 1 beginnt:", first);
await page.screenshot({ path: `${outDir}/a2-johannes-startet.png` });

// Eingabe prüfen: leer und zu groß
await page.locator("#score-input").fill("");
await page.getByRole("button", { name: "Eintragen" }).click();
console.log("Leer-Fehler:", await page.getByText("Bitte Punkte eingeben.").count());
await page.locator("#score-input").fill("1234");
console.log("Nach 4 Ziffern:", await page.locator("#score-input").inputValue());
await page.locator("#score-input").fill("12");
await page.getByRole("button", { name: "Eintragen" }).click();
await page.waitForTimeout(100);
console.log("Nach Eintrag dran:", (await page.locator("section").first().innerText()).replace(/\n+/g, " | "));

// Neuladen mitten im Spiel -> gleicher Zustand
await page.reload({ waitUntil: "networkidle" });
const afterReload = (await page.locator("section").first().innerText()).replace(/\n+/g, " | ");
console.log("Nach Reload dran:", afterReload);
await page.screenshot({ path: `${outDir}/a3-nach-reload.png` });

// Restliche Werte bis Runde 11 eintippen (2 Spieler, 22 Einträge)
let scores = [12];
for (let i = 1; i < 22; i++) scores.push((i * 3) % 17);
for (const v of scores.slice(1)) await enter(v);
await page.waitForTimeout(250);
await page.screenshot({ path: `${outDir}/a4-fertig.png`, fullPage: true });

const done = (await page.locator("section").first().innerText()).replace(/\n+/g, " | ");
console.log("Ende:", done);
await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/a5-auswertung-fertig.png`, fullPage: true });
console.log("Auswertung:", (await page.locator("main").innerText()).replace(/\n+/g, " | ").slice(0, 220));

// Reload auf der Auswertung
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(200);
console.log("Nach Reload Auswertung:", (await page.locator("h1").first().innerText()) || "(kein h1)");

// Dunkles Schema
const dark = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  colorScheme: "dark",
  locale: "de-DE",
});
const dp = await dark.newPage();
await dp.goto(base, { waitUntil: "networkidle" });
await dp.screenshot({ path: `${outDir}/a6-dunkel-setup.png` });
for (const name of ["Daniela", "Johannes"]) {
  await dp.getByPlaceholder("Neuer Name").fill(name);
  await dp.getByRole("button", { name: "Hinzufügen" }).click();
}
await dp.getByRole("button", { name: "Spiel starten" }).click();
await dp.locator("#score-input").fill("12");
await dp.getByRole("button", { name: "Eintragen" }).click();
await dp.waitForTimeout(150);
await dp.screenshot({ path: `${outDir}/a7-dunkel-spiel.png` });

console.log(errors.length ? `FEHLER:\n${errors.join("\n")}` : "Keine Konsolenfehler.");
await browser.close();
