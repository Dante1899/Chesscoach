# Schachcoach

Schach gegen den Computer mit Live-Coaching auf Deutsch und Englisch, für macOS, iPadOS und iOS.
Links steht das Brett, rechts erklärt der Coach jeden Zug des Computers, bewertet die eigenen
Züge und zeigt den Plan der gewählten Eröffnung.

*English:* Schachcoach is a chess trainer for macOS, iPadOS and iOS. The board is on the left, a
live coach on the right explains every computer move, judges your moves and shows the plan of the
opening you chose. The whole app is available in German and English (Settings → Language); this
document is written in German.

## Was die App kann

- **Zweigeteiltes Fenster**: Brett links, Coaching rechts. Die Trennlinie lässt sich verschieben,
  auf dem iPhone liegen beide Bereiche untereinander.
- **18 voreinstellbare Strategien** aus bekannten Eröffnungen, jeweils mit Grundidee, typischen
  Plänen, Warnhinweisen und einem kommentierten Zugbaum:
  - mit Weiß: Italienisch, Spanisch, Schottisch, Damengambit, Londoner System, Englisch
  - Gambits mit Weiß: Schottisches Gambit, Königsgambit, Evans-Gambit (ein Gambit opfert in der
    Eröffnung Material, meist einen Bauern, für schnellere Entwicklung und Angriff)
  - mit Schwarz: Offenes Spiel (1…e5), Sizilianisch, Französisch, Caro-Kann, Skandinavisch,
    Abgelehntes Damengambit, Slawisch, Königsindisch, Nimzo-Indisch
  - dazu „Freies Spiel“ ohne Vorgabe
- **Coaching als Reaktion auf jeden Computerzug**: Was bezweckt der Zug, welche Variante ist
  entstanden, was droht, welche Figur hängt.
- **Dein Plan**: empfohlener Zug mit Begründung, Alternativen und Pfeil auf dem Brett.
- **Plan aus der Stellung**: Nach der Eröffnung nennt der Coach bis zu drei konkrete Planschritte
  (z. B. „e-Linie besetzen“, „Minoritätsangriff“, „Freibauer vorrücken“) und ein Stellungsbild mit
  Stärken und Schwächen – Bauernstruktur, Königssicherheit, offene Linien, Vorposten, Läuferpaar.
  Antippen markiert die gemeinten Felder. Zugvorschläge sagen, zu welchem Planschritt sie passen.
- **Chancen und Grundsätze**: Lässt der Computer etwas zu, weist der Coach darauf hin. Verstöße
  gegen Eröffnungsgrundsätze (Dame zu früh, dieselbe Figur zweimal, Rochade verschleppt) benennt er
  auch dann, wenn der Zug rechnerisch spielbar ist.
- **Vorausdenken**: Die nächsten Züge der Theorie oder der berechneten Hauptvariante lassen sich
  auf dem Brett durchspielen, samt den möglichen Antworten des Gegners.
- **Urteil über jeden eigenen Zug**: Buchzug, bester Zug, gut, ungenau, Fehler, grober Fehler,
  mit Widerlegung und besserem Zug. Fehler lassen sich zurücknehmen und neu versuchen.
- **Vier Coaching-Modi**: Begleiten (alles sofort), Fordern (erst die Idee, Zug auf Wunsch),
  Vorschlagen (siehe nächster Punkt), Nur Fehler.
- **Modus „Vorschlagen“**: Du ziehst zuerst selbst einen Zug als Vorschlag. Der Coach prüft ihn,
  bevor er gilt: Er bestätigt ihn oder nennt eine Alternative mit Begründung und zeigt beide Züge
  als Pfeile auf dem Brett. Danach entscheidest du – eigenen Zug spielen, die Alternative nehmen
  oder neu überlegen.
- **Sechs Spielstärken** des Computers und einstellbare Eröffnungstreue (bleibt im Buch oder
  weicht ab). Bei „Bleibt in der Theorie“ kommt die gewählte Eröffnung immer aufs Brett; erst
  danach wählt der Computer auch Nebenvarianten (als „Nebenvariante“ gekennzeichnet).
