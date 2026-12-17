# AVL-Baum Tutorial

Gebaut mit **Next.js 16 (App Router), React 19, TypeScript und Tailwind CSS v4**. Das Spiel läuft im Browser; gestartet wird es lokal über Node.js.

## Inhalt

- [Schnellstart](#schnellstart)
- [Voraussetzungen](#voraussetzungen)
- [Anleitung für Windows](#anleitung-für-windows)
- [Anleitung für macOS](#anleitung-für-macos)
- [Anleitung für Linux](#anleitung-für-linux)
- [Abgabe-Version ohne Installation](#abgabe-version-ohne-installation)
- [Projektstruktur](#projektstruktur)

## Schnellstart

Wenn Node.js (ab Version 20.9) schon installiert ist: die ZIP-Datei entpacken, ein Terminal dort öffnen, wohin du entpackt hast, und starten:

```bash
cd Algo-dat--AVL
npm install
npm run dev
```

Dann im Browser <http://localhost:3000> öffnen. Beenden mit `Strg` + `C` im Terminal.

## Voraussetzungen

| Was | Wozu | Hinweis |
| --- | --- | --- |
| **Node.js ab 20.9** (am besten die aktuelle LTS-Version) | startet das Spiel; `npm` ist dabei | Version prüfen mit `node -v` |
| **Aktueller Browser** | zum Spielen | Chrome, Edge, Firefox oder Safari |
| **Internetverbindung** | für `npm install` und den ersten Start | lädt die Pakete und die Schriftart Nunito |

Für die Pakete im Ordner `node_modules` werden einige hundert MB Speicherplatz gebraucht.

## Anleitung für Windows

1. **Node.js installieren.** Auf <https://nodejs.org> die LTS-Version herunterladen, den Windows-Installer (`.msi`) starten und mit den Standardeinstellungen durchklicken.
   Alternativ in PowerShell:

   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```

2. **Terminal öffnen.** Startmenü → „PowerShell“ oder „Eingabeaufforderung“. Wichtig: Nach der Installation ein **neues** Fenster öffnen, sonst wird `node` noch nicht gefunden. Dann prüfen:

   ```powershell
   node -v
   npm -v
   ```

   `node -v` muss `v20.9.0` oder höher zeigen.

3. **ZIP entpacken.** Rechtsklick auf die ZIP-Datei → „Alle extrahieren…“. Am besten in einen Ordner entpacken, den OneDrive nicht synchronisiert, zum Beispiel `C:\Projekte`, denn `node_modules` enthält sehr viele Dateien. Danach den entpackten Ordner `Algo-dat--AVL` (den mit der Datei `package.json`) im Explorer öffnen, oben in die Adressleiste `powershell` tippen und Enter drücken. So öffnet sich PowerShell direkt in diesem Ordner.

4. **Pakete installieren** (nur beim ersten Mal und nach Updates):

   ```powershell
   npm install
   ```

5. **Spiel starten:**

   ```powershell
   npm run dev
   ```

   Sobald `Ready` erscheint, <http://localhost:3000> im Browser öffnen. Zum Beenden im Terminal `Strg` + `C` drücken.

> **Fehlermeldung „Die Ausführung von Skripts ist auf diesem System deaktiviert“?** Das ist eine PowerShell-Sperre. Entweder `npm.cmd install` und `npm.cmd run dev` verwenden, die Eingabeaufforderung (`cmd`) nehmen oder die Sperre einmalig für dein Benutzerkonto lockern:
>
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```

> **Windows-Firewall fragt nach Node.js?** Für „Private Netzwerke“ erlauben. Das ist nur nötig, wenn du auch von einem anderen Gerät aus spielen willst.

## Anleitung für macOS

1. **Terminal öffnen.** `Cmd` + `Leertaste`, „Terminal“ eingeben, Enter. Oder: Programme → Dienstprogramme → Terminal.

2. **Node.js installieren.** Auf <https://nodejs.org> die LTS-Version für macOS herunterladen (`.pkg`) und installieren.
   Alternativ mit [Homebrew](https://brew.sh):

   ```bash
   brew install node
   ```

3. **Prüfen**, ob alles da ist. Das geht in einem neuen Terminalfenster:

   ```bash
   node -v
   npm -v
   ```

   `node -v` muss `v20.9.0` oder höher zeigen.

4. **ZIP entpacken und in den Ordner wechseln.** Die ZIP-Datei im Finder doppelklicken und den entpackten Ordner `Algo-dat--AVL` zum Beispiel nach „Dokumente“ verschieben. Dann:

   ```bash
   cd ~/Documents/Algo-dat--AVL
   ```

   Liegt der Ordner woanders, `cd ` (mit Leerzeichen) tippen, den Ordner aus dem Finder ins Terminalfenster ziehen und Enter drücken.

5. **Pakete installieren und starten:**

   ```bash
   npm install
   npm run dev
   ```

   Dann <http://localhost:3000> öffnen. Zum Beenden im Terminal `Control` + `C` drücken (nicht `Cmd`).

> **macOS fragt, ob „node“ eingehende Verbindungen annehmen darf?** Nur erlauben, wenn du von einem anderen Gerät aus spielen willst; für `localhost` ist es nicht nötig.

## Anleitung für Linux

1. **Node.js installieren.** Die Pakete vieler Distributionen sind älter als 20.9. Am zuverlässigsten ist der Node Version Manager **nvm**:
   - Auf <https://nodejs.org/en/download> die LTS-Version, als System „Linux“ und als Installationsweg „nvm“ wählen.
   - Die angezeigten Befehle nacheinander im Terminal ausführen. Sie installieren erst nvm und dann Node.js.
   - Danach das Terminal schließen und neu öffnen, damit `node` gefunden wird.

   Wenn die Version aus der Paketverwaltung schon 20.9 oder neuer ist, geht auch die (`node -v` prüfen).

2. **Prüfen:**

   ```bash
   node -v
   npm -v
   ```

3. **ZIP entpacken, Pakete installieren und starten.** Die ZIP-Datei per Rechtsklick im Dateimanager → „Hier entpacken“ (oder mit `unzip`) in den Benutzerordner entpacken. Dann:

   ```bash
   cd ~/Algo-dat--AVL
   npm install
   npm run dev
   ```

   Dann <http://localhost:3000> öffnen. Beenden mit `Strg` + `C`.

   Kein `sudo` vor `npm` verwenden. Mit nvm ist das auch nicht nötig.

## Abgabe-Version ohne Installation

Für die Abgabe gibt es eine Version, die ohne Node.js läuft: einen Ordner mit einer `index.html`, die man per Doppelklick im Browser öffnet. Sie funktioniert auch offline.

```bash
npm install            # einmalig, installiert auch esbuild
npm run build:abgabe
```

Danach liegen in `abgabe/` der Ordner `AVL-Tutorial/` und die Datei `AVL-Tutorial.zip` (etwa 42 MB). Abgegeben wird die ZIP-Datei. Nach dem Entpacken startet ein Doppelklick auf `index.html` das Spiel; eine Kurzanleitung steht in `LIESMICH.txt`.

- Es sind dieselben Seiten und Level wie in der Web-Version. Nur die Teile, die den Next.js-Server brauchen, sind in `scripts/abgabe/` ersetzt. Die Seiten wechseln über die Adresse nach dem `#`, zum Beispiel `index.html#/kapitel`.
- Ist `ffmpeg` installiert, werden die WAV-Aufnahmen dabei in MP3 umgewandelt. Sonst werden sie unverändert übernommen, und der Ordner wird größer.
- Die ZIP-Datei erstellt das Skript unter Windows mit PowerShell, unter macOS und Linux mit `zip`.
- Der Ordner `abgabe/` steht in der `.gitignore`.

## Projektstruktur

```text
src/
├─ app/                        Seiten (Next.js App Router)
│  ├─ page.tsx                 Startseite: Starten/Weiterspielen, Kapitel, Einstellungen, Beenden
│  ├─ kapitel/                 Levelauswahl mit Sternen
│  ├─ einstellungen/           Einstellungen und Fortschritt
│  ├─ beenden/                 Abschiedsseite
│  ├─ tutorial/level-1 … 12/   die zwölf Level; gesperrte Level leiten zur Levelauswahl um
│  ├─ tutorial/page.tsx        Einstieg ins Tutorial, in der Entwicklung auch Sprung zu einzelnen Teilen
│  ├─ not-found.tsx            404-Seite „Hier sitzt keine Katze“
│  ├─ layout.tsx               Grundgerüst, Schriftart Nunito, Audio
│  └─ globals.css              Tailwind-Theme, Skalierung, Animationen
├─ components/                 Menüs: Start-Illustration, Levelauswahl, Einstellungen, Audio, Rahmen
│  └─ level/                   alles innerhalb eines Levels (siehe unten)
└─ lib/                        Spiellogik ohne Oberfläche
   ├─ search-tree.ts           Suchbäume, Suchpfade, Ordnungsfehler, Balancefaktoren
   ├─ tree-edit.ts             Einfügen und Löschen (Level 5 und 6)
   ├─ rotation.ts              Rotationen und Ablage (Level 7 bis 11)
   ├─ freeroam.ts              freies Spiel (Level 12)
   ├─ tutorial-exercises.ts    Aufgaben und Startbäume aller Level
   ├─ levels.ts                Übersicht der Level und Kapitel
   ├─ challenges.ts            Challenges für den zweiten Stern
   ├─ progress.ts, reviews.ts  Sterne, Freischalten, Prüfen und Fehlerauswertung
   ├─ hints.ts                 Tipps hinter dem Hinweis-Knopf
   ├─ pseudocode*.ts           Pseudocode-Anzeige zu jedem Spielzug
   ├─ settings.ts, store.ts    Einstellungen und gespeicherter Zustand (localStorage)
   ├─ audio.ts, tutorial-audio.ts   Musik, Klänge, Sprachaufnahmen
   └─ cat-appearance.ts, tree-decoration.ts   Aussehen der Katzen und Deko am Kratzbaum
public/
├─ assets/                     Bilder: Katzen, Mentorkatze, Pflanzen, Kratzbaumteile, Korb, Transportbox, Pfoten
└─ audio/                      Hintergrundmusik und Sprachaufnahmen (Zuordnung in audio/tutorial/README.md)
docs/pseudocode-pruefung.md    Abgleich zwischen Pseudocode und Gameplay je Level
scripts/check-pseudocode.cjs   automatische Prüfung dazu
design/blueprint-start.png     Blaupause der Startseite
avl-prototype/                 älterer, eigenständiger HTML-Prototyp (Drag & Drop)
```
