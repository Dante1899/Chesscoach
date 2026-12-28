/* Schachcoach – Eröffnungen für Weiß.
 * Format: kommentierte Zugbäume (PGN mit Varianten), Kommentare in deutscher Du-Form. */
(function (root) {
  const O = root.SC_OPENINGS = root.SC_OPENINGS || [];

  O.push({
    id: 'italienisch', name: 'Italienische Partie', side: 'w', eco: 'C50–C54', level: 1,
    tags: ['Offenes Spiel', 'Schnelle Entwicklung', 'Für Einsteiger'],
    summary: 'Läufer nach c4, schnelle Rochade, dann in Ruhe das Zentrum mit c3 und d4 aufbauen.',
    idea: 'Du entwickelst Springer und Läufer auf ihre natürlichsten Felder und zielst mit dem Läufer c4 auf f7, den schwächsten Punkt bei Schwarz. Mit c3 und d3 baust du ein stabiles Zentrum und bereitest d4 für den richtigen Moment vor. Die Pläne sind leicht zu verstehen und folgen den Grundregeln der Eröffnung.',
    plans: [
      'Springerwanderung Sb1–d2–f1–g3: Von g3 aus deckt der Springer e4 und zielt auf f5 und h5.',
      'Den Vorstoß d3–d4 vorbereiten (Te1, h3, Lb3) und erst spielen, wenn alle Figuren entwickelt sind.',
      'Den Läufer rechtzeitig nach b3 zurückziehen, damit Schwarz ihn nicht mit Sa5 abtauschen kann.',
      'Am Königsflügel angreifen: Sg3–f5, Sh2–g4 und Df3 bringen Figuren vor den schwarzen König.',
      'Am Damenflügel mit a4 und b4 Raum gewinnen, wenn Schwarz im Zentrum fest steht.'
    ],
    watch: [
      'Nach 3...Sd4 nicht gierig auf e5 schlagen: Es folgt Dg5 mit Doppelangriff auf e5 und g2.',
      'Die Fesselung Lg4 gegen deinen Springer f3 ist lästig. Mit h3 nimmst du dem Läufer das Feld rechtzeitig.',
      'Nicht zu früh d4 spielen, wenn e4 noch nicht ausreichend gedeckt ist: Nach exd4 hängt sonst der e-Bauer.'
    ],
    pgn: `
1. e4 {Du besetzt das Zentrum und öffnest Diagonalen für Läufer und Dame. Von hier aus kann sich dein Königsflügel schnell entwickeln.}
e5 {Schwarz antwortet symmetrisch und beansprucht ebenfalls das Zentrum. Der Bauer e5 steht aber ungedeckt und ist ein erstes Angriffsziel.}
2. Nf3 {Der Springer entwickelt sich mit Tempo: Er greift e5 an und bringt die kurze Rochade einen Schritt näher.}
Nc6 {Schwarz deckt e5 mit einer Figur und entwickelt sich dabei. Jetzt entscheidest du, wohin dein Königsläufer geht – das legt die Eröffnung fest.}
(2... Nf6 {[Russische Verteidigung] Schwarz deckt e5 nicht, sondern greift selbst e4 an. Du darfst e5 nehmen, musst danach aber genau spielen.}
 3. Nxe5 {Du nimmst den Bauern. Schwarz bekommt ihn zwar zurück, aber du behältst einen kleinen Entwicklungsvorsprung.}
 d6 {Schwarz vertreibt zuerst deinen Springer. Sofort 3...Sxe4 wäre ein Fehler wegen De2 mit Druck auf der e-Linie.}
 4. Nf3 {Der Springer geht auf sein bestes Feld zurück. Dass jetzt e4 hängt, ist eingeplant.}
 Nxe4 {Schwarz stellt das Material wieder her und hat einen Springer im Zentrum stehen. Den kannst du mit Bauern und Figuren unter Druck setzen.}
 5. d4 {Du baust dein Zentrum auf und öffnest den Läufer c1. Der Springer e4 wird gleich zum Angriffsziel.}
 d5 {Schwarz stützt den Springer e4. Die Stellung ist fast symmetrisch, aber du bist am Zug und kannst mit Angriff auf e4 entwickeln.}
 6. Bd3 {Der Läufer entwickelt sich und greift den Springer e4 an. Danach folgt die Rochade.}
 Be7 {Schwarz entwickelt ruhig und bereitet die Rochade vor. Bring auch deinen König in Sicherheit.}
 7. O-O {König in Sicherheit, der Turm kommt zur e-Linie. Als Nächstes greifst du mit c4 oder Te1 das schwarze Zentrum an.})
(2... d6 {[Philidor-Verteidigung] Schwarz deckt e5 mit dem Bauern, sperrt damit aber seinen Läufer f8 ein. Du darfst dir mehr Raum nehmen und im Zentrum sofort zupacken.}
 3. d4 {Du greifst e5 ein zweites Mal an und öffnest die Stellung, solange Schwarz passiv steht.}
 exd4 {Schwarz gibt das Zentrum auf, um nicht unter Druck zu geraten. Du bekommst eine Figur auf d4 und freies Spiel.}
 4. Nxd4 {Der Springer steht im Zentrum stark. Du hast mehr Raum, Schwarz steht fest, aber etwas eng.}
 Nf6 {Schwarz entwickelt sich und greift e4 an. Decke den Bauern mit einem Entwicklungszug.}
 5. Nc3 {Deckt e4 und bringt die nächste Figur ins Spiel.}
 Be7 {Schwarz stellt den Läufer bescheiden auf und will rochieren. Du kannst deine Figuren auf aktive Felder stellen.}
 6. Bc4 {Der Läufer zielt auf f7, den empfindlichsten Punkt im schwarzen Lager.}
 O-O {Schwarz ist in Sicherheit. Rochiere ebenfalls und stelle danach einen Turm auf die e-Linie.}
 7. O-O {Die Entwicklung ist fast abgeschlossen. Mit Te1 und Lf4 baust du in Ruhe deinen Raumvorteil aus.})
3. Bc4 {[Italienische Partie] Der Läufer zielt auf f7, den schwächsten Punkt bei Schwarz – dort deckt nur der König. Gleichzeitig ist die Rochade vorbereitet.}
Bc5 {[Giuoco Piano] Schwarz stellt seinen Läufer ebenso aktiv auf und zielt auf f2. Überlege, wie du den Vorstoß d4 mit einem Bauern unterstützen kannst.}
(3... Nf6 {[Zweispringerspiel] Schwarz greift sofort e4 an, statt den Läufer zu entwickeln. Du musst e4 decken oder selbst scharf mit einem Angriff auf f7 antworten.}
 4. d3 {Die ruhige Antwort: e4 ist gedeckt, der Läufer c1 bekommt freie Bahn. Du erhältst die typischen italienischen Stellungen ohne Risiko.}
 (4. Ng5 {Die scharfe Alternative: Springer und Läufer greifen gemeinsam f7 an. Das zwingt Schwarz zu genauen Zügen, kostet dich aber Entwicklungszeit.}
  d5 {Schwarz sperrt die Läuferdiagonale mit einem Bauernopfer – die einzige gute Verteidigung von f7. Den Bauern kannst du nehmen.}
  5. exd5 {Du gewinnst einen Bauern und greifst den Springer c6 an.}
  Na5 {Schwarz greift deinen Läufer an, statt auf d5 zurückzuschlagen. Der Läufer sollte mit Tempo ausweichen.}
  (5... Nxd5 {Das naheliegende Zurückschlagen ist riskant: Der Springer d5 steht in der Läuferdiagonale, und f7 ist nur vom König gedeckt. Hier gibt es ein berühmtes Opfer.}
   6. Nxf7 {[Fegatello-Angriff] Das Springeropfer zieht den König ins Freie. Du gibst eine Figur, bekommst aber einen gefährlichen Angriff.}
   Kxf7 {Schwarz muss nehmen, sonst gehen Dame oder Turm verloren. Jetzt kannst du König und Springer d5 zugleich angreifen.}
   7. Qf3+ {Schach und Angriff auf den Springer d5, den auch schon dein Läufer bedroht.}
   Ke6 {Der König muss ins Zentrum, um d5 zu decken. Bring schnell weitere Figuren heran, die auf d5 drücken.}
   8. Nc3 {Die dritte Figur greift den gefesselten Springer d5 an.}
   Nb4 {Schwarz deckt d5 noch einmal und droht nebenbei Sxc2+. Steht dein König in Sicherheit, verliert die Drohung ihre Kraft.}
   9. O-O {Dein König steht sicher, der Turm kommt ins Spiel. Schlägt Schwarz auf c2, fehlt d5 ein Verteidiger.}
   c6 {Schwarz stützt d5 mit einem Bauern. Öffne das Zentrum, solange der König auf e6 steht.}
   10. d4 {Du öffnest Linien gegen den König im Zentrum. Für die geopferte Figur hast du anhaltenden Angriff.})
  6. Bb5+ {Der Läufer weicht mit Schach aus und behält so das Tempo.}
  c6 {Schwarz stellt einen Bauern dazwischen und opfert ihn für schnelle Entwicklung. Du kannst nehmen, musst danach aber den Läufer in Sicherheit bringen.}
  7. dxc6 {Du bleibst einen Bauern im Plus. Schwarz bekommt dafür offene Linien.}
  bxc6 {Der Bauer greift deinen Läufer an. Zieh ihn so zurück, dass er den Königsflügel schützt.}
  8. Be2 {Der sichere Rückzug: Der Läufer deckt den Königsflügel. Auch Ld3 wird hier gespielt.}
  h6 {Schwarz vertreibt deinen Springer. Er muss zurück, aber dein Mehrbauer bleibt.}
  9. Nf3 {Zurück auf das natürliche Feld. Schwarz hat die Initiative, du hast das Material.}
  e4 {Schwarz jagt den Springer weiter und gewinnt Raum. Für den Springer gibt es ein gutes Zentralfeld.}
  10. Ne5 {Der Springer steht im Zentrum aktiv. Du willst d4 spielen, rochieren und den Mehrbauern behalten.})
 4... Bc5 {Schwarz entwickelt nun doch den Läufer nach c5. Damit bist du in denselben Stellungen wie in der Hauptvariante und kannst dein Bauernzentrum vorbereiten.}
 (4... Be7 {Schwarz stellt den Läufer zurückhaltend auf und will schnell rochieren. Du hast freie Hand für deinen Aufbau.}
  5. O-O {König in Sicherheit. Danach folgen Te1 und c3.}
  O-O {Beide Seiten haben rochiert. Stelle jetzt den Turm hinter deinen e-Bauern.}
  6. Re1 {Der Turm deckt e4 und macht das Feld f1 frei.}
  d6 {Schwarz festigt e5 und öffnet seinen Läufer c8. Sichere deinem Läufer ein Rückzugsfeld und bereite d4 vor.}
  7. c3 {Bereitet d4 vor und gibt dem Läufer c4 über b3 den Weg nach c2 frei.})
 (4... h6 {Schwarz verhindert Sg5 und spielt abwartend. Du entwickelst dich einfach weiter.}
  5. O-O {Rochade zuerst. Dein Aufbau mit c3 und Te1 bleibt derselbe.}
  d6 {Schwarz deckt e5 und öffnet den Läufer c8. Bereite nun den Vorstoß im Zentrum vor.}
  6. c3 {Der Bauer stützt d4 und gibt dem Läufer das Feld c2.})
 5. c3 {Mit Zugumstellung bist du in der Hauptvariante: c3 bereitet d4 vor und sichert dem Läufer den Rückzug.})
(3... Be7 {[Ungarische Verteidigung] Schwarz stellt den Läufer bescheiden auf und vermeidet alle Angriffe auf f7. Du darfst dafür das Zentrum besetzen.}
 4. d4 {Du nimmst dir Raum. Schwarz steht fest, aber passiv.}
 d6 {Schwarz hält e5 und bleibt kompakt. Entwickle weiter und halte die Spannung im Zentrum.}
 (4... exd4 {Schwarz tauscht im Zentrum. Du bekommst einen starken Zentrumsspringer.}
  5. Nxd4 {Der Springer steht zentral, und e4 gibt dir Raumvorteil.}
  Nf6 {Schwarz greift e4 an. Decke ihn mit einem Entwicklungszug.}
  6. Nc3 {Deckt e4 und bringt den zweiten Springer ins Spiel.}
  O-O {Schwarz hat rochiert. Zieh nach.}
  7. O-O {Du stehst freier. Te1 und Lf4 sind die nächsten Züge.})
 5. Nc3 {Der Springer verstärkt das Zentrum. Du hast keine Eile, auf e5 zu schlagen.}
 Nf6 {Schwarz entwickelt und drückt auf e4. Ein kleiner Bauernzug nimmt seinem Läufer c8 das Feld g4.}
 6. h3 {Verhindert Lg4, das deinen Springer f3 fesseln und d4 schwächen würde.}
 O-O {Schwarz hat seine Entwicklung fast beendet. Rochiere nun auch.}
 7. O-O {Du hast mehr Raum und bequeme Entwicklung. Te1 und Le3 folgen.})
(3... Nd4 {[Blackburne-Falle] Achtung, eine Falle: Schwarz lässt e5 scheinbar ungedeckt. Nimmst du mit dem Springer auf e5, folgt Dg5 mit Doppelangriff auf e5 und g2. Tausche lieber den Springer.}
 4. Nxd4 {Der einfachste Weg: Du tauschst den vorgepreschten Springer und behältst den Entwicklungsvorsprung.}
 exd4 {Schwarz hat zwei Züge mit dem Springer verbraucht und nun einen Bauern auf d4 stehen. Den kannst du angreifen.}
 5. c3 {Du greifst d4 an und willst das Zentrum mit Tempo aufbauen.}
 dxc3 {Schwarz nimmt und hilft dir bei der Entwicklung. Schlage mit einer Figur zurück.}
 6. Nxc3 {Du hast zwei Figuren entwickelt, Schwarz noch keine. Das ist ein klarer Vorsprung.}
 d6 {Schwarz öffnet seinen Läufer und hält dich von e5 ab. Besetze das Zentrum.}
 7. d4 {Volles Zentrum, freie Läufer, Entwicklungsvorsprung: Rochiere und greife an.})
4. c3 {Der Bauer bereitet d4 vor und gibt deinem Läufer später ein Rückzugsfeld auf c2. Nachteil: Der Springer b1 kann nicht mehr nach c3.}
Nf6 {Schwarz nutzt die Zeit und greift e4 an. Du musst den Bauern decken oder im Zentrum sofort vorstoßen.}
(4... Qe7 {Schwarz deckt e5 mit der Dame, um nach d4 nicht tauschen zu müssen. Du kannst trotzdem im Zentrum vorgehen.}
 5. d4 {Du greifst Läufer und e5 an. Schwarz kann nicht gut tauschen.}
 Bb6 {Schwarz weicht aus und hält e5. Dein Zentrum steht; bring den König in Sicherheit.}
 6. O-O {Rochade. Dein Zentrum d4/e4 gibt dir Raumvorteil.}
 d6 {Schwarz stützt e5 und öffnet den Läufer c8, der nach g4 möchte. Das lässt sich verhindern.}
 7. h3 {Nimmt dem Läufer das Feld g4, damit dein Springer f3 das Zentrum weiter decken kann.}
 Nf6 {Schwarz greift e4 an. Decke ihn mit dem Turm.}
 8. Re1 {Der Turm deckt e4 und steht der schwarzen Dame gegenüber.})
(4... d6 {Schwarz deckt e5 und öffnet den Läufer c8, lässt dir aber freie Hand im Zentrum.}
 5. d4 {Du greifst den Läufer c5 an und besetzt das Zentrum mit Tempo.}
 exd4 {Schwarz tauscht, bevor er den Läufer zieht. Schlägst du mit dem Bauern zurück, steht dein Zentrum.}
 6. cxd4 {Jetzt stehen zwei Bauern nebeneinander im Zentrum, und der Läufer c5 ist wieder angegriffen.}
 Bb6 {Der Läufer zieht sich zurück und drückt weiter auf d4. Das Feld c3 ist für deinen Springer wieder frei.}
 7. Nc3 {Der Springer deckt e4 und kontrolliert d5.}
 Nf6 {Schwarz entwickelt und droht bald Lg4 mit Druck auf d4. Dem beugst du vor.}
 8. h3 {Verhindert Lg4. Dein Zentrum bleibt gut gedeckt, danach rochierst du.})
5. d3 {Die moderne, ruhige Behandlung: e4 ist gedeckt, und du bereitest d4 erst nach vollständiger Entwicklung vor.}
(5. d4 {Die klassische Alternative: Du besetzt sofort das Zentrum. Die Stellung öffnet sich schnell und wird taktischer als nach d3.}
 exd4 {Schwarz muss tauschen, sonst verliert er e5. Schlage mit dem c-Bauern zurück.}
 6. cxd4 {Dein Zentrum steht und greift den Läufer c5 an.}
 Bb4+ {Schwarz weicht mit Schach aus und gewinnt Zeit für den Angriff auf e4. Stelle eine Figur dazwischen.}
 7. Bd2 {Die sichere Antwort: Du bietest den Läufertausch an und deckst alles.}
 Bxd2+ {Schwarz tauscht deinen Läufer. Nimm so zurück, dass e4 gedeckt bleibt.}
 8. Nbxd2 {Der Springer entwickelt sich beim Zurückschlagen und deckt e4.}
 d5 {Schwarz greift dein Zentrum an, bevor du rochieren kannst. Nach dem Tausch bleibt dir ein einzelner d-Bauer, aber aktive Figuren.}
 9. exd5 {Du tauschst und öffnest die e-Linie gegen den noch unrochierten König.}
 Nxd5 {Der Springer steht auf d5 stark und blockiert deinen Bauern. Setze ihn mit der Dame unter Druck.}
 10. Qb3 {Die Dame greift d5 und b7 an und zwingt Schwarz zu einem Verteidigungszug.}
 Nce7 {Schwarz deckt d5 ein weiteres Mal. Rochiere und stelle die Türme auf die offenen Linien.}
 11. O-O {König in Sicherheit. Dein vereinzelter d-Bauer wird durch aktive Figuren aufgewogen.}
 O-O {Schwarz ist ebenfalls sicher. Besetze nun die offene e-Linie.}
 12. Rfe1 {Der Turm übernimmt die e-Linie. Mit Se4 oder Se5 folgt aktives Figurenspiel.})
5... d6 {Schwarz deckt e5 und öffnet den Läufer c8. Beide Seiten bauen sich langsam auf; bring zuerst deinen König in Sicherheit.}
(5... O-O {Schwarz rochiert zuerst und hält sich den Vorstoß d5 in einem Zug offen. Rochiere ebenfalls.}
 6. O-O {Dein König ist sicher. Je nach schwarzem Zug folgt Te1.}
 d5 {Schwarz öffnet das Zentrum sofort. Nach dem Tausch steht ein Springer auf d5, und der Bauer e5 wird zur Zielscheibe.}
 (6... d6 {Schwarz wählt den ruhigen Aufbau. Damit entsteht die Hauptvariante.}
  7. Re1 {Der Turm deckt e4 und gibt f1 für den Springer frei.})
 7. exd5 {Du tauschst und öffnest die e-Linie für deinen Turm.}
 Nxd5 {Der Springer steht zentral, aber e5 hat jetzt nur noch den Springer c6 als Schutz. Übe Druck auf der e-Linie aus.}
 8. Re1 {Der Turm greift e5 an. Schwarz muss den Bauern decken.}
 Bg4 {Schwarz fesselt deinen Springer f3, damit der Druck auf e5 nachlässt. Befrage den Läufer.}
 9. h3 {Der Läufer muss sich entscheiden: tauschen oder zurück.}
 Bh5 {Schwarz hält die Fesselung aufrecht. Entwickle deinen Damenspringer, er löst die Fesselung später auf.}
 10. Nbd2 {Der Springer will nach e4 oder über f1 nach g3 und verstärkt f3.})
(5... a6 {Schwarz schafft seinem Läufer ein Rückzugsfeld auf a7. Du setzt deinen Aufbau unbeirrt fort.}
 6. O-O {Rochade. Danach folgen Te1 und Lb3.}
 Ba7 {Der Läufer steht dort außer Reichweite von d4 und b4. Mach mit deinem Aufbau weiter.}
 7. Re1 {Der Turm deckt e4 und macht f1 für den Springer frei.}
 d6 {Schwarz festigt e5. Dein Läufer c4 kann vorsorglich einem Abtausch durch Sa5 ausweichen.}
 8. Bb3 {Der Läufer weicht Sa5 aus und bleibt auf der Diagonale nach f7.}
 O-O {Schwarz hat rochiert. Jetzt steht die Stellung der Hauptvariante auf dem Brett.}
 9. h3 {Nimmt Springer und Läufer das Feld g4 und bereitet Sbd2–f1–g3 vor.})
6. O-O {König in Sicherheit, der Turm ist auf dem Weg zur e-Linie.}
O-O {Auch Schwarz hat rochiert. Jetzt beginnt das langsame Manövrieren: Stelle zuerst den Turm hinter deinen e-Bauern.}
7. Re1 {Der Turm deckt e4 und räumt f1 für den Springer, der über d2 und f1 nach g3 wandern soll.}
a6 {Schwarz verschafft seinem Läufer das Rückzugsfeld a7 und droht irgendwann Sa5, um deinen Läufer abzutauschen. Dem kannst du zuvorkommen.}
8. Bb3 {Der Läufer weicht vorsorglich aus und bleibt auf der starken Diagonale a2–g8.}
Ba7 {Der Läufer zieht sich in Sicherheit zurück. Nimm den schwarzen Figuren nun das Feld g4.}
9. h3 {Verhindert Lg4 und Sg4. Dein Springer f3 kann das Zentrum ungestört decken.}
h6 {Schwarz macht dasselbe und verhindert Lg5. Jetzt beginnt dein Springermanöver.}
10. Nbd2 {Erster Schritt der Springerwanderung d2–f1–g3. Von g3 aus zielt er auf f5 und h5.}
Re8 {Schwarz stellt den Turm auf die e-Linie und plant Le6. Setze dein Manöver fort.}
11. Nf1 {Zweiter Schritt. Der Springer gibt den Läufer c1 wieder frei.}
Be6 {Schwarz bietet den Tausch der weißfeldrigen Läufer an, um den Druck auf f7 loszuwerden. Du kannst das zulassen und zuerst dein Manöver beenden.}
12. Ng3 {Der Springer ist am Ziel und deckt e4 zusätzlich. Tauscht Schwarz auf b3, schlägst du mit der Dame.}
Bxb3 {Schwarz tauscht die Läufer. Schlägst du mit der Dame zurück, greift sie zugleich b7 an.}
13. Qxb3 {Die Dame steht aktiv und greift b7 an. Auch axb3 mit offener a-Linie ist gut.}
Qd7 {Schwarz deckt b7 und verbindet die Türme. Entwickle deine letzte Figur.}
14. Be3 {Der Läufer stellt sich dem starken Läufer a7 entgegen. Danach kannst du mit d4 im Zentrum vorgehen.}
`
  });

  // Antworten auf 2...Sf6 und 2...d6, die in mehreren e4-Eröffnungen gleich behandelt werden
  const E4_RUSSISCH = `
(2... Nf6 {[Russische Verteidigung] Schwarz deckt e5 nicht, sondern greift selbst e4 an. Du darfst e5 nehmen, musst danach aber genau spielen.}
 3. Nxe5 {Du nimmst den Bauern. Schwarz bekommt ihn zwar zurück, aber du behältst einen kleinen Entwicklungsvorsprung.}
 d6 {Schwarz vertreibt zuerst deinen Springer. Sofort 3...Sxe4 wäre ein Fehler wegen De2 mit Druck auf der e-Linie.}
 4. Nf3 {Der Springer geht auf sein bestes Feld zurück. Dass jetzt e4 hängt, ist eingeplant.}
 Nxe4 {Schwarz stellt das Material wieder her und hat einen Springer im Zentrum stehen. Den kannst du mit Bauern und Figuren unter Druck setzen.}
 5. d4 {Du baust dein Zentrum auf und öffnest den Läufer c1. Der Springer e4 wird gleich zum Angriffsziel.}
 d5 {Schwarz stützt den Springer e4. Du bist am Zug und kannst mit Angriff auf e4 entwickeln.}
 6. Bd3 {Der Läufer entwickelt sich und greift den Springer e4 an. Danach folgt die Rochade.}
 Be7 {Schwarz entwickelt ruhig und bereitet die Rochade vor. Bring auch deinen König in Sicherheit.}
 7. O-O {König in Sicherheit, der Turm kommt zur e-Linie. Als Nächstes greifst du mit c4 oder Te1 das schwarze Zentrum an.})`;
  const E4_PHILIDOR = `
(2... d6 {[Philidor-Verteidigung] Schwarz deckt e5 mit dem Bauern, sperrt damit aber seinen Läufer f8 ein. Du darfst dir im Zentrum sofort mehr Raum nehmen.}
 3. d4 {Du greifst e5 ein zweites Mal an und öffnest die Stellung, solange Schwarz passiv steht.}
 exd4 {Schwarz gibt das Zentrum auf, um nicht unter Druck zu geraten. Du bekommst eine Figur auf d4 und freies Spiel.}
 4. Nxd4 {Der Springer steht im Zentrum stark. Du hast mehr Raum, Schwarz steht fest, aber etwas eng.}
 Nf6 {Schwarz entwickelt sich und greift e4 an. Decke den Bauern mit einem Entwicklungszug.}
 5. Nc3 {Deckt e4 und bringt die nächste Figur ins Spiel.}
 Be7 {Schwarz stellt den Läufer bescheiden auf und will rochieren. Du kannst deine Figuren auf aktive Felder stellen.}
 6. Bc4 {Der Läufer zielt auf f7, den empfindlichsten Punkt im schwarzen Lager.}
 O-O {Schwarz ist in Sicherheit. Rochiere ebenfalls.}
 7. O-O {Die Entwicklung ist fast abgeschlossen. Mit Te1 und Lf4 baust du in Ruhe deinen Raumvorteil aus.})`;

  O.push({
    id: 'spanisch', name: 'Spanische Partie', side: 'w', eco: 'C60–C99', level: 2,
    tags: ['Offenes Spiel', 'Langfristiger Druck', 'Klassiker'],
    summary: 'Läufer nach b5, Druck auf e5, dann mit c3 und d4 geduldig das Zentrum erobern.',
    idea: 'Der Läufer b5 setzt den Springer c6 unter Druck, der e5 deckt. Du gewinnst damit nichts sofort, zwingst Schwarz aber zu Zugeständnissen. Mit Rochade, Te1, c3 und h3 bereitest du d4 gründlich vor und behältst lange einen kleinen, zähen Vorteil.',
    plans: [
      'Das Zentrum mit c3 und d4 aufbauen, nachdem e4 durch Te1 gedeckt und Lg4 durch h3 verhindert ist.',
      'Springerwanderung Sb1–d2–f1–g3 (oder e3) zum Königsflügel, danach Angriff mit Sf5 oder Sh2–g4.',
      'Den „spanischen Läufer“ erhalten: Er weicht über a4 und b3 nach c2 aus und zielt später auf h7.',
      'Am Damenflügel mit a4 den Bauern b5 angreifen und die a-Linie für den Turm öffnen.',
      'Im passenden Moment mit d5 das Zentrum schließen und danach am Flügel spielen.'
    ],
    watch: [
      'Nach 3...a6 gewinnt Lxc6 nebst Sxe5 keinen Bauern: Dd4 holt ihn sofort zurück.',
      'Ohne h3 ist die Fesselung Lg4 unangenehm, weil dein Springer f3 das Feld d4 decken muss.',
      'Nach 7...0-0 erlaubt 8. c3 das Marshall-Gambit d5. Wer das vermeiden will, spielt 8. h3 oder 8. a4.'
    ],
    pgn: `
1. e4 {Du besetzt das Zentrum und öffnest Diagonalen für Läufer und Dame.}
e5 {Schwarz antwortet symmetrisch. Der Bauer e5 ist ungedeckt und wird dein erstes Angriffsziel.}
2. Nf3 {Der Springer entwickelt sich mit Angriff auf e5.}
Nc6 {Schwarz deckt e5 mit dem Springer. Dieser Springer ist jetzt der wichtigste Verteidiger – überlege, wie du ihn unter Druck setzt.}
${E4_RUSSISCH}
${E4_PHILIDOR}
3. Bb5 {[Spanische Partie] Der Läufer greift den Springer c6 an, der e5 deckt. Noch droht nichts, aber Schwarz muss auf Dauer mit Druck auf sein Zentrum leben.}
a6 {[Morphy-Verteidigung] Schwarz fragt den Läufer sofort: tauschen oder zurückziehen? Den Bauern e5 gewinnst du noch nicht, denn nach Lxc6 dxc6 Sxe5 holt ihn Dd4 zurück.}
(3... Nf6 {[Berliner Verteidigung] Schwarz greift sofort e4 an und verzichtet auf a6. Du kannst ruhig decken oder rochieren und den Bauern anbieten.}
 4. d3 {Die ruhige Lösung: e4 ist gedeckt, und du behältst alle Figuren für ein langes Mittelspiel.}
 (4. O-O {Die Hauptvariante der Theorie: Du lässt e4 schlagen und landest in einem damenlosen Endspiel mit kleinem Vorteil.}
  Nxe4 {Schwarz nimmt. Öffne das Zentrum, um den Bauern zurückzuholen.}
  5. d4 {Es droht Te1 mit Fesselung. Schwarz muss den Springer in Sicherheit bringen.}
  Nd6 {Der Springer zieht sich mit Angriff auf deinen Läufer zurück. Tausche auf c6.}
  6. Bxc6 {Du gibst den Läufer, weil du gleich den Bauern e5 zurückbekommst.}
  dxc6 {Schwarz öffnet die d-Linie. Jetzt kannst du e5 nehmen.}
  7. dxe5 {Der Bauer greift den Springer an; die Damen stehen sich gegenüber.}
  Nf5 {Der Springer weicht aus. Ein Damentausch nimmt Schwarz das Rochaderecht.}
  8. Qxd8+ {Schwarz muss mit dem König zurückschlagen.}
  Kxd8 {[Berliner Endspiel] Schwarz hat das Läuferpaar, aber den König in der Mitte und einen Doppelbauern. Entwickle dich zügig.}
  9. Nc3 {Du entwickelst und willst mit Td1+ sowie h3 und g4 deine Bauernmehrheit am Königsflügel nutzen.})
 4... Bc5 {Schwarz entwickelt den Läufer aktiv. Bereite mit einem Bauernzug das Zentrum vor.}
 (4... d6 {Schwarz deckt e5 und baut sich fest auf. Bring den König in Sicherheit.}
  5. O-O {Rochade. Danach folgen c3 und Te1.}
  Be7 {Schwarz bereitet die Rochade vor. Sichere deinem Läufer den Rückzug.}
  6. c3 {Gibt dem Läufer über a4 das Feld c2 und bereitet d4 vor.}
  O-O {Beide Könige sind sicher. Stelle den Turm auf die e-Linie.}
  7. Re1 {Der bekannte spanische Aufbau: Als Nächstes kommt Sbd2–f1–g3.})
 5. c3 {Bereitet d4 vor und nimmt dem Springer c6 das Feld d4.}
 O-O {Schwarz rochiert. Zieh nach.}
 6. O-O {Dein König ist sicher, und der Druck auf e5 wächst.}
 d6 {Schwarz deckt e5. Entwickle den Damenspringer.}
 7. Nbd2 {Der Springer geht über c4 oder f1 weiter. Die Stellung ähnelt der Italienischen Partie.})
(3... Bc5 {[Klassische Verteidigung] Schwarz entwickelt den Läufer aktiv nach c5. Du kannst mit Tempo ein Bauernzentrum aufbauen.}
 4. c3 {Bereitet d4 vor, das den Läufer angreifen wird.}
 Nf6 {Schwarz greift e4 an. Du darfst trotzdem rochieren.}
 5. O-O {Schlägt Schwarz auf e4, bekommst du den Bauern über die e-Linie zurück.}
 O-O {Schwarz rochiert. Jetzt ist dein Zentrumsvorstoß an der Reihe.}
 6. d4 {Du greifst den Läufer und e5 zugleich an.}
 Bb6 {Der Läufer weicht aus, Schwarz hält e5. Stütze dein Zentrum.}
 7. Re1 {Der Turm deckt e4, damit du dich ganz dem Druck auf e5 widmen kannst.}
 d6 {Schwarz deckt e5. Verhindere die Fesselung deines Springers.}
 8. h3 {Verhindert Lg4. Du hast ein starkes Zentrum und bequeme Entwicklung.})
(3... d6 {[Steinitz-Verteidigung] Schwarz deckt e5 mit dem Bauern, lässt damit aber seinen Springer c6 gefesselt. Greif im Zentrum sofort an.}
 4. d4 {Du erhöhst den Druck auf e5 und den gefesselten Springer.}
 Bd7 {Schwarz hebt die Fesselung auf. Entwickle weiter.}
 5. Nc3 {Der Springer deckt e4 und kontrolliert d5.}
 Nf6 {Schwarz greift e4 an und will rochieren. Bring deinen König in Sicherheit.}
 6. O-O {Rochade. Der Turm kommt gleich nach e1.}
 Be7 {Schwarz ist bereit zu rochieren. Verstärke zuerst e4.}
 7. Re1 {Jetzt droht Lxc6 nebst dxe5 mit Bauerngewinn. Schwarz muss im Zentrum tauschen.}
 exd4 {Schwarz gibt das Zentrum auf, um keinen Bauern zu verlieren. Nimm mit dem Springer zurück.}
 8. Nxd4 {Du hast mehr Raum und freies Figurenspiel.}
 O-O {Schwarz hat rochiert. Erhalte dir den Läufer.}
 9. Bf1 {Der Läufer weicht dem Abtausch aus und deckt den Königsflügel. Du stehst bequem mit Raumvorteil.})
(3... f5 {[Jänisch-Gambit] Schwarz greift scharf dein Zentrum an und will die f-Linie öffnen. Nimm nicht an, sondern decke e4 ruhig.}
 4. d3 {Die solide Antwort: e4 ist gedeckt, und der schwarze Königsflügel bleibt geschwächt.}
 fxe4 {Schwarz öffnet die f-Linie. Schlage zurück.}
 5. dxe4 {Dein Zentrum hält, und die Diagonale zum schwarzen Königsflügel ist dauerhaft offen.}
 Nf6 {Schwarz greift e4 an. Du kannst einfach rochieren.}
 6. O-O {Den Bauern e4 lässt du vorübergehend stehen: Schlägt Schwarz, kommt dein Turm mit Tempo auf die e-Linie.}
 d6 {Schwarz deckt e5 und öffnet den Läufer. Entwickle dich weiter.}
 7. Nc3 {Deckt e4. Mit Lc4 oder Dd3 nutzt du später die geschwächte Diagonale.})
(3... Nd4 {[Bird-Verteidigung] Schwarz bietet Springertausch an und zieht dieselbe Figur zum zweiten Mal. Tausche und nutze deinen Entwicklungsvorsprung.}
 4. Nxd4 {Nach dem Tausch bekommt Schwarz einen Doppelbauern auf der d-Linie.}
 exd4 {Der Bauer d4 engt dich etwas ein, ist aber auch ein Angriffsziel. Rochiere zuerst.}
 5. O-O {König in Sicherheit; du hast bereits einen Zug mehr entwickelt.}
 c6 {Schwarz vertreibt deinen Läufer. Stelle ihn auf die Diagonale nach f7.}
 6. Bc4 {Der Läufer steht aktiv und zielt auf f7.}
 Nf6 {Schwarz greift e4 an. Decke mit dem Turm.}
 7. Re1 {Der Turm deckt e4 und steht dem schwarzen König gegenüber.}
 d6 {Schwarz schließt die e-Linie. Greife nun den vorgerückten Bauern d4 an.}
 8. c3 {Du greifst d4 an und öffnest dir das Zentrum.})
4. Ba4 {Der Läufer bleibt auf der Diagonale und hält den Druck auf c6 aufrecht.}
(4. Bxc6 {[Abtauschvariante] Die einfache Alternative: Du gibst das Läuferpaar und verschlechterst dafür die schwarze Bauernstruktur. Im Endspiel ist deine Bauernmehrheit am Königsflügel ein Trumpf.}
 dxc6 {Schwarz nimmt mit dem d-Bauern und öffnet Dame und Läufer. Auf e5 zu schlagen bringt wegen Dd4 noch nichts. Rochiere erst.}
 5. O-O {Nach der Rochade droht wirklich Sxe5: Auf Dd4 ginge der Springer zurück, und nach Dxe4 würde Te1 die Dame fesseln.}
 f6 {Schwarz deckt e5 solide mit dem Bauern. Öffne jetzt das Zentrum.}
 6. d4 {Du öffnest die Stellung, bevor Schwarz seine Läufer zur Geltung bringt.}
 exd4 {Schwarz tauscht. Nach dem Zurückschlagen hast du vier Bauern gegen drei am Königsflügel.}
 7. Nxd4 {Der Springer steht zentral. Deine Mehrheit am Königsflügel kann einen Freibauern bilden, die schwarze am Damenflügel wegen des Doppelbauern nicht.}
 c5 {Schwarz vertreibt den Springer und bietet Damentausch an. Der Tausch kommt dir entgegen.}
 8. Nb3 {Der Springer weicht aus und greift c5 an.}
 Qxd1 {Schwarz tauscht die Damen. Schlage mit dem Turm zurück.}
 9. Rxd1 {Dein Turm besetzt die offene d-Linie. Die bessere Bauernstruktur gibt dir ein angenehmes Endspiel.})
4... Nf6 {Schwarz entwickelt und greift e4 an. Du musst den Bauern nicht sofort decken – überlege, warum.}
(4... d6 {[Verbesserte Steinitz-Verteidigung] Schwarz deckt e5 fest mit dem Bauern. Dein Läufer fesselt jetzt den Springer c6. Bereite in Ruhe das Zentrum vor.}
 5. c3 {Bereitet d4 vor und gibt dem Läufer das Rückzugsfeld c2.}
 Bd7 {Schwarz hebt die Fesselung auf. Jetzt kannst du im Zentrum vorgehen.}
 6. d4 {Du besetzt das Zentrum; Schwarz muss e5 halten.}
 g6 {Schwarz will den Läufer nach g7 stellen, wo er e5 stützt. Bring zuerst den König in Sicherheit.}
 7. O-O {Rochade. Dein Zentrum steht stabil.}
 Bg7 {Der Läufer deckt e5. Stelle den Turm hinter deinen e-Bauern.}
 8. Re1 {Der Turm stützt e4. Mit Sbd2–f1 setzt du den bekannten spanischen Aufbau fort.})
5. O-O {Du rochierst und lässt e4 stehen: Schlägt Schwarz, gewinnst du den Bauern über die e-Linie zurück.}
Be7 {[Geschlossene Verteidigung] Schwarz schließt die e-Linie und bereitet die Rochade vor. Jetzt wäre Sxe4 eine echte Drohung – decke den Bauern.}
(5... Nxe4 {[Offene Verteidigung] Schwarz nimmt den Bauern doch. Du holst ihn zurück, indem du das Zentrum öffnest, solange der schwarze König in der Mitte steht.}
 6. d4 {Du öffnest Linien. Nach exd4 käme Te1 mit Fesselung auf der e-Linie.}
 b5 {Schwarz vertreibt zuerst den Läufer, um den Druck auf c6 loszuwerden.}
 7. Bb3 {Der Läufer wechselt die Diagonale und greift gleich d5 an.}
 d5 {Schwarz stützt den Springer e4 und sperrt deinen Läufer aus. Jetzt bekommst du den Bauern zurück.}
 8. dxe5 {Das Material ist ausgeglichen. Dein Bauer e5 gibt dir Raum am Königsflügel.}
 Be6 {Schwarz deckt d5. Sein Springer e4 steht stark, hat aber wenig Rückzugsfelder. Sichere deinem Läufer die Diagonale b1–h7.}
 9. c3 {Gibt dem Läufer b3 das Feld c2 und kontrolliert d4.}
 Bc5 {Schwarz entwickelt den Läufer aktiv und zielt auf f2. Fordere den Springer e4 heraus.}
 10. Nbd2 {Der Springer greift e4 an und will ihn abtauschen.}
 O-O {Schwarz rochiert. Erhöhe den Druck auf e4.}
 11. Bc2 {Der Läufer greift e4 ein weiteres Mal an. Schwarz muss sich entscheiden, ob er tauscht oder mit f5 stützt.})
(5... b5 {Schwarz vertreibt den Läufer sofort und will seinen eigenen Läufer aktiver als nach e7 stellen.}
 6. Bb3 {Der Läufer steht jetzt auf der Diagonale nach f7.}
 Bc5 {[Neo-Archangelsk] Der Läufer zielt auf f2 und erschwert vorerst d4. Bereite den Vorstoß mit einem Bauern vor.}
 (6... Be7 {Schwarz lenkt doch in die geschlossene Verteidigung ein. Decke jetzt e4.}
  7. Re1 {Der Turm deckt e4. Damit ist die Hauptvariante erreicht.})
 7. c3 {Bereitet d4 vor, das mit Tempo den Läufer c5 angreift.}
 d6 {Schwarz deckt e5 und öffnet den Läufer c8. Jetzt ist der Vorstoß im Zentrum möglich.}
 8. d4 {Du besetzt das Zentrum mit Tempogewinn gegen den Läufer.}
 Bb6 {Der Läufer weicht aus und drückt weiter auf d4. Achte auf die Fesselung Lg4.}
 9. h3 {Verhindert Lg4 und hält dein Zentrum stabil.})
6. Re1 {Der Turm deckt e4. Jetzt droht tatsächlich Lxc6 nebst Sxe5 mit Bauerngewinn.}
b5 {Schwarz beseitigt die Drohung, indem er den Läufer von c6 abdrängt.}
(6... d6 {Schwarz deckt e5 mit dem Bauern, statt den Läufer zu vertreiben. Sein Springer c6 ist jetzt gefesselt. Bereite d4 vor.}
 7. c3 {Stützt d4 und gibt dem Läufer das Feld c2.}
 O-O {Schwarz rochiert. Nimm seinem Läufer das Feld g4, bevor du d4 spielst.}
 8. h3 {Verhindert die Fesselung Lg4.}
 Bd7 {Schwarz löst die Fesselung des Springers. Dem Zentrumsvorstoß steht nichts mehr im Weg.}
 9. d4 {Du hast das ideale Zentrum erreicht.})
7. Bb3 {Der Läufer steht nun auf der Diagonale a2–g8 und zielt auf f7.}
d6 {Schwarz deckt e5 und droht Sa5, um deinen starken Läufer abzutauschen. Verschaffe ihm ein Rückzugsfeld.}
(7... O-O {Schwarz rochiert zuerst und hält sich das scharfe Marshall-Gambit mit d5 offen. Mit einem ruhigen Zug weichst du dem aus.}
 8. h3 {[Anti-Marshall] Nach c3 könnte Schwarz mit d5 einen Bauern für starken Angriff opfern. So bleibt die Stellung ruhig.}
 Bb7 {Schwarz entwickelt den Läufer auf die lange Diagonale und drückt auf e4. Decke den Bauern fest.}
 (8... d6 {Schwarz verzichtet auf Gambitideen und deckt e5. Jetzt kannst du den gewohnten Aufbau wählen.}
  9. c3 {Damit ist mit Zugumstellung die Hauptvariante erreicht.})
 9. d3 {Der Bauer deckt e4 solide; d4 kommt später.}
 d6 {Schwarz festigt e5 und plant Sa5. Sichere deinem Läufer ein Rückzugsfeld.}
 10. a3 {Der Läufer kann nach a2 ausweichen und bleibt auf seiner Diagonale. Danach folgt Sc3 oder Sbd2.})
8. c3 {Der Schlüsselzug: Er bereitet d4 vor und gibt dem Läufer das Rückzugsfeld c2.}
O-O {Schwarz hat rochiert. Vor dem Zentrumsvorstoß solltest du die Fesselung Lg4 verhindern.}
9. h3 {Ohne diesen Zug würde auf d4 lästig Lg4 folgen. Jetzt ist d4 vorbereitet.}
Na5 {[Tschigorin-Variante] Der Springer greift deinen Läufer an und macht dem c-Bauern den Weg frei. Erhalte dir den Läufer.}
(9... Bb7 {[Saizew-Variante] Der Läufer drückt auf e4, und Schwarz will Te8 und Lf8 folgen lassen. Du kannst sofort das Zentrum besetzen.}
 10. d4 {Das Zentrum ist besetzt. Der Bauer e4 braucht jetzt gute Deckung.}
 Re8 {Der Turm verstärkt den Druck auf e4. Entwickle den Damenspringer zur Deckung.}
 11. Nbd2 {Der Springer deckt e4 und ist auf dem Weg nach f1.}
 Bf8 {Der Läufer macht dem Turm die e-Linie frei. Du kannst am Damenflügel Fragen stellen.}
 12. a4 {Du greifst b5 an und öffnest vielleicht die a-Linie für deinen Turm.})
(9... Nb8 {[Breyer-Variante] Der Springer geht zurück, um über d7 besser zu stehen und den c-Bauern freizugeben. Du nutzt die Zeit für das Zentrum.}
 10. d4 {Du hast das volle Zentrum und mehr Raum.}
 Nbd7 {Der Springer deckt e5 von d7 aus. Setze deine Entwicklung fort.}
 11. Nbd2 {Der Springer wandert nach f1 und g3.}
 Bb7 {Der Läufer greift e4 an. Decke den Bauern mit dem Läufer.}
 12. Bc2 {Der Läufer deckt e4 und entgeht einem späteren c5–c4.}
 Re8 {Schwarz stellt den Turm auf die e-Linie und plant Lf8. Führe dein Springermanöver fort.}
 13. Nf1 {Der Springer macht dem Läufer c1 Platz und geht weiter nach g3.})
10. Bc2 {Der Läufer weicht aus und deckt e4. Auf c2 ist er sicher und zielt später auf den Königsflügel.}
c5 {Schwarz gewinnt Raum am Damenflügel und nimmt d4 ins Visier. Jetzt ist die Zeit für deinen Zentrumsvorstoß gekommen.}
11. d4 {Das Ziel der ganzen Vorbereitung: Du greifst e5 und c5 zugleich an.}
Qc7 {Die Dame deckt e5 und hält die Spannung. Entwickle den letzten Springer.}
12. Nbd2 {Der Springer deckt e4 und will über f1 nach g3 oder e3.}
cxd4 {Schwarz öffnet die c-Linie für Dame und Turm. Schlage mit dem Bauern zurück.}
13. cxd4 {Dein Zentrum bleibt bestehen. Achte auf den Läufer c2, der der schwarzen Dame gegenübersteht.}
Nc6 {Der Springer kehrt zurück und greift d4 an. Decke den Bauern mit einer Figur.}
14. Nb3 {Der Springer deckt d4 und gibt den Läufer c1 frei. Du hast mehr Raum und gute Aussichten am Königsflügel.}
`
  });

  O.push({
    id: 'schottisch', name: 'Schottische Partie', side: 'w', eco: 'C44–C47', level: 1,
    tags: ['Offenes Spiel', 'Klare Pläne', 'Für Einsteiger'],
    summary: 'Mit 3. d4 sofort das Zentrum öffnen: freie Läufer, schnelle Entwicklung, wenig Theorie.',
    idea: 'Du tauschst früh den schwarzen e-Bauern ab und bekommst einen Springer im Zentrum und freie Diagonalen für beide Läufer. Die Stellung ist offen, die Entwicklung einfach, und du musst weniger Varianten kennen als in der Spanischen Partie. Dein Vorteil liegt in Raum und Aktivität, nicht in einem festen Bauernzentrum.',
    plans: [
      'Schnell entwickeln und rochieren, dann mit Lg5 und Df3 Druck auf den Springer f6 und den Königsflügel ausüben.',
      'Die Türme auf die offene e-Linie stellen (Tae1, Tfe1) und dort um die Kontrolle kämpfen.',
      'Die schwarzen Zentrumsbauern c6 und d5 mit c4 und Springermanövern (Sd1–e3) angreifen.',
      'In Varianten mit Le3 und Dd2 lang rochieren und die Bauern am Königsflügel vorrücken lassen.'
    ],
    watch: [
      'Nach 4...Lc5 ist der Springer d4 angegriffen. Decke ihn mit Le3 und nach Df6 zusätzlich mit c3.',
      'Die Fesselung Lb4 gegen den Springer c3 lässt e4 hängen. Erst Sxc6 und dann Ld3 löst das Problem.',
      'Nach 4...Dh4 nicht krampfhaft den Bauern e4 halten: Entwicklung und Angriff auf c7 sind mehr wert.'
    ],
    pgn: `
1. e4 {Du besetzt das Zentrum und öffnest Diagonalen für Läufer und Dame.}
e5 {Schwarz antwortet symmetrisch. Der Bauer e5 wird dein Angriffsziel.}
2. Nf3 {Der Springer entwickelt sich mit Angriff auf e5.}
Nc6 {Schwarz deckt e5. Du kannst den Bauern sofort noch einmal angreifen und das Zentrum öffnen.}
${E4_RUSSISCH}
${E4_PHILIDOR}
3. d4 {[Schottische Partie] Du öffnest sofort das Zentrum und gibst deinen Läufern freie Bahn. Die Pläne sind direkt und leicht zu verstehen.}
exd4 {Schwarz nimmt, weil e5 doppelt angegriffen war. Hol dir den Bauern mit dem Springer zurück – das ist die Hauptvariante. Die schärfere Alternative ist das Schottische Gambit mit Lc4.}
(3... d6 {Schwarz hält e5 mit dem Bauern. Du kannst die Damen tauschen und ihm das Rochaderecht nehmen.}
 4. dxe5 {Du tauschst im Zentrum. Egal wie Schwarz zurückschlägt, die d-Linie öffnet sich.}
 dxe5 {Die Damen stehen sich gegenüber. Der Tausch zwingt den schwarzen König in die Mitte.}
 (4... Nxe5 {Schwarz nimmt mit dem Springer. Tausche ihn ab, dann öffnet sich die d-Linie doch.}
  5. Nxe5 {Nach dem Zurückschlagen stehen sich die Damen gegenüber.}
  dxe5 {Jetzt kannst du die Damen tauschen und Schwarz die Rochade nehmen.}
  6. Qxd8+ {Der König muss zurückschlagen.}
  Kxd8 {Der schwarze König bleibt in der Mitte stehen. Entwickle mit Angriff auf f7.}
  7. Bc4 {Der Läufer greift f7 an. Du hast die bessere Entwicklung und den sichereren König.})
 5. Qxd8+ {Schwarz muss mit dem König schlagen – nach Sxd8 hinge e5.}
 Kxd8 {Schwarz hat das Rochaderecht verloren. Entwickle mit Tempo.}
 6. Bc4 {Der Läufer greift f7 an.}
 f6 {Schwarz zieht den angegriffenen Bauern weg und deckt zugleich e5. Entwickle weiter.}
 7. Be3 {Du entwickelst und bereitest Sc3 und die lange Rochade vor, die mit Schach auf der d-Linie käme.})
(3... Nxd4 {Schwarz tauscht die Springer. Dadurch kommt deine Dame ins Zentrum, wo sie kein Springer mehr vertreiben kann.}
 4. Nxd4 {Du tauschst, um mit der Dame zurückzuschlagen.}
 exd4 {Jetzt kann die Dame nehmen. Weil der Springer c6 fehlt, wird sie auf d4 nicht angegriffen.}
 5. Qxd4 {Die Dame steht zentral und sicher. Du entwickelst dich mit Sc3, Lg5 und der langen Rochade.})
4. Nxd4 {Der Springer steht im Zentrum, und beide Läufer haben freie Diagonalen. Du hast etwas mehr Raum.}
(4. Bc4 {[Schottisches Gambit] Die Gambit-Alternative: Du lässt den Bauern d4 zunächst stehen und entwickelst den Läufer mit Blick auf f7. Das Spiel wird schärfer und führt oft in Stellungen des Zweispringerspiels oder der Italienischen Partie.}
 Nf6 {Schwarz entwickelt mit Angriff auf e4 – damit ist das Zweispringerspiel erreicht. Vertreibe den Springer mit dem e-Bauern.}
 (4... Bc5 {Schwarz deckt d4 und entwickelt. Greife den Bauern d4 mit dem c-Bauern an.}
  5. c3 {Du bietest einen Bauern für schnelle Entwicklung an. Nimmt Schwarz nicht, baust du ein Zentrum auf.}
  Nf6 {Schwarz entwickelt lieber, statt zu nehmen. Damit ist eine Hauptvariante der Italienischen Partie erreicht.}
  (5... dxc3 {Schwarz nimmt den Bauern. Ein kleiner Trick holt ihn sofort zurück.}
   6. Bxf7+ {Der Läufer opfert sich mit Schach, um den König nach f7 zu ziehen.}
   Kxf7 {Der König muss nehmen. Jetzt gewinnt ein Damenschach den Läufer c5.}
   7. Qd5+ {Doppelangriff: Schach und Angriff auf den ungedeckten Läufer c5.}
   Kf8 {Der König weicht aus. Hol dir die Figur zurück.}
   8. Qxc5+ {Du hast die Figur zurückgewonnen, und der schwarze König kann nicht mehr rochieren.}
   Qe7 {Schwarz bietet den Damentausch an, um den Druck loszuwerden.}
   9. Qxe7+ {Du tauschst und holst dir danach den Bauern c3.}
   Ngxe7 {Schwarz schlägt mit dem Springer zurück.}
   10. Nxc3 {Das Material ist gleich, aber Schwarz hat das Rochaderecht verloren. Du stehst etwas angenehmer.})
  6. cxd4 {Du schlägst zurück und hast zwei Bauern im Zentrum. Der Läufer c5 ist angegriffen.}
  Bb4+ {Der Läufer weicht mit Schach aus. Stell eine Figur dazwischen.}
  7. Bd2 {Die solide Antwort: Du bietest den Läufertausch an.}
  Bxd2+ {Schwarz tauscht die Läufer.}
  8. Nbxd2 {Der Springer schlägt zurück und deckt e4.}
  d5 {Schwarz greift dein Zentrum sofort an – der wichtigste Zug.}
  9. exd5 {Du tauschst. Es entsteht ein vereinzelter Bauer auf d4, dafür stehen deine Figuren aktiv.}
  Nxd5 {Der Springer steht stark auf d5. Setze ihn unter Druck.}
  10. Qb3 {Die Dame greift d5 und b7 an. Du hast aktives Figurenspiel als Ausgleich für den Einzelbauern.})
 5. e5 {Der Bauer vertreibt den Springer. Schwarz antwortet am besten mit einem Gegenschlag im Zentrum.}
 d5 {Schwarz greift deinen Läufer an, statt den Springer zu ziehen. Der Läufer weicht mit einer Fesselung aus.}
 6. Bb5 {Der Läufer fesselt den Springer c6 – jetzt hängt der Bauer d4.}
 Ne4 {Der Springer zieht ins Zentrum. Hol dir den Bauern zurück.}
 7. Nxd4 {Der Springer schlägt d4 und greift c6 ein zweites Mal an.}
 Bd7 {Schwarz deckt c6 und hebt die Fesselung auf.}
 8. Bxc6 {Du tauschst und verdoppelst die schwarzen c-Bauern.}
 bxc6 {Schwarz hat das Läuferpaar, du die bessere Bauernstruktur.}
 9. O-O {Dein König steht sicher. Als Nächstes vertreibst du den Springer e4.}
 Bc5 {Der Läufer greift d4 an und zielt auf deinen König.}
 10. f3 {Der Bauer vertreibt den Springer e4.}
 Ng5 {Der Springer zieht sich zurück. Decke d4 und entwickle.}
 11. Be3 {Der Läufer deckt d4. Dein Plan: f4 und Sd2, um den Bauern e5 zu stützen und die schwarzen c-Bauern zu belagern.})
Nf6 {Schwarz entwickelt mit Angriff auf e4. Decke den Bauern mit einem Entwicklungszug.}
(4... Bc5 {[Klassische Variante] Der Läufer greift deinen Springer d4 an, der nur von der Dame gedeckt ist. Decke ihn mit einem Entwicklungszug.}
 5. Be3 {Der Läufer deckt d4 und droht nun Sxc6 nebst Lxc5.}
 Qf6 {Schwarz greift d4 ein drittes Mal an und droht, dort zu schlagen. Du brauchst eine weitere Deckung.}
 (5... Bb6 {Der Läufer zieht sich vorsorglich zurück. Du entwickelst dich weiter und kannst lang rochieren.}
  6. Nc3 {Der Springer deckt e4 und kontrolliert d5.}
  d6 {Schwarz öffnet seinen Läufer c8. Stelle die Dame hinter den Läufer.}
  7. Qd2 {Die Dame verbindet sich mit dem Läufer e3 und macht die lange Rochade möglich.}
  Nf6 {Schwarz greift e4 an und möchte mit Sg4 deinen Läufer jagen. Beides lässt sich mit einem Zug verhindern.}
  8. f3 {Deckt e4 und nimmt dem Springer das Feld g4. Danach rochierst du lang.})
 6. c3 {Der Bauer deckt d4 fest. Dafür muss dein Damenspringer später über d2 oder a3 ins Spiel.}
 Nge7 {Schwarz entwickelt den Springer, ohne der Dame die Sicht zu nehmen, und will rochieren. Stelle deinen Läufer aktiv auf.}
 7. Bc4 {Der Läufer zielt auf f7 und macht die Rochade frei.}
 O-O {Schwarz hat rochiert. Zieh nach.}
 (7... Ne5 {Der Springer greift deinen Läufer an und macht der Dame den Weg nach g6 frei. Zieh den Läufer zurück.}
  8. Be2 {Der Läufer weicht aus und bleibt flexibel. Den Bauern g2 deckst du gleich mit der Rochade.}
  Qg6 {Die Dame greift e4 und g2 an. Du kannst trotzdem rochieren.}
  9. O-O {g2 ist gedeckt. Schlägt die Dame auf e4, greifst du sie mit Sd2 an: Sie muss wieder ziehen, und dein Entwicklungsvorsprung wiegt schwerer als der Bauer.}
  d6 {Schwarz verzichtet auf den Bauern und öffnet den Läufer c8. Festige e4.}
  10. f3 {Der Bauer deckt e4 dauerhaft. Danach vertreibst du den Springer e5 mit f4 oder entwickelst mit Sd2.})
 8. O-O {Beide Könige sind sicher. Mit Sa3–c2 oder Kh1 und f4 baust du deine Stellung aus.})
(4... Qh4 {[Steinitz-Variante] Die Dame greift e4 an und will einen Bauern gewinnen. Du darfst ihn hergeben: Die Dame steht früh draußen und kostet Schwarz viel Zeit.}
 5. Nc3 {Deckt e4 und entwickelt.}
 Bb4 {Schwarz fesselt den Springer, damit e4 wieder hängt. Entwickle den Läufer und biete den Bauern an.}
 6. Be2 {Der Läufer schließt die e-Linie vor deinem König und bereitet die Rochade vor. Der Bauer e4 ist ein Köder.}
 Qxe4 {Schwarz hat den Bauern, aber Dame und König stehen auf der e-Linie. Greife c7 an.}
 7. Nb5 {Der Springer droht Sxc7+ mit Gabel auf König und Turm.}
 Bxc3+ {Schwarz tauscht mit Schach, um Zeit für die Deckung von c7 zu gewinnen. Schlage zurück.}
 8. bxc3 {Die Drohung auf c7 besteht weiter.}
 Kd8 {Der König deckt c7 und verliert dafür das Rochaderecht. Bring deinen König in Sicherheit und den Turm auf die e-Linie.}
 9. O-O {Für den Bauern hast du das Läuferpaar, Entwicklungsvorsprung und einen schwarzen König in der Mitte.})
(4... Nxd4 {Schwarz tauscht die Springer und holt deine Dame ins Zentrum. Dort steht sie gut, weil kein Springer sie von c6 aus angreifen kann.}
 5. Qxd4 {Die Dame steht zentral und sicher.}
 d6 {Schwarz öffnet den Läufer c8 und bereitet Sf6 vor. Entwickle den Damenflügel.}
 6. Nc3 {Der Springer deckt e4 und unterstützt die Dame.}
 Nf6 {Schwarz entwickelt sich. Du kannst den Springer fesseln.}
 7. Bg5 {Der Läufer fesselt den Springer f6 und macht die lange Rochade frei.}
 Be7 {Schwarz hebt die Fesselung auf und will rochieren. Rochiere lang.}
 8. O-O-O {Dein Turm steht sofort auf der d-Linie. Du hast mehr Raum und kannst am Königsflügel angreifen.})
(4... g6 {Schwarz will den Läufer nach g7 stellen, wo er auf d4 drückt. Entwickle dich und stütze den Springer.}
 5. Nc3 {Deckt e4 und entwickelt.}
 Bg7 {Der Läufer greift d4 an. Decke den Springer mit dem Läufer.}
 6. Be3 {Der Läufer deckt d4 und bereitet Dd2 vor.}
 Nf6 {Schwarz entwickelt und will rochieren. Jetzt gibt es einen starken Vorstoß im Zentrum – bereite ihn mit einem Tausch vor.}
 7. Nxc6 {Du tauschst zuerst die Springer, damit dein e-Bauer gleich mit Tempo vorrücken kann.}
 bxc6 {Schwarz schlägt zur Mitte. Jetzt kannst du den Springer f6 vertreiben.}
 8. e5 {Der Bauer greift den Springer an. Ein gutes Feld hat er nicht: Geht er nach d5, tauschst du ihn ab und gewinnst mit der Dame den Bauern d5.}
 Ng8 {Der Springer muss ganz zurück. Stütze jetzt deinen Bauern e5.}
 9. f4 {Der Bauer e5 ist gestützt und versperrt dem Läufer g7 die Diagonale. Mit Dd2 und der langen Rochade schließt du die Entwicklung ab.})
5. Nc3 {[Schottisches Vierspringerspiel] Deckt e4 und entwickelt. Solide und leicht zu spielen.}
(5. Nxc6 {[Mieses-Variante] Die schärfere Alternative: Du tauschst und vertreibst sofort den Springer f6. Das führt zu ungewöhnlichen Stellungen, in denen beide Seiten genau spielen müssen.}
 bxc6 {Schwarz schlägt zur Mitte. Jetzt kannst du den Springer angreifen.}
 6. e5 {Der Bauer vertreibt den Springer f6.}
 Qe7 {Schwarz fesselt den e-Bauern, statt den Springer zu ziehen. Löse die Fesselung mit der Dame.}
 7. Qe2 {Die Dame deckt e5. Der Springer muss nun doch ziehen.}
 Nd5 {Der Springer steht zentral. Vertreibe ihn mit dem c-Bauern.}
 8. c4 {Der Bauer greift den Springer an.}
 Ba6 {Schwarz fesselt den Bauern c4 an deine Dame, sodass der Springer stehen bleiben kann. Decke c4.}
 9. b3 {Der Bauer c4 ist gedeckt. Du willst mit g3 und Lg2 die Entwicklung abschließen.})
5... Bb4 {Schwarz fesselt den Springer c3, der e4 deckt – der Bauer ist wieder bedroht. Mit einem Tausch auf c6 gewinnst du Zeit, e4 bequem zu decken.}
(5... Bc5 {Der Läufer greift den Springer d4 an. Decke ihn mit einem Entwicklungszug.}
 6. Be3 {Deckt d4 und droht Sxc6 nebst Lxc5.}
 Bb6 {Der Läufer weicht der Drohung aus. Baue dich für die lange Rochade auf.}
 7. Qd2 {Die Dame macht die lange Rochade frei.}
 O-O {Schwarz rochiert kurz. Rochiere auf die andere Seite.}
 8. O-O-O {Entgegengesetzte Rochaden: Deine Bauern am Königsflügel können zum Angriff vorrücken.}
 Re8 {Der Turm greift e4 an. Decke den Bauern solide.}
 9. f3 {Deckt e4 und bereitet g4 vor.})
6. Nxc6 {Du tauschst, damit du gleich Ld3 spielen kannst, ohne dass der Springer d4 hängt.}
bxc6 {Schwarz bekommt einen Doppelbauern, dafür unterstützt der c-Bauer den Vorstoß d5. Decke e4.}
7. Bd3 {Der Läufer deckt e4 und macht die Rochade frei.}
d5 {Schwarz greift e4 an und befreit seine Stellung. Tausche im Zentrum.}
(7... O-O {Schwarz rochiert zuerst. Zieh nach, d5 kommt gleich danach.}
 8. O-O {Dein König steht sicher, der Springer c3 ist nicht mehr gefesselt.}
 d5 {Schwarz greift e4 an. Tausche im Zentrum.}
 9. exd5 {Du öffnest die e-Linie und die Diagonale deines Läufers d3.}
 cxd5 {Schwarz hat ein Bauernzentrum, das aber angreifbar ist. Fessle den Springer f6.}
 10. Bg5 {Mit Zugumstellung ist die Hauptvariante erreicht: Der Läufer fesselt f6 und schwächt die Deckung von d5.})
8. exd5 {Du öffnest die Stellung für deine Läufer.}
cxd5 {Schwarz löst den Doppelbauern auf und hat einen starken Bauern im Zentrum. Bring den König in Sicherheit.}
(8... Qe7+ {Schwarz gibt Schach, um die Damen zu tauschen. Stelle die Dame dazwischen.}
 9. Qe2 {Der Damentausch ist dir recht: Schwarz behält die schwächere Bauernstruktur.}
 Qxe2+ {Schwarz tauscht. Schlage mit dem König zurück, im Endspiel steht er im Zentrum gut.}
 10. Kxe2 {Der König ist ohne Damen in der Mitte sicher und aktiv.}
 cxd5 {Schwarz stellt das Material wieder her. Greife c7 an.}
 11. Nb5 {Der Springer greift c7 an und zwingt Schwarz zu einem passiven Zug.})
9. O-O {Dein König ist sicher, der Springer c3 nicht mehr gefesselt.}
O-O {Auch Schwarz ist sicher. Fessle den Springer f6, der d5 deckt.}
10. Bg5 {Der Läufer fesselt den Springer f6. Damit drückst du indirekt auf d5.}
c6 {Schwarz stützt d5 mit dem Bauern. Bring die Dame zum Königsflügel.}
(10... Be6 {Der Läufer deckt d5 mit einer Figur. Erhöhe den Druck auf f6.}
 11. Qf3 {Die Dame greift den gefesselten Springer an.}
 Be7 {Schwarz hebt die Fesselung auf. Stelle einen Turm auf die offene Linie.}
 12. Rfe1 {Der Turm besetzt die e-Linie; der andere geht nach d1.})
(10... Bxc3 {Schwarz tauscht deinen Springer und verdoppelt deine Bauern. Dafür bekommst du das Läuferpaar.}
 11. bxc3 {Deine Bauernstruktur ist beschädigt, aber deine zwei Läufer sind in der offenen Stellung stark.}
 h6 {Schwarz befragt den Läufer. Halte die Fesselung aufrecht.}
 12. Bh4 {Der Läufer bleibt auf der Diagonale.}
 Re8 {Schwarz besetzt die e-Linie. Greife das schwarze Zentrum mit dem c-Bauern an.}
 13. c4 {Du öffnest die Stellung für dein Läuferpaar.})
11. Qf3 {Die Dame greift den gefesselten Springer f6 an und droht, die Bauern vor dem König zu zerreißen.}
Be7 {Der Läufer geht zurück und hebt die Fesselung auf. Bring den letzten Turm ins Spiel.}
12. Rae1 {Alle Figuren sind entwickelt. Der Turm drückt auf der e-Linie.}
Rb8 {Schwarz greift b2 an. Decke den Bauern mit dem Springer, der ohnehin ein besseres Feld sucht.}
13. Nd1 {Der Springer deckt b2 und geht weiter nach e3, von wo er d5 und f5 angreift.}
Re8 {Schwarz stellt den Turm auf die e-Linie. Schaffe deinem König ein Luftloch.}
14. h3 {Nimmt Lg4 und Sg4 aus der Stellung. Mit Se3 und c4 greifst du danach das Zentrum an.}
`
  });

  O.push({
    id: 'damengambit', name: 'Damengambit', side: 'w', eco: 'D06–D69', level: 2,
    tags: ['Geschlossenes Spiel', 'Positionell', 'Klassiker'],
    summary: 'Mit c4 das schwarze Zentrum angreifen und geduldig einen kleinen, dauerhaften Vorteil aufbauen.',
    idea: 'Du bietest den c-Bauern an, um den schwarzen d-Bauern aus dem Zentrum zu locken. Ein echtes Opfer ist das nicht: Den Bauern bekommst du fast immer zurück. Du entwickelst dich hinter den Bauern d4 und c4, setzt d5 mit Sc3 und Lg5 unter Druck und spielst auf Raumvorteil und die offene c-Linie.',
    plans: [
      'Druck auf d5 aufbauen: Sc3, Lg5 und cxd5 im richtigen Moment zwingen Schwarz zu Zugeständnissen.',
      'Die c-Linie mit Tc1 und Dc2 besetzen und nach einem Tausch auf c4 oder d5 dort eindringen.',
      'Minoritätsangriff in der Abtauschvariante: Mit Tab1 und b4–b5 die schwarzen Bauern am Damenflügel schwächen.',
      'Nach dem Vorstoß e3–e4 oder mit einem isolierten d-Bauern aktiv im Zentrum und am Königsflügel spielen.'
    ],
    watch: [
      'Nach 4...Sbd7 5.cxd5 exd5 nicht den Bauern d5 mit dem Springer gewinnen wollen: Sxd5 Sxd5, Lxd8 Lb4+ kostet eine Figur.',
      'Im angenommenen Damengambit kann Schwarz den Bauern c4 nicht festhalten: Auf b5 folgt a4, und Df3 gewinnt Material.',
      'Den Läufer c1 vor e3 entwickeln (nach g5 oder f4), sonst bleibt er hinter den eigenen Bauern eingesperrt.'
    ],
    pgn: `
1. d4 {Du besetzt das Zentrum. Anders als e4 ist dieser Bauer von der Dame gedeckt, die Stellung bleibt zunächst geschlossener.}
d5 {Schwarz stellt sich im Zentrum entgegen und verhindert e4. Der Bauer d5 wird dein Angriffsziel.}
(1... Nf6 {Schwarz verhindert e4 mit einer Figur und legt sich noch nicht fest. Du kannst trotzdem mit dem c-Bauern Raum nehmen.}
 2. c4 {Der Bauer kontrolliert d5 und gibt dem Springer das Feld c3.}
 e6 {Schwarz öffnet den Läufer f8 und hält sich d5 offen. Entwickle den Damenspringer.}
 (2... g6 {[Königsindisch] Schwarz will den Läufer nach g7 stellen und überlässt dir vorerst das Zentrum. Nimm es dir.}
  3. Nc3 {Bereitet e4 vor.}
  Bg7 {Der Läufer zielt auf dein Zentrum. Besetze es vollständig.}
  4. e4 {Drei Bauern nebeneinander: Du hast viel Raum.}
  d6 {Schwarz verhindert e5 und bereitet den eigenen Gegenstoß vor. Entwickle den Königsflügel.}
  5. Nf3 {Der Springer deckt d4 und e5.}
  O-O {Schwarz hat rochiert und wird gleich im Zentrum zurückschlagen. Bereite deine Rochade vor.}
  6. Be2 {Der Läufer steht bescheiden, aber sicher.}
  e5 {Schwarz greift d4 an. Den Bauern e5 solltest du nicht schlagen wollen – rochiere einfach.}
  7. O-O {Du hast Raumvorteil. Nach Sc6 kannst du mit d5 das Zentrum schließen und am Damenflügel spielen.})
 3. Nc3 {Der Springer kontrolliert e4 und d5.}
 d5 {Schwarz lenkt in das abgelehnte Damengambit ein. Setze den Springer f6 unter Druck.}
 (3... Bb4 {[Nimzoindisch] Schwarz fesselt den Springer und kämpft so um das Feld e4. Entwickle ruhig den Königsflügel.}
  4. e3 {Solide: Der Läufer f1 wird frei, und d4 ist gedeckt.}
  O-O {Schwarz hat rochiert. Entwickle den Läufer.}
  5. Bd3 {Der Läufer kontrolliert e4.}
  d5 {Schwarz besetzt das Zentrum. Bring den Springer heraus.}
  6. Nf3 {Die Rochade ist vorbereitet.}
  c5 {Schwarz greift d4 an und will das Zentrum öffnen. Bring zuerst den König in Sicherheit.}
  7. O-O {Dein König ist sicher, die Fesselung ist aufgehoben. Die Spannung im Zentrum darf bleiben.})
 4. Bg5 {Mit Zugumstellung ist das abgelehnte Damengambit erreicht.})
2. c4 {[Damengambit] Du greifst d5 von der Seite an. Nimmt Schwarz, hast du freie Bahn für e4 und holst den Bauern mit dem Läufer zurück.}
e6 {[Abgelehntes Damengambit] Schwarz stützt d5 solide. Der Preis: Sein Läufer c8 ist hinter dem Bauern e6 eingesperrt. Erhöhe den Druck auf d5.}
(2... dxc4 {[Angenommenes Damengambit] Schwarz nimmt den Bauern, gibt dafür aber das Zentrum auf. Halten kann er ihn nicht – hol ihn dir in Ruhe zurück.}
 3. e3 {Der Läufer f1 greift c4 an. Einfach und gut.}
 Nf6 {Schwarz entwickelt sich und gibt den Bauern zurück. Nimm ihn.}
 (3... b5 {Schwarz versucht, den Bauern zu behalten. Das ist ein bekannter Fehler: Greife die Bauernkette sofort an.}
  4. a4 {Der Bauer b5 wird befragt. Auf a6 folgt axb5, und Schwarz kann wegen des Turms a8 nicht zurückschlagen.}
  c6 {Schwarz stützt b5. Tausche auf b5, dann öffnet sich eine Diagonale.}
  5. axb5 {Nach dem Zurückschlagen ist die lange Diagonale zum Turm a8 offen.}
  cxb5 {Die Bauern stehen noch, aber der Turm a8 ist ungedeckt. Nutze das mit der Dame.}
  6. Qf3 {Die Dame greift den Turm a8 an. Schwarz verliert mindestens eine Figur.})
 (3... e5 {Schwarz antwortet sofort mit einem Gegenstoß im Zentrum. Nimm erst den Bauern c4.}
  4. Bxc4 {Der Läufer steht aktiv und zielt auf f7.}
  exd4 {Schwarz tauscht im Zentrum. Schlage mit dem Bauern zurück.}
  5. exd4 {Du hast einen isolierten d-Bauern, aber freie Figuren und offene Linien.}
  Nf6 {Schwarz entwickelt sich. Zieh nach.}
  6. Nf3 {Der Springer deckt d4 und bereitet die Rochade vor.}
  Be7 {Schwarz will rochieren. Rochiere zuerst.}
  7. O-O {Dein Entwicklungsvorsprung zählt in der offenen Stellung.}
  O-O {Beide Könige sind sicher. Bring den letzten Springer heraus.}
  8. Nc3 {Alle Leichtfiguren stehen aktiv; Te1 und Lg5 folgen.})
 4. Bxc4 {Material ausgeglichen, und dein Läufer steht auf seiner besten Diagonale.}
 e6 {Schwarz schließt die Läuferdiagonale nach f7 und bereitet c5 vor. Entwickle dich.}
 5. Nf3 {Deckt d4 und bereitet die Rochade vor.}
 c5 {Schwarz greift dein Zentrum an. Rochiere, d4 ist ausreichend gedeckt.}
 6. O-O {König in Sicherheit.}
 a6 {Schwarz will mit b5 deinen Läufer vertreiben und Raum gewinnen. Das kannst du verhindern.}
 7. a4 {Verhindert b5. Das Feld b4 wird dafür etwas schwach.}
 Nc6 {Schwarz erhöht den Druck auf d4. Stelle die Dame so, dass der Turm nach d1 kann.}
 8. Qe2 {Die Dame macht d1 für den Turm frei und unterstützt später e4.})
(2... c6 {[Slawische Verteidigung] Schwarz stützt d5 mit dem c-Bauern und lässt seinem Läufer c8 die Diagonale offen. Entwickle die Springer.}
 3. Nf3 {Entwicklung zuerst; der Springer kontrolliert e5.}
 Nf6 {Schwarz entwickelt sich ebenfalls. Erhöhe den Druck auf d5.}
 4. Nc3 {Der Springer greift d5 an und bereitet e4 vor.}
 dxc4 {Schwarz nimmt jetzt doch und droht, den Bauern mit b5 zu halten. Das solltest du sofort verhindern.}
 (4... e6 {[Halbslawisch] Schwarz baut ein festes Dreieck c6–d5–e6. Sein Läufer c8 bleibt eingesperrt. Entwickle ruhig.}
  5. e3 {Deckt c4 und öffnet den Läufer f1.}
  Nbd7 {Schwarz entwickelt und plant dxc4 nebst b5. Stelle den Läufer auf die Diagonale zum Königsflügel.}
  6. Bd3 {Der Läufer zielt auf h7 und unterstützt e4.}
  dxc4 {Schwarz nimmt mit Tempo gegen deinen Läufer. Schlage zurück.}
  7. Bxc4 {Der Läufer hat einen Zug verloren, dafür hat Schwarz das Zentrum aufgegeben.}
  b5 {[Meraner Variante] Schwarz gewinnt Raum und vertreibt den Läufer. Zieh ihn auf die Diagonale nach h7 zurück.}
  8. Bd3 {Der Läufer steht gut. Als Nächstes folgen die Rochade und e4.})
 5. a4 {Verhindert b5. Jetzt bekommst du den Bauern c4 sicher zurück.}
 Bf5 {Schwarz entwickelt den Läufer vor die Bauernkette und kontrolliert e4. Hol dir den Bauern.}
 6. e3 {Der Läufer f1 greift c4 an.}
 e6 {Schwarz öffnet den Läufer f8. Nimm den Bauern.}
 7. Bxc4 {Material ausgeglichen. Du hast mehr Zentrum, Schwarz gute Figuren.}
 Bb4 {Der Läufer fesselt den Springer und kämpft so um das Feld e4. Rochiere.}
 8. O-O {König in Sicherheit, die Fesselung ist aufgehoben.}
 O-O {Schwarz hat rochiert. Bereite den Vorstoß e4 vor.}
 9. Qe2 {Die Dame unterstützt e4, das den Läufer f5 vertreiben und Raum gewinnen würde.})
(2... e5 {[Albins Gegengambit] Schwarz opfert einen Bauern, um einen Keil auf d4 zu treiben. Nimm den Bauern, aber spiele danach nicht e3.}
 3. dxe5 {Du nimmst den Bauern.}
 d4 {Der Bauer stört deine Entwicklung. Vorsicht: Auf e3 käme Lb4+ mit einer gefährlichen Falle. Entwickle zuerst den Springer.}
 4. Nf3 {Der Springer greift d4 an und deckt e5.}
 Nc6 {Schwarz deckt d4 und greift e5 an. Entwickle den Königsläufer über die Flanke.}
 5. g3 {Der Läufer kommt nach g2 und umgeht den Bauern d4.}
 Be6 {Schwarz greift c4 an und will lang rochieren. Decke c4 mit dem Springer.}
 6. Nbd2 {Deckt c4 und geht später nach b3, um d4 anzugreifen.}
 Qd7 {Schwarz bereitet die lange Rochade vor. Beende deine Entwicklung.}
 7. Bg2 {Der Läufer steht auf der langen Diagonale stark.}
 O-O-O {Schwarz hat lang rochiert und will am Königsflügel angreifen. Bring deinen König in Sicherheit.}
 8. O-O {Du hast einen Bauern mehr und greifst mit b4 am Damenflügel an.})
3. Nc3 {Der Springer greift d5 an und kontrolliert e4.}
Nf6 {Schwarz deckt d5 mit dem Springer. Diesen Verteidiger kannst du fesseln.}
(3... c5 {[Tarrasch-Verteidigung] Schwarz greift sofort dein Zentrum an und nimmt dafür einen isolierten d-Bauern in Kauf. Tausche auf d5.}
 4. cxd5 {Nach dem Zurückschlagen wird der Bauer d5 zum langfristigen Ziel.}
 exd5 {Schwarz hat freies Figurenspiel, aber der Bauer d5 kann vereinzelt werden. Entwickle den Springer.}
 5. Nf3 {Deckt d4.}
 Nc6 {Schwarz erhöht den Druck auf d4. Stelle deinen Läufer so auf, dass er auf d5 zielt.}
 6. g3 {Der Läufer kommt nach g2 und drückt von dort auf d5.}
 Nf6 {Schwarz entwickelt sich. Setze deinen Plan fort.}
 7. Bg2 {Der Läufer zielt auf d5.}
 Be7 {Schwarz bereitet die Rochade vor. Rochiere ebenfalls.}
 8. O-O {König in Sicherheit.}
 O-O {Beide Seiten sind entwickelt. Greife den Verteidiger von d5 an.}
 9. Bg5 {Der Läufer drückt auf f6 und damit indirekt auf d5.})
(3... c6 {Schwarz baut das Dreieck c6–d5–e6 und hält sich mehrere Aufstellungen offen. Entwickle dich solide.}
 4. e3 {Deckt c4 und öffnet den Läufer f1.}
 Nf6 {Schwarz entwickelt sich. Bring den Königsspringer heraus.}
 5. Nf3 {Damit bist du in der Halbslawischen Verteidigung; Ld3 und die Rochade folgen.})
(3... Be7 {Schwarz entwickelt erst den Läufer, um Lg5 die Wirkung zu nehmen. Entwickle den Springer.}
 4. Nf3 {Der Springer kontrolliert e5.}
 Nf6 {Jetzt steht der Springer doch auf f6. Dein Läufer kann nach g5.}
 5. Bg5 {Der Läufer erhöht den Druck auf d5.}
 O-O {Schwarz hat rochiert. Öffne deinen Königsläufer.}
 6. e3 {Mit Zugumstellung ist die Hauptvariante erreicht.})
4. Bg5 {Der Läufer fesselt den Springer f6, der d5 deckt. Wichtig: Er kommt heraus, bevor e3 ihn einsperrt.}
(4. cxd5 {[Abtauschvariante] Die einfachere Alternative: Du legst die Bauernstruktur fest und bekommst einen klaren Plan am Damenflügel.}
 exd5 {Schwarz bekommt die halboffene e-Linie und einen freien Läufer c8. Entwickle deinen Läufer nach außen.}
 5. Bg5 {Der Läufer fesselt den Springer f6.}
 Be7 {Schwarz hebt die Fesselung auf. Öffne den Königsläufer.}
 6. e3 {Der Läufer f1 wird frei.}
 O-O {Schwarz hat rochiert. Stelle den Läufer auf die Diagonale nach h7.}
 7. Bd3 {Der Läufer zielt auf h7.}
 Nbd7 {Schwarz entwickelt und will den Springer über f8 umgruppieren. Stelle die Dame hinter den Läufer.}
 8. Qc2 {Dame und Läufer zielen gemeinsam auf h7 und verhindern Lf5.}
 Re8 {Der Turm besetzt die e-Linie und räumt f8. Entwickle den letzten Springer.}
 9. Nf3 {Die Rochade ist vorbereitet.}
 Nf8 {Der Springer deckt h7. Bring den König in Sicherheit.}
 10. O-O {Jetzt beginnt dein Spiel am Damenflügel.}
 c6 {Schwarz festigt d5. Genau den Bauern c6 willst du mit deinem b-Bauern angreifen.}
 11. Rab1 {[Minoritätsangriff] Der Turm unterstützt b4–b5. Nach dem Tausch auf c6 bleibt Schwarz eine Schwäche.})
4... Be7 {Schwarz hebt die Fesselung auf und bereitet die Rochade vor. Öffne deinen Königsläufer.}
(4... Nbd7 {Schwarz deckt den Springer f6 und stellt eine Falle: Nach cxd5 exd5 Sxd5 folgt Sxd5, Lxd8 Lb4+, und du verlierst eine Figur. Entwickle dich einfach weiter.}
 5. e3 {Solide: Der Läufer f1 wird frei.}
 c6 {Schwarz stützt d5 und macht der Dame den Weg nach a5 frei. Entwickle den Springer.}
 (5... Be7 {Schwarz hebt die Fesselung auf. Setze deine Entwicklung fort.}
  6. Nf3 {Der Springer kontrolliert e5.}
  O-O {Schwarz hat rochiert. Stelle den Turm auf die c-Linie.}
  7. Rc1 {Mit Zugumstellung ist die Hauptvariante erreicht.})
 6. Nf3 {Der Springer entwickelt sich.}
 Qa5 {[Cambridge-Springs-Variante] Die Dame fesselt den Springer c3 und nimmt den ungedeckten Läufer g5 ins Visier. Hebe die Fesselung auf.}
 7. Nd2 {Der Springer deckt den König, hebt die Fesselung auf und kontrolliert e4.}
 Bb4 {Schwarz erhöht den Druck auf c3. Decke den Springer mit der Dame.}
 8. Qc2 {Die Dame deckt c3.}
 O-O {Schwarz hat rochiert. Beende deine Entwicklung, aber achte weiter auf den Läufer g5.}
 9. Be2 {Die Rochade ist vorbereitet. Auf dxc4 kannst du auf f6 tauschen, damit g5 nicht hängt.})
5. e3 {Der Läufer f1 wird frei und d4 ist fest gedeckt.}
O-O {Schwarz hat rochiert. Entwickle deinen letzten Springer.}
6. Nf3 {Alle Leichtfiguren bis auf den Läufer f1 sind entwickelt.}
Nbd7 {[Orthodoxe Verteidigung] Schwarz entwickelt den Springer hinter die Bauern und plant c6. Stelle den Turm auf die Linie, die sich bald öffnet.}
(6... h6 {Schwarz befragt den Läufer. Halte die Fesselung aufrecht.}
 7. Bh4 {Der Läufer bleibt auf der Diagonale.}
 b6 {[Tartakower-Variante] Schwarz will den Problemläufer nach b7 entwickeln. Tausche im Zentrum, bevor er das schafft.}
 (7... Ne4 {[Lasker-Verteidigung] Schwarz bietet Figurentausch an, um seine enge Stellung zu entlasten. Tausche die Läufer.}
  8. Bxe7 {Der Läufertausch ist nicht zu vermeiden.}
  Qxe7 {Die Dame steht gut. Stelle den Turm auf die c-Linie.}
  9. Rc1 {Der Turm deckt c3 und steht auf der künftig offenen Linie.}
  c6 {Schwarz stützt d5. Entwickle den Läufer.}
  10. Bd3 {Der Läufer greift den Springer e4 an.}
  Nxc3 {Schwarz tauscht. Schlage mit dem Turm zurück.}
  11. Rxc3 {Der Turm steht aktiv auf der dritten Reihe.}
  dxc4 {Schwarz gibt das Zentrum auf. Nimm zurück.}
  12. Bxc4 {Du hast mehr Raum im Zentrum.}
  Nd7 {Schwarz bereitet e5 oder c5 vor. Rochiere.}
  13. O-O {Du stehst etwas freier und kannst mit Dc2 und Td1 weiterspielen.})
 8. cxd5 {Jetzt muss Schwarz sich entscheiden, womit er zurückschlägt.}
 Nxd5 {Schwarz tauscht Figuren, um sich zu entlasten. Tausche die Läufer.}
 9. Bxe7 {Der Läufertausch lenkt die Dame nach e7.}
 Qxe7 {Tausche auch die Springer, dann muss ein Bauer nach d5.}
 10. Nxd5 {Nach exd5 ist die Diagonale verstellt, auf die der schwarze Läufer über b7 wollte.}
 exd5 {Der Bauer d5 nimmt dem schwarzen Läufer die Sicht. Besetze die c-Linie.}
 11. Rc1 {Der Turm drückt auf c7.}
 Be6 {Schwarz deckt d5 und bereitet c5 vor. Bring die Dame an den Damenflügel.}
 12. Qa4 {Die Dame drückt auf a7 und erschwert die schwarze Entwicklung.}
 c5 {Schwarz befreit sich. Fessle den Bauern.}
 13. Qa3 {Die Dame fesselt den Bauern c5 an die Dame e7. Du übst dauerhaften Druck aus.})
7. Rc1 {Der Turm steht auf der c-Linie bereit und erschwert Schwarz den Befreiungszug c5.}
c6 {Schwarz festigt d5. Entwickle endlich den Königsläufer.}
(7... a6 {Schwarz plant dxc4 nebst b5 und c5. Lege die Struktur im Zentrum fest.}
 8. cxd5 {Der Zug a6 erweist sich jetzt als wenig nützlich.}
 exd5 {Es ist eine Abtauschstruktur entstanden. Stelle den Läufer auf die Diagonale nach h7.}
 9. Bd3 {Der Läufer zielt auf h7.}
 c6 {Schwarz stützt d5. Stelle die Dame hinter den Läufer.}
 10. Qc2 {Dame und Läufer zielen auf h7; danach rochierst du.})
8. Bd3 {Der Läufer steht auf der Diagonale nach h7.}
dxc4 {Schwarz nimmt erst jetzt, damit dein Läufer ein zweites Mal ziehen muss. Schlage zurück.}
9. Bxc4 {Der Läufer hat ein Tempo verloren, aber du beherrschst das Zentrum.}
Nd5 {Schwarz bietet Figurentausch an, um seine enge Stellung zu entlasten. Dem Tausch kannst du nicht gut ausweichen.}
10. Bxe7 {Der Läufertausch zieht die Dame nach e7.}
Qxe7 {Der Springer d5 will auf c3 tauschen. Bring den König in Sicherheit.}
11. O-O {König in Sicherheit, alle Figuren sind entwickelt.}
Nxc3 {Schwarz tauscht noch eine Figur. Schlage mit dem Turm zurück.}
12. Rxc3 {Der Turm steht aktiv und kann über die dritte Reihe schwenken.}
e5 {Schwarz befreit endlich seinen Läufer c8. Stelle die Dame auf die c-Linie.}
13. Qc2 {Die Dame verdoppelt mit dem Turm und zielt auf h7.}
exd4 {Schwarz tauscht im Zentrum. Schlage mit dem Bauern zurück.}
14. exd4 {Dein isolierter d-Bauer ist kein Nachteil: Du hast die e-Linie, aktive Figuren und die bessere Entwicklung.}
`
  });

  O.push({
    id: 'london', name: 'Londoner System', side: 'w', eco: 'D02, A46–A48', level: 1,
    tags: ['Fester Aufbau', 'Wenig Theorie', 'Für Einsteiger'],
    summary: 'Immer derselbe solide Aufbau: d4, Lf4, e3, c3, Sf3, Ld3 – egal, was Schwarz spielt.',
    idea: 'Du stellst deine Figuren nach einem festen Schema auf, fast unabhängig von den schwarzen Zügen. Der Läufer kommt nach f4, bevor e3 ihn einsperrt; die Bauern c3, d4 und e3 bilden ein stabiles Dreieck. Aus dieser sicheren Stellung heraus besetzt du e5 mit dem Springer und greifst am Königsflügel an.',
    plans: [
      'Den Springer auf e5 verankern und mit f4 stützen. Dahinter kommen Df3 und die Schwerfiguren zum Königsflügel.',
      'Den Läufer f4 erhalten: Auf Ld6 zieht er nach g3 zurück, sodass ein Tausch dir die h-Linie öffnet.',
      'Im Zentrum mit e3–e4 durchbrechen, wenn Schwarz passiv bleibt (vorher Te1 oder De2).',
      'Gegen den Königsläufer auf g7 ruhig mit h3, Le2 und kurzer Rochade aufbauen und am Damenflügel Raum gewinnen.'
    ],
    watch: [
      'Der Bauer b2 ist ungedeckt, sobald der Läufer c1 gezogen hat. Auf Db6 antwortest du mit Db3 oder Dc2.',
      'Nach c5 von Schwarz rechtzeitig c3 spielen, damit d4 gestützt ist und Db6 keine doppelte Drohung wird.',
      'Den Läufer f4 nicht durch Sh5 abtauschen lassen: h3 schafft ihm das Rückzugsfeld h2.'
    ],
    pgn: `
1. d4 {Du besetzt das Zentrum. Der Bauer ist von der Dame gedeckt und bildet die Basis deines Aufbaus.}
d5 {Schwarz besetzt ebenfalls das Zentrum. Jetzt kommt dein Markenzeichen: der Läufer vor die Bauernkette.}
(1... Nf6 {Schwarz entwickelt den Springer und hält sich alles offen. Dein Aufbau bleibt derselbe.}
 2. Bf4 {Der Läufer kommt heraus, bevor e3 ihn einsperrt.}
 d5 {Schwarz besetzt das Zentrum. Öffne den Königsläufer.}
 (2... g6 {Schwarz will den Läufer nach g7 stellen. Gegen diesen Aufbau stellst du dich ruhig und fest auf.}
  3. Nf3 {Der Springer kontrolliert e5.}
  Bg7 {Der Läufer zielt auf d4 und b2. Stütze dein Zentrum.}
  4. e3 {Der Bauer deckt d4 und f4.}
  O-O {Schwarz hat rochiert. Entwickle den Läufer bescheiden.}
  5. Be2 {Gegen den Aufbau mit g6 fände der Läufer auf der Diagonale b1–h7 kein Ziel. Auf e2 steht er solide.}
  d6 {Schwarz bereitet e5 vor und droht bald Sh5 mit Angriff auf deinen Läufer. Schaffe ihm ein Rückzugsfeld.}
  6. h3 {Der Läufer kann nach h2 ausweichen und bleibt dir erhalten.}
  Nbd7 {Schwarz unterstützt e5. Bring den König in Sicherheit.}
  7. O-O {Du stehst solide. Mit c4 oder c3 und a4 gewinnst du am Damenflügel Raum.})
 (2... e6 {Schwarz öffnet den Läufer f8 und hält d5 und c5 in Reserve. Baue dein Dreieck auf.}
  3. e3 {Der Königsläufer wird frei.}
  c5 {Schwarz greift d4 an. Entwickle den Springer zur Deckung.}
  4. Nf3 {Deckt d4 und kontrolliert e5.}
  Nc6 {Der Druck auf d4 wächst. Stütze den Bauern.}
  5. c3 {Das Dreieck c3–d4–e3 steht.}
  d5 {Schwarz besetzt nun doch das Zentrum. Entwickle den Damenspringer.}
  6. Nbd2 {Mit Zugumstellung ist die Hauptvariante erreicht.})
 3. e3 {Der Königsläufer wird frei. Damit bist du in der Hauptvariante.})
2. Bf4 {[Londoner System] Der Läufer steht außerhalb der Bauernkette aktiv und kontrolliert e5. Danach kommt e3.}
Nf6 {Schwarz entwickelt sich natürlich. Öffne nun deinen Königsläufer.}
(2... c5 {Schwarz greift d4 sofort an. Stütze den Bauern, statt zu schlagen.}
 3. e3 {Deckt d4 und öffnet den Läufer f1.}
 Nc6 {Schwarz erhöht den Druck auf d4. Vervollständige das Dreieck.}
 (3... cxd4 {Schwarz tauscht im Zentrum. Schlage mit dem e-Bauern zurück.}
  4. exd4 {Die e-Linie ist halboffen für dich, und dein Läufer f4 steht jetzt noch freier.}
  Nc6 {Schwarz greift d4 an. Decke den Bauern.}
  5. c3 {Der Bauer d4 ist fest gedeckt.}
  Nf6 {Schwarz entwickelt sich. Bring den Damenspringer heraus.}
  6. Nd2 {Der Springer lässt dem c-Bauern die Deckung von d4 und geht später nach f3.}
  Bf5 {Schwarz entwickelt den Läufer aktiv – dadurch ist b7 ungedeckt. Entwickle erst den zweiten Springer.}
  7. Ngf3 {Beide Springer sind entwickelt.}
  e6 {Schwarz öffnet den Läufer f8. Greife den schwachen Punkt b7 an.}
  8. Qb3 {Die Dame greift b7 an und zwingt Schwarz zu einem Verteidigungszug.})
 4. c3 {Das Dreieck steht, d4 ist sicher.}
 Nf6 {Schwarz entwickelt den Springer. Setze deinen Aufbau fort.}
 5. Nd2 {Mit Zugumstellung ist die Hauptvariante erreicht.})
(2... Bf5 {Schwarz ahmt dich nach und entwickelt ebenfalls den Läufer nach außen. Du kannst die weißfeldrigen Läufer einfach tauschen.}
 3. e3 {Öffnet den Läufer f1.}
 e6 {Schwarz öffnet den Königsläufer. Biete den Läufertausch an.}
 4. Bd3 {Der Tausch nimmt Schwarz seine aktivste Figur.}
 Bxd3 {Schwarz tauscht. Schlage mit der Dame zurück.}
 5. Qxd3 {Die Dame steht gut entwickelt.}
 Nf6 {Schwarz entwickelt sich. Zieh nach.}
 6. Nf3 {Der Springer kontrolliert e5.}
 Bd6 {Schwarz bietet auch den Tausch der anderen Läufer an. Du kannst ihn annehmen.}
 7. Bxd6 {Nach dem Tausch bleibt eine ruhige, gleichmäßige Stellung.}
 Qxd6 {Die Stellung ist symmetrisch. Rochiere.}
 8. O-O {Mit c4 oder Sbd2 und e4 kämpfst du danach um Raumvorteil.})
(2... e6 {Schwarz baut sich solide auf und will den Läufer nach d6 stellen. Dein Aufbau bleibt gleich.}
 3. e3 {Öffnet den Läufer f1.}
 Bd6 {Schwarz bietet Läufertausch an. Weiche so aus, dass ein Tausch dir nützt.}
 4. Bg3 {Tauscht Schwarz hier, öffnet sich für deinen Turm die h-Linie.}
 Nf6 {Schwarz entwickelt sich. Bring den Damenspringer heraus.}
 5. Nd2 {Der Springer unterstützt später e4.}
 O-O {Schwarz hat rochiert. Stelle den Läufer auf die Diagonale zum König.}
 6. Bd3 {Der Läufer zielt auf h7.}
 c5 {Schwarz greift d4 an. Stütze den Bauern.}
 7. c3 {Das Dreieck steht.}
 Nc6 {Schwarz hat sich vollständig aufgebaut. Entwickle den letzten Springer.}
 8. Ngf3 {Mit Zugumstellung ist die Hauptvariante erreicht.})
3. e3 {Der Bauer deckt d4 und den Läufer f4 und öffnet den Königsläufer.}
c5 {Schwarz greift d4 an und macht der Dame den Weg nach b6 frei. Stütze dein Zentrum.}
(3... e6 {Schwarz öffnet den Königsläufer. Entwickle den Damenspringer.}
 4. Nd2 {Der Springer steht bereit für e4 oder geht später nach f3.}
 c5 {Schwarz greift d4 an. Stütze den Bauern.}
 5. c3 {Das Dreieck c3–d4–e3 steht.}
 Nc6 {Schwarz erhöht den Druck. Entwickle den Königsspringer.}
 6. Ngf3 {Mit Zugumstellung ist die Hauptvariante erreicht.})
(3... Bf5 {Schwarz entwickelt den Läufer nach außen. Dadurch fehlt der Schutz von b7 – das kannst du mit c4 und Db3 ausnutzen.}
 4. c4 {Hier ist der aktive Zug besser als c3: Du greifst d5 an und öffnest der Dame den Weg nach b3.}
 e6 {Schwarz stützt d5. Entwickle den Springer mit Druck auf d5.}
 5. Nc3 {Der Springer greift d5 an.}
 c6 {Schwarz festigt d5. Jetzt kommt die Dame.}
 6. Qb3 {Die Dame greift b7 an.}
 Qb6 {Schwarz deckt b7 und bietet Damentausch an. Gewinne erst Raum.}
 7. c5 {Der Bauer vertreibt die Dame. Tauscht sie auf b3, öffnet sich deine a-Linie.}
 Qxb3 {Schwarz tauscht die Damen. Schlage mit dem a-Bauern zurück.}
 8. axb3 {Der Turm a1 hat eine halboffene Linie, und mit b4–b5 rollst du am Damenflügel an.})
(3... g6 {Schwarz stellt den Läufer nach g7. Baue dich ruhig auf.}
 4. Nf3 {Der Springer kontrolliert e5.}
 Bg7 {Der Läufer zielt auf d4. Sichere deinem Läufer f4 ein Rückzugsfeld.}
 5. h3 {Auf Sh5 kann der Läufer nun nach h2 ausweichen.}
 O-O {Schwarz hat rochiert. Entwickle den Königsläufer.}
 6. Be2 {Bescheiden, aber solide.}
 c5 {Schwarz greift d4 an. Stütze den Bauern.}
 7. c3 {d4 ist gesichert.}
 Nc6 {Schwarz ist entwickelt. Rochiere.}
 8. O-O {Du stehst sicher; Sbd2 folgt.})
4. c3 {Das Dreieck c3–d4–e3 ist komplett. Die Dame kann jetzt nach b3 oder c2, falls b2 angegriffen wird.}
Nc6 {Schwarz erhöht den Druck auf d4. Entwickle den Damenspringer.}
(4... Qb6 {Die Dame greift den ungedeckten Bauern b2 an. Stelle ihr deine Dame entgegen.}
 5. Qb3 {Deckt b2 und bietet Damentausch an. Tauscht Schwarz, öffnet sich deine a-Linie.}
 c4 {Schwarz vertreibt deine Dame mit Tempo. Weiche so aus, dass b2 gedeckt bleibt.}
 (5... Qxb3 {Schwarz tauscht die Damen. Schlage mit dem a-Bauern zurück.}
  6. axb3 {Die a-Linie ist halboffen für deinen Turm.}
  cxd4 {Schwarz tauscht im Zentrum. Schlage mit dem e-Bauern zurück.}
  7. exd4 {Deine Bauernstruktur ist gesund, deine Figuren haben freie Bahn.}
  Nc6 {Schwarz entwickelt sich. Bring den Springer heraus.}
  8. Nf3 {Du hast ein angenehmes Endspiel mit aktivem Turm auf der a-Linie.})
 6. Qc2 {Die Dame deckt b2. Spielt Schwarz jetzt Lf5, schlägst du einfach: Nach Dxf5 Dxb2 setzt Dc8 matt.})
5. Nd2 {Der Springer geht nach d2 statt c3, damit der c-Bauer d4 stützen kann. Er unterstützt später e4.}
e6 {Schwarz öffnet den Läufer f8 und schließt dafür den Läufer c8 ein. Entwickle den Königsspringer.}
(5... cxd4 {Schwarz tauscht im Zentrum. Schlage mit dem e-Bauern zurück.}
 6. exd4 {Dein Läufer f4 und die halboffene e-Linie machen die Stellung angenehm.}
 Bf5 {Schwarz entwickelt den Läufer aktiv; b7 ist jetzt ungedeckt. Entwickle zuerst den Springer.}
 7. Ngf3 {Beide Springer sind im Spiel.}
 e6 {Schwarz öffnet den Königsläufer. Greife b7 an.}
 8. Qb3 {Die Dame greift b7 an und stört die schwarze Entwicklung.})
6. Ngf3 {Beide Springer stehen. Der Springer f3 will nach e5.}
Bd6 {Schwarz bietet den Tausch der schwarzfeldrigen Läufer an. Weiche so aus, dass ein Tausch dir die h-Linie öffnet.}
(6... Be7 {Schwarz stellt den Läufer bescheiden auf und lässt deinen Läufer f4 in Ruhe. Entwickle den Königsläufer.}
 7. Bd3 {Der Läufer zielt auf h7.}
 O-O {Schwarz hat rochiert. Zieh nach.}
 8. O-O {König in Sicherheit.}
 b6 {Schwarz will den Läufer nach b7 entwickeln. Besetze das Feld e5.}
 9. Ne5 {Der Springer steht im Zentrum stark.}
 Bb7 {Schwarz ist entwickelt. Bring die Dame zum Königsflügel.}
 10. Qf3 {Die Dame unterstützt den Angriff; Dh3 und Sdf3 können folgen.})
7. Bg3 {Der Läufer bleibt auf der Diagonale. Tauscht Schwarz auf g3, schlägst du mit dem h-Bauern und dein Turm h1 wird aktiv.}
O-O {Schwarz hat rochiert. Stelle deinen Läufer auf die Diagonale zum König.}
(7... Bxg3 {Schwarz tauscht. Schlage mit dem h-Bauern zurück.}
 8. hxg3 {Die h-Linie ist für deinen Turm geöffnet. Rochiert Schwarz kurz, steht er schon im Angriff.}
 Qd6 {Die Dame steht zentral und bereitet e5 vor. Entwickle den Läufer.}
 9. Bd3 {Der Läufer zielt auf h7, das auch dein Turm im Visier hat.})
8. Bd3 {Der Läufer zielt auf h7. Deine Entwicklung ist fast abgeschlossen.}
b6 {Schwarz will den eingesperrten Läufer über b7 entwickeln. Nutze die Zeit, um das Feld e5 zu besetzen.}
(8... Qe7 {Schwarz bereitet e5 vor, um sich zu befreien. Besetze das Feld selbst.}
 9. Ne5 {Der Springer blockiert den e-Bauern und steht stark.}
 Bxe5 {Schwarz beseitigt den Springer. Schlage mit dem Bauern zurück.}
 (9... Nd7 {Schwarz greift den Springer e5 an, lässt dabei aber seinen Königsflügel ohne Verteidiger. Tausche zuerst die Figuren ab.}
  10. Nxd7 {Der Springer f6 war der wichtigste Verteidiger von h7 – jetzt ist er weg.}
  Bxd7 {Schwarz schlägt zurück. Tausche auch die Läufer.}
  11. Bxd6 {Die Dame wird nach d6 gelenkt.}
  Qxd6 {Jetzt lockst du die Dame auf ein ungünstiges Feld.}
  12. dxc5 {Der Bauer greift die Dame an.}
  Qxc5 {Die Dame steht auf c5 ungedeckt, und h7 deckt nur noch der König. Das erlaubt ein bekanntes Opfer.}
  13. Bxh7+ {Das Läuferopfer zieht den König heraus.}
  Kxh7 {Der König hat genommen. Gib Schach mit der Dame.}
  14. Qh5+ {Die Dame steht auf h5 dem König gegenüber und schielt entlang der fünften Reihe auf c5.}
  Kg8 {Der König geht zurück. Jetzt kommt der entscheidende Springerzug.}
  15. Ne4 {Der Springer greift die Dame an und droht Sg5 mit Matt auf h7. Schlägt der Bauer d5 den Springer, hängt die Dame c5.})
 10. dxe5 {Der Bauer vertreibt den Springer f6, den wichtigsten Verteidiger des Königs.}
 Nd7 {Der Springer weicht aus und greift e5 an. Stütze den Bauern.}
 11. f4 {Der Bauer e5 steht fest und gibt dir Raum für einen Angriff am Königsflügel.})
9. Ne5 {Der Springer besetzt den Vorposten. Mit f4 wird er dort unverrückbar.}
(9. O-O {Die ruhigere Alternative: erst rochieren, dann im Zentrum mit e4 spielen statt am Königsflügel anzugreifen.}
 Bb7 {Schwarz hat seinen Läufer entwickelt. Bereite e4 vor.}
 10. Qe2 {Die Dame unterstützt e4 und verbindet die Türme.})
9... Bb7 {Schwarz hat den Läufer entwickelt. Verankere deinen Springer.}
10. f4 {Der Bauer stützt e5. Die Aufstellung mit d4, e3, f4 und Se5 heißt auch Stonewall-Angriff.}
Ne7 {Der Springer macht dem Läufer b7 die Diagonale frei und will über f5 deinen Läufer g3 angreifen. Bring die Dame zum Königsflügel.}
11. Qf3 {Die Dame nimmt dem Springer das Feld e4 und bereitet g4 vor.}
Nf5 {Der Springer greift den Läufer g3 und e3 an. Zieh den Läufer zurück.}
12. Bf2 {Der Läufer deckt e3 und bleibt erhalten. Der Springer f5 steht jetzt selbst unsicher.}
Be7 {Schwarz macht dem Springer das Rückzugsfeld d6 frei. Vertreibe ihn.}
13. g4 {Der Bauer jagt den Springer weg und eröffnet den Angriff am Königsflügel. Dein König steht hinter dem festen Bauernzentrum vorerst sicher.}
`
  });

  O.push({
    id: 'englisch', name: 'Englische Eröffnung', side: 'w', eco: 'A10–A39', level: 3,
    tags: ['Flankeneröffnung', 'Strategisch', 'Flexibel'],
    summary: 'Mit c4 und dem Läufer auf g2 das Zentrum von der Seite kontrollieren und am Damenflügel angreifen.',
    idea: 'Du besetzt das Zentrum nicht sofort mit Bauern, sondern kontrollierst das Feld d5 mit c4, Sc3 und dem Läufer auf g2. Nach 1...e5 spielst du eine Sizilianische Verteidigung mit vertauschten Farben und einem Zug mehr. Die Stellungen verlangen Geduld: Du gewinnst langsam Raum am Damenflügel und nutzt die lange Diagonale.',
    plans: [
      'Am Damenflügel expandieren: a3, Tb1 und b4–b5 vertreiben den Springer c6 und öffnen Linien.',
      'Die lange Diagonale h1–a8 nutzen: Der Läufer g2 drückt auf b7 und unterstützt jeden Vorstoß am Damenflügel.',
      'Springermanöver zum Feld c5 (Sf3–d2–b3 oder Sc3–e4–c5), wo der Springer die schwarze Stellung stört.',
      'Die halboffene c-Linie mit Tc1 und Dc2 besetzen und Druck auf c7 ausüben.',
      'Gegen einen Königsläufer auf g7 mit e4 und Sge2 einen festen Aufbau wählen und f4 oder b4 vorbereiten.'
    ],
    watch: [
      'Ein schwarzer Springer auf d4 ist lästig. Schlage ihn nicht vorschnell, sondern vertreibe ihn mit e3 oder umgehe ihn mit Sd2.',
      'Nach b4–b5 nicht gierig auf e5 schlagen: Der Springer f3 wird oft für die Deckung von d4 und e2 gebraucht.',
      'Den Vorstoß e5–e4 von Schwarz im Blick behalten: Er vertreibt den Springer f3 und nimmt dir Raum.'
    ],
    pgn: `
1. c4 {Der Bauer kontrolliert d5 von der Flanke aus. Du legst dich im Zentrum noch nicht fest und wartest ab, wie Schwarz sich aufbaut.}
e5 {[Sizilianisch im Anzug] Schwarz besetzt das Zentrum. Du spielst jetzt eine Sizilianische Verteidigung mit vertauschten Farben und einem Mehrtempo. Verstärke die Kontrolle über d5.}
(1... Nf6 {Schwarz entwickelt den Springer und hält sich alles offen. Entwickle ebenfalls.}
 2. Nc3 {Der Springer kontrolliert d5 und e4.}
 e5 {Schwarz besetzt das Zentrum. Bereite die Entwicklung des Läufers nach g2 vor.}
 (2... e6 {Schwarz will d5 spielen. Du kannst in ein Damengambit überleiten.}
  3. Nf3 {Der Springer entwickelt sich und kontrolliert e5.}
  d5 {Schwarz besetzt das Zentrum. Stelle deinen d-Bauern daneben.}
  4. d4 {Jetzt steht ein abgelehntes Damengambit auf dem Brett.}
  Be7 {Schwarz bereitet die Rochade vor. Entwickle den Läufer, bevor du e3 spielst.}
  5. Bg5 {Der Läufer drückt auf f6 und damit auf d5.}
  O-O {Schwarz hat rochiert. Öffne den Königsläufer.}
  6. e3 {Solide Entwicklung; es folgen Tc1 und Ld3.})
 (2... g6 {Schwarz stellt den Läufer nach g7. Dagegen ist ein fester Aufbau mit e4 gut.}
  3. g3 {Dein Läufer kommt ebenfalls auf die lange Diagonale.}
  Bg7 {Der Läufer zielt auf dein Zentrum. Entwickle deinen.}
  4. Bg2 {Der Läufer kontrolliert d5 und e4.}
  O-O {Schwarz hat rochiert. Besetze das Zentrum.}
  5. e4 {[Botwinnik-Aufbau] Die Bauern c4 und e4 nehmen d5 fest in den Griff. Das Feld d4 wird dafür etwas schwach.}
  d6 {Schwarz bereitet e5 oder c5 vor. Entwickle den Springer so, dass der f-Bauer frei bleibt.}
  6. Nge2 {Von e2 aus deckt der Springer d4 und lässt f4 offen.}
  e5 {Schwarz legt das Zentrum fest. Rochiere.}
  7. O-O {Dein Aufbau steht. Mit d3, f4 oder Tb1 und b4 kannst du an beiden Flügeln spielen.})
 (2... c5 {Schwarz spielt symmetrisch und will d5 durchsetzen. Entwickle den Läufer nach g2.}
  3. g3 {Der Läufer wird auf d5 zielen.}
  d5 {Schwarz öffnet das Zentrum. Tausche.}
  4. cxd5 {Du tauschst einen Flügelbauern gegen einen Zentrumsbauern.}
  Nxd5 {Der Springer steht zentral, aber in der Schusslinie deines Läufers. Entwickle ihn.}
  5. Bg2 {Der Läufer greift den Springer d5 an.}
  Nc7 {Der Springer weicht aus und stützt später e5. Entwickle dich weiter.}
  6. Nf3 {Der Springer kontrolliert e5 und d4.}
  Nc6 {Schwarz entwickelt sich. Rochiere.}
  7. O-O {König in Sicherheit.}
  e5 {Schwarz baut eine Klammer mit c5 und e5 auf. Unterlaufe sie von der Seite.}
  8. d3 {Öffnet den Läufer c1 und bereitet das Springermanöver nach c4 vor.}
  Be7 {Schwarz will rochieren. Schicke den Springer auf die Reise.}
  9. Nd2 {Der Springer geht nach c4 und macht dem Läufer g2 die Diagonale frei.})
 3. g3 {Mit Zugumstellung ist die Hauptvariante erreicht: Der Läufer kommt nach g2.})
(1... c5 {[Symmetrievariante] Schwarz ahmt dich nach und kontrolliert d4. Entwickle dich ruhig weiter.}
 2. Nc3 {Der Springer kontrolliert d5.}
 Nc6 {Schwarz bleibt symmetrisch. Bereite den Läufer auf g2 vor.}
 3. g3 {Der Läufer kommt auf die lange Diagonale.}
 g6 {Schwarz macht dasselbe. Setze die Entwicklung fort.}
 4. Bg2 {Der Läufer zielt auf d5 und b7.}
 Bg7 {Die Stellung ist völlig symmetrisch. Entwickle den Königsspringer.}
 5. Nf3 {Der Springer bereitet d4 vor.}
 Nf6 {Schwarz entwickelt sich ebenfalls. Rochiere.}
 (5... e5 {Schwarz nimmt d4 fest unter Kontrolle und gibt dafür das Feld d5 preis. Rochiere.}
  6. O-O {König in Sicherheit.}
  Nge7 {Der Springer lässt dem Läufer g7 die Diagonale frei. Öffne deinen Läufer c1.}
  7. d3 {Der Läufer c1 wird frei.}
  O-O {Schwarz hat rochiert. Beginne dein Spiel am Damenflügel.}
  8. a3 {Bereitet Tb1 und b4 vor.})
 6. O-O {König in Sicherheit. Jetzt bist du mit dem Zentrumsvorstoß zuerst dran.}
 O-O {Schwarz hat rochiert. Brich die Symmetrie im Zentrum.}
 7. d4 {Du öffnest das Zentrum und nutzt dein Mehrtempo.}
 cxd4 {Schwarz tauscht. Schlage mit dem Springer zurück.}
 8. Nxd4 {Der Springer steht zentral, der Läufer g2 hat freie Sicht.}
 Nxd4 {Schwarz tauscht die Springer und holt deine Dame ins Zentrum.}
 9. Qxd4 {Die Dame steht zentral. Achte auf Abzüge des Springers f6 mit Angriff des Läufers g7.}
 d6 {Schwarz öffnet den Läufer c8 und droht mit einem Springerabzug Zeit zu gewinnen. Zieh die Dame vorsorglich weg.}
 10. Qd3 {Die Dame steht sicher und behält Einfluss auf d5. Du hast etwas mehr Raum.})
(1... e6 {Schwarz bereitet d5 vor. Du kannst in ein Damengambit überleiten.}
 2. Nc3 {Der Springer kontrolliert d5.}
 d5 {Schwarz besetzt das Zentrum. Stelle den d-Bauern daneben.}
 3. d4 {Damit steht ein abgelehntes Damengambit auf dem Brett.}
 Nf6 {Schwarz deckt d5. Entwickle den Springer.}
 4. Nf3 {Der Springer kontrolliert e5.}
 Be7 {Schwarz bereitet die Rochade vor. Entwickle den Läufer nach außen.}
 5. Bg5 {Der Läufer drückt auf f6.}
 O-O {Schwarz hat rochiert. Öffne den Königsläufer.}
 6. e3 {Solide Entwicklung; Tc1 und Ld3 folgen.})
2. Nc3 {Der Springer verstärkt die Kontrolle über d5 und e4.}
Nf6 {Schwarz entwickelt sich und bereitet d5 vor. Bring deinen Läufer auf die lange Diagonale.}
(2... Nc6 {[Geschlossene Variante] Schwarz entwickelt den Damenspringer zuerst und verzichtet auf ein schnelles d5. Baue dich mit g3 und Lg2 auf.}
 3. g3 {Der Läufer kommt nach g2.}
 g6 {Schwarz stellt seinen Läufer ebenfalls auf die lange Diagonale. Entwickle deinen.}
 4. Bg2 {Der Läufer kontrolliert d5.}
 Bg7 {Schwarz zielt auf deinen Damenflügel. Öffne den Läufer c1.}
 5. d3 {Solide; der Läufer c1 wird frei.}
 d6 {Schwarz öffnet den Läufer c8 und will am Königsflügel mit f5 spielen. Dein Spiel liegt am Damenflügel.}
 6. Rb1 {Der Turm verlässt die Diagonale des Läufers g7 und unterstützt b4.}
 a5 {Schwarz bremst b4. Bereite den Vorstoß erneut vor.}
 7. a3 {Jetzt ist b4 wieder möglich.}
 Nf6 {Schwarz entwickelt sich. Stoße am Damenflügel vor.}
 8. b4 {Du gewinnst Raum; die a-Linie wird sich öffnen.}
 axb4 {Schwarz tauscht. Schlage zurück.}
 9. axb4 {Dein b-Bauer kann weiter vorrücken.}
 O-O {Schwarz hat rochiert. Vertreibe den Springer c6.}
 10. b5 {Der Springer muss weichen, und dein Läufer g2 drückt auf b7.})
3. g3 {Der Läufer wird auf g2 die lange Diagonale beherrschen und d5 kontrollieren.}
(3. Nf3 {Die Alternative: Du greifst e5 sofort an und entwickelst den Springer zuerst. Meist entstehen dieselben Stellungen wie nach g3.}
 Nc6 {[Vierspringervariante] Schwarz deckt e5. Bereite jetzt den Läufer auf g2 vor.}
 4. g3 {Der Läufer kommt nach g2.}
 d5 {Schwarz öffnet das Zentrum. Tausche.}
 (4... Bb4 {Schwarz entwickelt den Läufer aktiv und will auf c3 tauschen. Entwickle dich weiter.}
  5. Bg2 {Der Läufer steht auf der langen Diagonale.}
  O-O {Schwarz hat rochiert. Zieh nach.}
  6. O-O {König in Sicherheit.}
  e4 {Schwarz vertreibt den Springer f3 und gewinnt Raum. Der Springer hat ein aktives Feld.}
  7. Ng5 {Der Springer greift den vorgerückten Bauern e4 an.}
  Bxc3 {Schwarz tauscht den Springer, der ebenfalls e4 angriff. Schlage mit dem b-Bauern zurück.}
  8. bxc3 {Du hast das Läuferpaar und die halboffene b-Linie.}
  Re8 {Der Turm deckt e4. Greife den Bauern mit dem f-Bauern an.}
  9. f3 {Du öffnest die f-Linie und die Diagonalen deiner Läufer.})
 5. cxd5 {Du tauschst einen Flügelbauern gegen einen Zentrumsbauern.}
 Nxd5 {Der Springer steht zentral. Entwickle den Läufer mit Angriff auf ihn.}
 6. Bg2 {Der Läufer greift d5 an.}
 Nb6 {Der Springer weicht aus. Rochiere.}
 7. O-O {König in Sicherheit.}
 Be7 {Schwarz bereitet die Rochade vor. Öffne den Läufer c1.}
 8. d3 {Mit Zugumstellung ist die Hauptvariante erreicht.})
3... d5 {Schwarz öffnet das Zentrum wie Weiß im offenen Sizilianer. Tausche auf d5.}
(3... Bb4 {Schwarz entwickelt den Läufer und droht, auf c3 zu tauschen und dir Doppelbauern zu geben. Entwickle dich einfach weiter.}
 4. Bg2 {Der Läufer steht auf der langen Diagonale.}
 O-O {Schwarz hat rochiert. Besetze das Zentrum.}
 5. e4 {Der Bauer kontrolliert d5 und f5 und verhindert e5–e4.}
 Bxc3 {Schwarz tauscht, bevor du mit Sge2 den Doppelbauern vermeidest. Schlage mit dem b-Bauern zurück.}
 6. bxc3 {Der Bauer stützt d4. Du hast das Läuferpaar.}
 c6 {Schwarz bereitet d5 vor. Entwickle den Springer.}
 7. Ne2 {Der Springer lässt den f-Bauern und den Läufer g2 frei.}
 d5 {Schwarz greift dein Zentrum an. Tausche zweimal.}
 8. cxd5 {Der erste Tausch.}
 cxd5 {Schwarz hält das Zentrum. Tausche noch einmal.}
 9. exd5 {Die Stellung öffnet sich für dein Läuferpaar.}
 Nxd5 {Der Springer steht zentral. Rochiere.}
 10. O-O {Dein Läuferpaar und die halboffene b-Linie gleichen die Bauernschwächen aus.})
(3... c6 {[Keres-System] Schwarz will mit d5 ein breites Zentrum aufbauen. Greife e5 an, bevor es dazu kommt.}
 4. Nf3 {Der Springer greift e5 an und provoziert den Bauern nach vorn.}
 e4 {Der Bauer vertreibt deinen Springer. Er hat ein gutes Zentralfeld.}
 5. Nd4 {Der Springer steht zentral. Der Bauer e4 ist weit vorgerückt und kann schwach werden.}
 d5 {Schwarz stützt e4. Tausche auf d5.}
 6. cxd5 {Du lockerst das schwarze Zentrum.}
 Qb6 {Die Dame greift den Springer d4 an, bevor Schwarz zurückschlägt. Zieh ihn weg.}
 7. Nb3 {Der Springer steht sicher.}
 cxd5 {Schwarz hat ein Bauernzentrum, das du angreifen kannst. Entwickle den Läufer.}
 8. Bg2 {Der Läufer drückt auf d5 und e4. Mit d3 greifst du das Zentrum als Nächstes an.})
(3... Nc6 {Schwarz entwickelt den zweiten Springer und verzichtet vorerst auf d5. Setze deinen Aufbau fort.}
 4. Bg2 {Der Läufer kontrolliert d5.}
 Bc5 {Der Läufer zielt auf f2 und d4. Nimm ihm die Diagonale.}
 5. e3 {Der Bauer stumpft den Läufer c5 ab und bereitet d4 vor.}
 d6 {Schwarz öffnet den Läufer c8. Entwickle den Springer hinter die Bauern.}
 6. Nge2 {Der Springer unterstützt d4, ohne den Läufer g2 zu verstellen.}
 a6 {Schwarz sichert seinem Läufer das Rückzugsfeld a7. Rochiere.}
 7. O-O {König in Sicherheit.}
 O-O {Schwarz hat rochiert. Jetzt ist der Zentrumsvorstoß vorbereitet.}
 8. d4 {Du gewinnst mit Tempo Raum im Zentrum.})
4. cxd5 {Du tauschst deinen c-Bauern gegen den wertvolleren d-Bauern und öffnest die c-Linie.}
Nxd5 {Der Springer steht im Zentrum, aber genau auf der Diagonale, die dein Läufer gleich besetzt.}
5. Bg2 {Der Läufer greift den Springer d5 an, der nur von der Dame gedeckt ist.}
Nb6 {Der Springer weicht aus, damit Schwarz nicht auf c3 tauschen oder d5 decken muss. Entwickle den Königsspringer.}
(5... Be6 {Schwarz deckt den Springer mit dem Läufer. Entwickle dich weiter.}
 6. Nf3 {Der Springer greift e5 an.}
 Nc6 {Schwarz deckt e5. Rochiere.}
 7. O-O {König in Sicherheit.}
 Nb6 {Der Springer zieht sich doch zurück. Öffne den Läufer c1.}
 8. d3 {Der Läufer c1 wird frei.}
 Be7 {Schwarz bereitet die Rochade vor. Beginne am Damenflügel.}
 9. a3 {Bereitet b4 vor. Nach der schwarzen Rochade ist die Hauptvariante erreicht.})
6. Nf3 {Der Springer greift e5 an und macht die Rochade frei.}
Nc6 {Schwarz deckt e5 und entwickelt sich. Bring den König in Sicherheit.}
7. O-O {König in Sicherheit, der Turm steht bereit.}
Be7 {Schwarz bereitet die Rochade vor. Öffne deinen Damenläufer.}
8. d3 {Der Bauer öffnet den Läufer c1 und kontrolliert e4.}
O-O {Beide Seiten sind entwickelt. Jetzt beginnt dein Spiel am Damenflügel.}
9. a3 {Bereitet b4 vor. Der b-Bauer soll den Springer c6 vertreiben und dem Läufer g2 die Diagonale öffnen.}
Be6 {Der Läufer steht aktiv und kontrolliert d5 und c4. Setze deinen Plan fort.}
(9... a5 {Schwarz verhindert b4. Entwickle den Läufer und nimm das Feld c5 ins Visier.}
 10. Be3 {Der Läufer zielt auf b6 und c5.}
 Be6 {Schwarz entwickelt den Läufer. Besetze die halboffene c-Linie.}
 11. Rc1 {Der Turm drückt auf der c-Linie; Sa4–c5 kann folgen.})
(9... Re8 {Schwarz stellt den Turm auf die e-Linie und will den Läufer nach f8 zurückziehen. Stoße am Damenflügel vor.}
 10. b4 {Du gewinnst Raum und drohst b5.}
 Bf8 {Der Läufer deckt den Königsflügel und gibt dem Turm die e-Linie. Entwickle deinen Läufer.}
 11. Bb2 {Der Läufer drückt auf e5.})
10. b4 {Du drohst b5, um den Springer c6 zu vertreiben, der e5 deckt.}
a5 {Schwarz greift deinen b-Bauern an, um den Damenflügel aufzulösen. Zieh vorbei.}
(10... f6 {Schwarz deckt e5 fest mit dem Bauern. Entwickle den Läufer.}
 11. Bb2 {Der Läufer steht auf der langen Diagonale bereit.}
 Qd7 {Schwarz verbindet die Türme und plant Lh3. Bring den Springer zum Feld c5.}
 12. Ne4 {Der Springer zielt auf c5, wo er den Läufer e6 und b7 angreift.})
(10... Nd4 {Der Springer besetzt das Zentralfeld d4. Schlage nicht auf e5, sondern entwickle dich.}
 11. Bb2 {Der Läufer greift den Springer d4 an.}
 Nxf3+ {Schwarz tauscht die Springer. Schlage mit dem Läufer zurück.}
 12. Bxf3 {Der Läufer greift b7 an.}
 c6 {Schwarz schließt die Diagonale. Bring den Springer nach c5.}
 13. Ne4 {Der Springer geht nach c5 und setzt den Damenflügel unter Druck.})
11. b5 {Der Bauer vertreibt den Springer und gewinnt Raum.}
Nd4 {Der Springer springt ins Zentrum und bietet Tausch an. Den Tausch auf d4 solltest du vermeiden – und e5 ist vergiftet.}
12. Nd2 {Der Springer weicht dem Tausch aus und öffnet den Läufer g2: Jetzt hängt b7, und e3 droht den Springer d4 zu vertreiben.}
`
  });
})(typeof self !== 'undefined' ? self : globalThis);