- **Erkennt die gespielte Eröffnung**: Der Coach richtet sich nach der Stellung, nicht nur nach
  der Auswahl. Wer mit eingestellter Italienischer Partie 3. d4 spielt, bekommt ab da die Theorie
  der Schottischen Partie (Hinweis „Eröffnung erkannt“); 4. Lc4 führt weiter ins Schottische
  Gambit. Zurücknehmen stellt die gewählte Strategie wieder her. Stellungen, die nur aus den
  Büchern der Gegenseite bekannt sind, beantwortet der Computer mit deren Theorie.
- **Rückblick** nach der Partie: Genauigkeit, Schlüsselmomente, Lernpunkte, Mitschrift, PGN
  und der Verlauf der Stellungsbewertung als Kurve (antippen springt zur Stellung).
- **Training – Eröffnung üben**: Du spielst die Züge einer Eröffnung aus dem Gedächtnis, der
  Computer antwortet nach Buch (nur die Hauptvariante oder mit Abweichungen). Nach einem
  Fehlversuch gibt es einen Hinweis, nach dem zweiten zeigt der Coach den Zug. Am Ende steht,
  welche Züge noch nicht sitzen; von der erreichten Stellung aus lässt sich weiterspielen.
- **Training – Aus Fehlern lernen**: Fehler und grobe Fehler aus den eigenen Partien landen
  automatisch in einer Sammlung. Im Fehlertraining kommt die Stellung wieder, gesucht ist der
  bessere Zug. Gelöste Aufgaben werden nach 1, 4 und 12 Tagen wiederholt (verteiltes
  Wiederholen) und gelten nach vier richtigen Lösungen in Folge als gelernt.
- **Fortschritt**: Bilanz, Genauigkeit im Verlauf, Fehler je Partie und je Eröffnung die
  Ergebnisse und wie viele Züge du im Schnitt in der Theorie bleibst.
- Leise Töne bei Zügen und im Training (abschaltbar).
- Helle und dunkle Darstellung, Tastaturbedienung, Bedienungshilfen (VoiceOver-Beschriftungen).
- **Zwei Sprachen: Deutsch und Englisch.** Oberfläche, Coach, Eröffnungsnamen, alle Erklärungen
  der Eröffnungsbücher und die Notation (deutsch K D T L S und 0-0, englisch K Q R B N und O-O)
  wechseln gemeinsam. Beim ersten Start richtet sich die App nach der Sprache des Geräts; umstellen
  lässt sie sich jederzeit unter „Neue Partie“ und in den Einstellungen, auch mitten in der Partie.

## Aufbau

```
web/        die App selbst (HTML, CSS, JavaScript, ohne Fremdbibliotheken)
  js/i18n.js       Sprachwahl Deutsch/Englisch
  js/chess.js      Regelwerk, Zuggenerator, Notation
  js/engine.js     Schachcomputer (Alpha-Beta-Suche) für Gegner und Analyse
  js/worker.js     Rechenkern im Hintergrund
  js/book.js       Eröffnungsbuch (liest kommentierte Zugbäume)
  js/openings-*.js die Strategien (deutsch geschrieben)
  js/book-en.js    englische Fassung der Strategien (erzeugt, siehe „Sprachen“)
  js/coach.js      der Coach: macht aus Buch und Analyse verständliche Hinweise
  js/board.js      Brettansicht
  js/app.js        Spielsteuerung und Oberfläche
native/     Xcode-Projekt, das die App als echte macOS-/iOS-App verpackt
i18n/       Übersetzungen der Eröffnungsbücher (deutsch und englisch nebeneinander), Glossar
tools/      Hilfsprogramme für die Übersetzung
tests/      automatische Prüfungen
```

Die native App ist eine schlanke SwiftUI-Hülle mit einer Web-Ansicht. Sie zeigt den Ordner `web`
aus dem App-Paket an. So gibt es genau einen Stand der Spiellogik für Mac, iPad und iPhone.

## Sprachen

Deutsch ist die Ausgangssprache. Die englischen Texte liegen an drei Stellen:

- **Oberfläche und Coach:** direkt im Code als Paar, deutsch zuerst: `t('Neue Partie', 'New game')`.
  Der Coach bildet englische Sätze mit eigenen Bausteinen, nicht Wort für Wort aus den deutschen.
