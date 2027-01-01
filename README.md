# Five Crowns – Punkteblock 🃏

Mobile Web-App (Next.js), mit der ihr die Punkte für **Five Crowns** am Smartphone
notiert – Runde für Runde, mit klarer Anzeige, wer dran ist, und laufendem
Gesamtstand.

## Was die App kann

- **Vorbereitung:** Spielernamen anlegen – sie werden im Browser gespeichert
  (localStorage). Beim nächsten Spiel sind die zuletzt gespeicherten Namen
  vorausgewählt; es muss nur noch gewählt werden, **wer beginnt**.
- **Im Spiel:** Oben steht groß, wer gerade dran ist (plus Runde, Karten und
  seine Gesamtpunkte). Punkte werden über die Zifferntastatur eingetragen,
  danach springt die App automatisch zur nächsten Person.
- **Zettel:** Tabelle wie auf Papier – 11 Runden mit 3 bis 13 (J/Q/K) Karten,
  eine Spalte pro Spieler, Summenzeile unten. Jeder Eintrag lässt sich per Tipp
  korrigieren, der letzte Eintrag per ↶ zurücknehmen.
- **Gesamtstand:** jederzeit über „Stand“ (Sheet) und am Ende in der Auswertung
  mit Platzierung (niedrigste Punktzahl gewinnt) und Rundenübersicht.
- **Rundenstart:** Runde 1 beginnt die gewählte Person, danach wandert der Start
  jede Runde einen Spieler weiter (2 Spieler → abwechselnd, 3 → reihum).
- **Offline/Reload-fest:** laufende Partie und Namen liegen im localStorage;
  ein Reload mitten im Spiel bringt euch genau dorthin zurück.
- Kein Konto, kein Backend, keine Daten verlassen das Gerät. Dark Mode und
  Safe-Area (iPhone) sind dabei.

## Entwicklung

```bash
npm install
npm run dev      # http://localhost:3000
npm run test     # Vitest (Spiellogik)
npm run lint
npm run build && npm start
```

Stack: Next.js 16 (App Router, React 19), TypeScript, Tailwind CSS 4,
Vitest, Playwright nur als lokales Prüfskript.

## Aufbau

| Pfad | Zweck |
| --- | --- |
| `lib/game.ts` | Reine Spiellogik: Runden, Reihenfolge, Summen, Eingabeprüfung |
| `lib/storage.ts` | localStorage-Zugriff (Namen, Partie) |
| `lib/store.ts` | Store für `useSyncExternalStore` (hydration-sicher) |
| `app/components/SetupView.tsx` | Vorbereitung: Namen + wer beginnt |
| `app/components/GameView.tsx` | Spielansicht: „dran“, Zettel, Eingabe, Stand |
| `app/components/SummaryView.tsx` | Auswertung: Platzierung + Runden |
| `tests/game.test.ts` | Unit-Tests der Spiellogik |
| `scripts/shots.mjs`, `scripts/flows.mjs` | Browser-Smoke-Tests (Playwright) |

## Regeln, die die App abbildet

- 11 Runden: 3, 4, 5, 6, 7, 8, 9, 10 Karten, dann 11 (J), 12 (Q), 13 (K).
- Die Punkte werden in Eintragungsreihenfolge gespeichert. Wer in einer Runde
  beginnt, ergibt sich aus der Sitzreihenfolge: Der Starter der nächsten Runde
  ist der Spieler, der in der Runde davor als Zweiter dran war.
- Gewinner ist, wer am Ende die **wenigsten** Punkte hat (Five-Crowns-Regel:
  wer leer ausgeht/keine Karten mehr auf der Hand hat, sammelt keine Punkte).

## Deployment

**Coolify / Docker Compose:** Repo importieren, Compose-Datei nutzen, Domain
auf Port 3000 zeigen lassen – fertig. Ohne Datenbank, ohne Volume.

```bash
docker compose up -d --build
```

Die App ist eine rein statische Client-Anwendung; es wird nur der
Next.js-Server gebraucht.

## Browser-Smoke-Tests (optional)

`scripts/shots.mjs` und `scripts/flows.mjs` spielen die wichtigsten Wege in
einem mobilen Viewport (390×844) durch und legen Screenshots ab:

```bash
npm install -D playwright && npx playwright install chromium
npm start &                      # App auf Port 3000
node scripts/shots.mjs http://127.0.0.1:3000
node scripts/flows.mjs http://127.0.0.1:3000
```

Screenshots landen in `/tmp/fc-shots` (`SHOT_DIR` überschreibt das).
