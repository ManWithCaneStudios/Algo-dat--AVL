# Pseudocode-Abgleich mit dem Gameplay

## Verbindliche Unterscheidungen

- Ein manueller Klick wählt einen Knoten; er führt die Suche nicht automatisch weiter. Vergleiche erklären die Suchregel, ohne den gewählten Gesamtpfad vorzeitig zu bewerten.
- Automatische Suche besucht nur den durch Zahlenvergleiche bestimmten Ast. Ein Ziel kann in einem fehlerhaften Baum existieren und trotzdem nicht gefunden werden.
- Eine Spieleroperation wird so dargestellt, wie sie ausgeführt wurde – auch bei einer falschen Platzierung. Der Code ersetzt die Auswahl nicht durch eine ideale Lösung.
- Bestätigen prüft jeden Aufgabenteil sofort. Ein falscher Teil öffnet direkt die Fehlerauswertung und wird an Ort und Stelle korrigiert; das Levelende fasst nur noch zusammen.
- Die Werkstatt hat andere Löschregeln als Level 6: Kinder kommen auf die Ablage und werden nicht automatisch nachgerückt.

## Abgleich je Level

| Level | Gameplay und überprüfter Pseudocode |
| --- | --- |
| 1.1 Suchbäume erkennen | Pseudocode absichtlich ausgeblendet: Klassifizierungsaufgabe. Antworten werden gespeichert. |
| 1.2 Fehler finden | Pseudocode absichtlich ausgeblendet: Markierungsaufgabe. Mehrfachauswahl bleibt möglich. |
| 1.3 Suchpfad | Ziel und Suchstart initialisieren, tatsächlich gewählten Knoten übernehmen, an Pfad anhängen, Gleichheit und Größenvergleich zeigen. Keine Vorschau auf das nächste Kind, dessen Zahl oder einen leeren Folgeplatz; die nächste Auswahl bleibt beim Spieler. Kein automatischer Sprung und keine vorzeitige Pfadkorrektur. |
| 2 Suchen und Tauschen | Automatische Vergleiche bis Treffer/LEER; Rücklauf der Markierung ausdrücklich als Animation, nicht als Backtracking des Suchalgorithmus. Tausch ändert nur Werte, keine Kindverbindungen oder Höhen. Bei Treffer wird zusätzlich die Ordnung des ganzen Baums geprüft. |
| 3 Baumzuordnung | Pseudocode absichtlich ausgeblendet. Bewertung nach allen fünf Zuordnungen. |
| 4 Balancefaktoren | Pseudocode wie bisher ausgeblendet. Vorhandene Berechnungsdefinitionen: Höhe(LEER)=0, Höhe=1+max, BF=rechts−links, AVL-Bedingung an jedem Knoten. Speicherung und Bewertung der Rechnung sind getrennt. |
| 5.1 Einfügen | Manueller Einfügepfad mit denselben Vergleichsregeln wie 1.3. Anschließend wird die Katze am tatsächlich gewählten freien Platz verbunden, nicht automatisch am richtigen Platz. |
| 5.2 Folgen des Einfügens | Neue Kindverbindung, Aktualisierung von Höhen/BF, tatsächliche Markierungen. Bestätigen prüft sofort, ohne die Markierungen vorher zu korrigieren. |
| 5.3 Extremfälle | Gleiche Operation; unausgeglichene Knoten gehören in die spätere Aufgabenbewertung, nicht in eine automatische Rotation. |
| 6.1 Blatt löschen | Tatsächlich ausgewählte Katze entfernen; beim Wurzelblatt wird Wurzel=LEER gesetzt. Transportboxwert entspricht der entfernten Katze. |
| 6.2 Ein Kind | Lücke bleibt bis zur Spielerauswahl erhalten. Beim Nachrücken werden die konkret veränderten Verweise angezeigt; bestehende Unterbäume bleiben erhalten. |
| 6.3 Zwei Kinder | Keine erfundene automatische Nachfolgersuche: Der Spieler wählt selbst. Der Code protokolliert die tatsächlich ausgeführte Entnahme und die daraus resultierenden Verbindungen. Das gilt auch bei falscher Auswahl. Das rechte Kind eines entnommenen Nachfolgers bleibt erhalten. |
| 7 Linksrotation | Rechtes Kind steigt auf; alter Elternplatz oder Wurzel wird korrekt ersetzt. Innerer Ast wird gegebenenfalls abgetrennt und auf die Ablage gelegt. Höhen/BF aktualisieren sich bereits nach der Teiloperation. Manuelles Einsetzen ist eine eigene Aktion. |
| 8 Rechtsrotation | Spiegelbild von Level 7, einschließlich linkem/rechtem Elternverweis bei Rotation eines inneren Knotens. |
| 9 Links-Rechts-Rotation | Zwei eigenständige tatsächliche Rotationen. Erste Rotation kann innerhalb des linken Teilbaums stattfinden; der Elternverweis wird ausdrücklich aktualisiert. Zwischenzeitliche Ablage und manuelles Einsetzen werden separat protokolliert. |
| 10 Rechts-Links-Rotation | Spiegelbild von Level 9. Die ausgeführte Richtung wird aus dem Rotationsplan übernommen, nicht aus einer angenommenen Musterlösung. |
| 11 Chaosbaum | Kombination aus tatsächlichen Rotationen, Ablageoperationen, automatischer Suche und Wertetausch. Ein ausgeglichener Baum ist nicht automatisch ein Suchbaum. Gesamtbewertung berücksichtigt beide Aufgabenteile. |
| 12 Werkstatt | Freie Platzwahl, Ersatzkatze im Korb, Herausnehmen mit Kindern auf der Ablage, beliebige erlaubte Rotation, Ast einsetzen, Wertetausch und automatische Suche. LEER-Suche liefert keinen Treffer. „Prüfen“ verlangt zusätzlich zur Suchbaumordnung und AVL-Balance einen nichtleeren Baum und eine leere Ablage; ein Abschluss benötigt einen Änderungsverlauf. Kein erfundener persistenter Transportbox-Inhalt. |

## Wiederholbare Prüfung

`node scripts/check-pseudocode.cjs`

Der Test führt die angezeigten Zeigerzuweisungen aus und vergleicht den Ergebnisbaum und den Ablageast mit den tatsächlichen Spielfunktionen. Er verwendet 100 generierte Aufgabensätze und prüft auch andere als die korrekten auswählbaren Nachrücker.

- 5.700 Links-/Rechtsrotationen, einschließlich innerer Drehpunkte und vorhandener innerer Teilbäume.
- 10.094 Strukturänderungen, einschließlich Einfügen, Löschen, Nachrücken und Herausnehmen in der Werkstatt.
- 3.500 manuelle und automatische Suchvergleichsfälle.
- TypeScript und ESLint für die betroffenen Dateien.
- Browserkontrollen: manuelle Suche, Sackgasse mit Animation, Einfügen mit falscher Platzwahl und späterer Bewertung, alle drei Löschfälle, vier Rotationsarten, Chaos-Rotation, Werkstatt-Einfügen/Korbwechsel und Abschlussprüfung.

Die Modelltests prüfen die angezeigten Kernoperationen; sie sind keine Behauptung, dass jeder mögliche Ablauf mit jeder Fenstergröße manuell durchgespielt wurde.