- **Eröffnungsbücher:** Die Zugbäume in `web/js/openings-*.js` bleiben deutsch. Zu jedem Kommentar
  steht die englische Fassung in `i18n/en/<eröffnung>.json` (deutsch und englisch nebeneinander),
  die Namen aller Eröffnungen und Varianten in `i18n/en/names.json`. Daraus erzeugt
  `node tools/build-i18n.js` die Datei `web/js/book-en.js`, die die App lädt.
- **Menüs der Mac-App:** in `native/SchachCoach/SchachCoachApp.swift`; sie folgen der in der App
  gewählten Sprache.

Wird ein deutscher Kommentar geändert, passt seine Übersetzung nicht mehr dazu. Die App zeigt an
dieser Stelle dann den deutschen Text, und `node tests/i18n-test.js` nennt die Stelle. Ablauf für
neue oder geänderte Texte: `node tools/i18n-extract.js` (stellt die Texte zusammen), übersetzen
nach `i18n/GLOSSARY.md` und `i18n/TRANSLATING.md`, `node tools/i18n-check.js <eröffnung>` (prüft,
dass Züge und Felder mit dem Original übereinstimmen), `node tools/build-i18n.js --import`.

## Systemanforderungen

| | Mindestens | Empfohlen |
|---|---|---|
| Mac | macOS 12 (Monterey), Apple Silicon oder Intel | macOS 13 oder neuer |
| iPhone / iPad | iOS / iPadOS 16 | iPadOS 17 oder neuer für das geteilte Fenster |
| Zum Bauen | Xcode 14 auf einem Mac | aktuelles Xcode |
| Im Browser | Safari 15.4, Chrome 105, Firefox 110 | aktuelle Version |
| Speicherplatz | unter 5 MB | |
| Netzwerk | nicht erforderlich | |

Die Rechentiefe des Computers hängt von der Geschwindigkeit des Geräts ab. Die Bedenkzeit ist je
Zug begrenzt (höchstens rund 3,5 Sekunden auf der höchsten Stufe).

## Als App bauen (Mac, iPad, iPhone)

1. `native/SchachCoach.xcodeproj` in Xcode öffnen.
2. Ziel „SchachCoach“ wählen, unter *Signing & Capabilities* das eigene Team eintragen und den
   Bundle Identifier `de.beispiel.schachcoach` durch einen eigenen ersetzen.
3. Oben als Ziel „My Mac“, ein iPhone oder ein iPad (Gerät oder Simulator) wählen, dann *Run*.

Für den Mac und den Simulator genügt eine kostenlose Apple-ID. Für ein eigenes iPhone oder iPad
reicht sie ebenfalls (die App muss dann alle sieben Tage neu installiert werden); für TestFlight
und den App Store ist das Apple Developer Program nötig.

Menübefehle auf dem Mac und mit iPad-Tastatur: Neue Partie ⌘N, Zug zurück ⌘Z, Tipp ⌘T,
Brett drehen ⌘D, Strategie ⇧⌘S, Einstellungen ⌘,.

Das Projekt lässt sich mit `ruby native/generate_project.rb` neu erzeugen (benötigt das Gem
`xcodeproj`), falls Dateien hinzukommen.

**Stand der Prüfung:** Die Spiellogik und die Oberfläche in `web/` sind automatisch getestet,
auch in WebKit, der Browser-Technik von Safari und der Web-Ansicht der App (siehe unten). Die
Swift-Hülle und das Xcode-Projekt wurden ohne Mac erstellt und von mir nicht selbst übersetzt.

**Wenn das Fenster leer bleibt:** Die App zeigt nach wenigen Sekunden eine Meldung mit dem Grund
an, statt leer zu bleiben. Bitte diesen Text weitergeben. In der Debug-Fassung lässt sich die
Oberfläche außerdem mit Safari untersuchen (Safari → Entwickler → Name des Geräts → Schachcoach).
Nach dem Austausch von Dateien in Xcode einmal *Product → Clean Build Folder* wählen.

## Im Browser starten

```
python3 -m http.server 8765 --directory web
```

Danach `http://localhost:8765` öffnen. Die Datei `web/index.html` lässt sich auch direkt öffnen;
dann rechnet der Computer im Hauptfenster statt im Hintergrund und etwas kürzer.

## Sicherheit und Datenschutz

- **Keine Netzwerkzugriffe.** Die App lädt nichts nach und sendet nichts. Schriften, Figuren und
  Skripte liegen im App-Paket.
- **Keine Konten, keine Werbung, kein Tracking, keine Analysedienste.** Die Datenschutzangabe
  (`PrivacyInfo.xcprivacy`) erklärt entsprechend: keine erhobenen Daten.
- **Lokale Daten:** Spielstand, Einstellungen und Lernstand (Partiearchiv mit Kennzahlen,
  Fehlersammlung, Übungsergebnisse) liegen nur im lokalen Speicher der App und lassen sich in
  den Einstellungen löschen. Gespeicherte Daten werden beim Laden geprüft; die
  Notation wird aus der Zugliste neu berechnet.
- **macOS-Sandbox** ohne Datei- oder Geräteberechtigungen, Hardened Runtime aktiv. Einzige
  Berechtigung ist „Outgoing Connections (Client)“: Die Web-Ansicht des Systems (WKWebView) startet
  in einer Sandbox-App ohne sie nicht zuverlässig, auch nicht für mitgelieferte Inhalte. Die App
  nutzt sie nicht – die Regeln im nächsten Punkt verbieten der Oberfläche jede Verbindung.
  Unter iOS fordert die App keine Berechtigungen an.
- **Abgeschottete Web-Ansicht:** Inhalte kommen ausschließlich aus dem App-Paket über das eigene
  Schema `schachcoach://`. Pfade außerhalb des Ordners `web` werden abgewiesen, fremde Adressen
  nie geöffnet. Eine strenge Content Security Policy erlaubt nur eigene Dateien und verbietet
  Verbindungen (`connect-src 'none'`), eingebettete Skripte und eingebettete Stile.
- **Kein Fremdcode zur Laufzeit:** keine Bibliotheken, kein `eval`, kein `innerHTML`; Texte
  werden ausschließlich als Text eingefügt.
- **Keine Verschlüsselung im Sinne der Exportregeln** (`ITSAppUsesNonExemptEncryption = NO`).

## Tests

```
node tests/perft.js          # Zuggenerator gegen bekannte Stellungszahlen
node tests/engine-test.js    # Schachcomputer: Matts, Taktik, Selbstspiel
node tests/validate-book.js  # jeder Buchzug regelkonform und kommentiert
node tests/book-audit.js     # Faktencheck der Kommentare gegen die Stellung (Figuren, Angriffe, Fesselungen …)
node tests/book-stockfish.js # jeder Buchzug und jede Endstellung gegen Stockfish (benötigt stockfish; dauert lange)
node tests/coach-test.js     # Coach: Urteile und Warnungen
node tests/coach-test-en.js  # Coach auf Englisch: keine deutschen Reste, englische Notation
node tests/i18n-test.js      # englische Eröffnungsbücher: vollständig, aktuell, Züge und Felder wie im Original
node tests/profile-test.js   # Lernstand: Archiv, Fehlersammlung, Wiederholungsplan
node tests/e2e.js            # Durchlauf im Browser (benötigt Playwright und den Server oben)
node tests/e2e-flows.js      # weitere Abläufe: Umwandlung, Aufgeben, gespeicherte Partien, ohne Web Worker
node tests/e2e-training.js   # Training: Eröffnung üben, Fehlertraining, Fortschritt
node tests/e2e-recognize.js  # Erkennung der gespielten Eröffnung, Wechsel und Zurücknehmen
node tests/e2e-english.js    # die App auf Englisch, Umschalten der Sprache mitten in der Partie
node tests/bench-stockfish.js  # Urteilsqualität gegen Stockfish messen (benötigt stockfish; dauert Minuten)
node tests/bench-selfplay.js   # Spielstärke zweier Fassungen des Rechenkerns im Selbstspiel
node tests/webkit-check.js   # dieselbe Oberfläche in WebKit (Safari-Technik), siehe Kopf der Datei
```

Die Browser-Tests laufen in Chromium. Weil Safari und die Web-Ansicht der App auf WebKit beruhen
und sich im Layout unterscheiden können, prüft `webkit-check.js` Brett, Figuren und ein paar Züge
zusätzlich in WebKitGTK (Linux: Pakete `webkit2gtk-driver` und `xvfb`).

## Grenzen

- Der Schachcomputer ist eine eigene, kompakte Entwicklung. Er ist ein guter Trainingspartner
  und Analysehelfer für Lernende, erreicht aber nicht die Stärke von Spitzenprogrammen. In
  ruhigen Stellungen kann seine Empfehlung von der eines Großmeisterprogramms abweichen.
- Gemessen an Stockfish 16 (331 Stellungen aus den 15 Eröffnungen ohne die später ergänzten Gambits, 1263 beurteilte Züge) trifft
  der Coach bei 74 % der Züge dieselbe Urteilsklasse, liegt bei 3 % um zwei Klassen oder mehr
  daneben und hat in der Messung keinen groben Fehler übersehen. Ruhige Stellungsfehler
  (Tempoverlust, schwächende Bauernzüge) erkennt er nur etwa zur Hälfte. Die Messung lässt sich
  mit `tests/bench-stockfish.js` wiederholen; Stockfish wird nicht mitgeliefert.
- Der Coach rechnet für seine Urteile mindestens acht Halbzüge tief. Auf langsamen Geräten kann
  die Bewertung eines Zugs deshalb einige Sekunden dauern.
- Plan und Stellungsbild beruhen auf festen Regeln über Bauernstruktur, Königssicherheit und
  Figurenstellung, nicht auf Berechnung. Sie geben die Richtung an, ersetzen aber nicht das
  Nachrechnen des konkreten Zugs.
- Die Eröffnungsbäume decken Haupt- und gängige Nebenvarianten ab, nicht die gesamte Theorie.
  Verlässt eine Partie das Buch, arbeitet der Coach mit den Plänen der Eröffnung und Berechnung.
- Die Eröffnungszüge und ihre Erklärungen sind aus Schachwissen geschrieben und in drei Stufen
  geprüft: (1) Stockfish 16 über jeden der rund 3000 Buchzüge und die 326 Endstellungen aller
  Varianten, (2) die Variantennamen gegen die freie Eröffnungsliste von Lichess (`chess-openings`),
  (3) ein automatischer Faktencheck der Kommentare gegen die Stellung (`tests/book-audit.js`).
  Ergebnis der letzten Durchsicht: 319 von 326 Endstellungen sind für die Seite des Lernenden
  ausgeglichen oder besser als −0,8 Bauern. Die übrigen 7 liegen in Eröffnungen, die
  Schachprogramme grundsätzlich skeptisch sehen (Königsindisch, Skandinavisch, Königsgambit); das
  steht dort jeweils unter „Darauf musst du achten“.
- Der Faktencheck arbeitet mit Mustern („Springer f6“, „greift … an“, „fesselt“). Aussagen, die
  er nicht erfasst – etwa Pläne über mehrere Züge –, sind von Hand gelesen, aber nicht maschinell
  bewiesen. In tiefen Nebenvarianten stehen spielbare, nicht immer die meistgespielten Züge.

- **Englische Fassung:** Die rund 3000 englischen Buchtexte wurden übersetzt, vollständig gegengelesen und
  maschinell darauf geprüft, dass jeder Zug und jedes Feld mit dem deutschen Original übereinstimmt
  (`tests/i18n-test.js`). Geprüft ist damit der Inhalt, nicht jeder Stil: Einzelne Formulierungen können
  hölzern klingen. Beim Umschalten mitten in der Partie werden Buchzüge, Antworten des Computers, der
  aktuelle Plan und die Notation neu erzeugt; berechnete Urteile über frühere eigene Züge bleiben in der
  Sprache stehen, in der sie entstanden sind. Der Name der App bleibt in beiden Sprachen „Schachcoach“.

## Lizenzen der mitgelieferten Bestandteile

- Figuren „Chessnut“ von Alexis Luengas, Apache-Lizenz 2.0 (`web/img/pieces/LICENSE.txt`)
- Schriften Bricolage Grotesque und Literata, SIL Open Font License 1.1 (`web/fonts/OFL.txt`)
