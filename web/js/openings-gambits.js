/* Schachcoach – Gambits für Weiß.
 * Ein Gambit opfert in der Eröffnung Material (meist einen Bauern) für schnellere Entwicklung,
 * offene Linien und Angriff. Format wie in openings-white.js: kommentierte Zugbäume in deutscher Du-Form. */
(function (root) {
  const O = root.SC_OPENINGS = root.SC_OPENINGS || [];

  // Wiederkehrende Abweichungen von Schwarz im zweiten Zug
  const RUSSISCH = `
(2... Nf6 {[Russische Verteidigung] Schwarz deckt e5 nicht, sondern greift selbst e4 an. Dein Gambit kommt so nicht aufs Brett – nimm den Bauern und spiele ruhig weiter.}
 3. Nxe5 {Du nimmst den Bauern. Schwarz bekommt ihn zurück, aber du behältst einen kleinen Entwicklungsvorsprung.}
 d6 {Schwarz vertreibt zuerst deinen Springer. Sofort Sxe4 wäre wegen De2 ein Fehler.}
 4. Nf3 {Der Springer geht auf sein bestes Feld zurück. Dass jetzt e4 hängt, ist eingeplant.}
 Nxe4 {Schwarz stellt das Material wieder her. Den Springer im Zentrum kannst du unter Druck setzen.}
 5. d4 {Du baust dein Zentrum auf und öffnest den Läufer c1.}
 d5 {Schwarz stützt den Springer e4. Entwickle mit Angriff auf ihn.}
 6. Bd3 {Der Läufer entwickelt sich und greift den Springer e4 an. Danach folgt die Rochade.})`;
  const PHILIDOR = `
(2... d6 {[Philidor-Verteidigung] Schwarz deckt e5 mit dem Bauern und sperrt dabei seinen Läufer f8 ein. Nimm dir sofort das Zentrum.}
 3. d4 {Du greifst e5 ein zweites Mal an und öffnest die Stellung.}
 exd4 {Schwarz gibt das Zentrum auf. Du bekommst eine Figur auf d4 und freies Spiel.}
 4. Nxd4 {Der Springer steht zentral. Du hast mehr Raum.}
 Nf6 {Schwarz entwickelt mit Angriff auf e4. Decke den Bauern mit einem Entwicklungszug.}
 5. Nc3 {Der Springer deckt e4 und kontrolliert d5.}
 Be7 {Schwarz entwickelt bescheiden und will rochieren. Entwickle weiter.}
 6. Bc4 {Der Läufer zielt auf f7. Danach rochierst du kurz.})`;

  // Gemeinsame Hauptvariante: Zweispringerspiel mit 4. d4 (entsteht aus dem Schottischen Gambit und aus 3. Lc4 Sf6)
  const MODERN_E5 = `
5. e5 {Der Bauer vertreibt den Springer. Schwarz antwortet am besten mit einem Gegenschlag im Zentrum.}
d5 {Schwarz greift deinen Läufer an, statt den Springer zu ziehen. Der Läufer weicht mit einer Fesselung aus.}
(5... Ng4 {Der Springer weicht nach g4 aus und greift e5 an. Rochiere – der Bauer läuft dir nicht weg.}
 6. O-O {Dein König ist sicher, und der Turm kann auf die e-Linie. Schlägt Schwarz auf e5, gewinnt die Fesselung auf der e-Linie Material zurück.}
 d6 {Schwarz greift e5 mit dem Bauern an. Tausche und öffne die e-Linie.}
 7. exd6 {Die e-Linie ist offen, und der schwarze König steht noch in der Mitte.}
 Bxd6 {Schwarz schlägt zurück und entwickelt. Gib Schach.}
 8. Re1+ {Der Turm gibt Schach auf der offenen Linie. Schwarz muss die Rochade aufgeben oder eine Figur dazwischenstellen.})
(5... Ne4 {Der Springer springt ins Zentrum, steht dort aber wacklig. Greife ihn mit der Dame an.}
 6. Qe2 {Die Dame greift den Springer an. Zieht er weg, rochierst du und holst dir d4 zurück.}
 Nc5 {Der Springer zieht sich zurück. Bring den König in Sicherheit.}
 7. O-O {Der Turm kommt als Nächstes nach d1, danach fällt der Bauer d4. Du hast Entwicklungsvorsprung.})
6. Bb5 {Der Läufer fesselt den Springer c6 – jetzt hängt der Bauer d4.}
Ne4 {Der Springer zieht ins Zentrum. Hol dir den Bauern zurück.}
7. Nxd4 {Der Springer schlägt d4 und greift c6 ein zweites Mal an. Das Material ist wieder gleich.}
Bd7 {Schwarz deckt c6 und hebt die Fesselung auf.}
(7... Bc5 {Schwarz greift d4 an und stellt eine Falle: Auf Sxc6 käme Lxf2+ mit scharfem Gegenspiel. Decke den Springer ruhig.}
 8. Be3 {Der Läufer deckt d4 und nimmt der Falle den Stachel.}
 Bd7 {Schwarz deckt c6. Jetzt kannst du dort tauschen.}
 9. Bxc6 {Du verdoppelst die schwarzen c-Bauern.}
 bxc6 {Schwarz hat das Läuferpaar, du die bessere Bauernstruktur.}
 10. Nd2 {Der Springer fordert den Springer e4 heraus. Danach rochierst du.})
8. Bxc6 {Du tauschst und verdoppelst die schwarzen c-Bauern.}
bxc6 {Schwarz hat das Läuferpaar, du die bessere Bauernstruktur.}
9. O-O {Dein König steht sicher. Als Nächstes vertreibst du den Springer e4.}
Bc5 {Der Läufer greift d4 an und zielt auf deinen König.}
(9... Be7 {Schwarz entwickelt ruhig und will rochieren. Vertreibe den Springer.}
 10. f3 {Der Bauer greift den Springer e4 an.}
 Nc5 {Der Springer zieht sich zurück. Rücke weiter vor.}
 11. f4 {Der Bauer stützt e5. Dein Bauernpaar e5 und f4 engt Schwarz am Königsflügel ein.})
10. f3 {Der Bauer vertreibt den Springer e4.}
Ng5 {Der Springer zieht sich zurück. Decke d4 und entwickle.}
11. Be3 {Der Läufer deckt d4. Dein Plan: f4 und Sd2, um e5 zu stützen und die schwarzen c-Bauern zu belagern.}
Bb6 {Der Läufer weicht vorsorglich zurück. Jetzt kannst du den Springer jagen.}
12. f4 {Der Bauer greift den Springer g5 an und stützt e5.}
Ne4 {Der Springer kehrt ins Zentrum zurück. Fordere ihn mit deinem letzten Springer heraus.}
13. Nd2 {Du bietest den Tausch des starken Springers an.}
Nxd2 {Schwarz tauscht.}
14. Qxd2 {Alle deine Figuren sind entwickelt.}
c5 {Schwarz vertreibt deinen Springer und macht seine Läufer lebendig.}
15. Nf3 {Der Springer deckt weiter das Zentrum. Du spielst gegen die schwachen c-Bauern, Schwarz setzt auf das Läuferpaar.}`;

  // ---------------------------------------------------------------- Schottisches Gambit

  O.push({
    id: 'schottisches-gambit', name: 'Schottisches Gambit', side: 'w', eco: 'C44, C55–C56', level: 2,
    tags: ['Gambit', 'Offenes Spiel', 'Schnelle Entwicklung'],
    summary: 'Nach 3. d4 exd4 nicht zurückschlagen, sondern mit 4. Lc4 entwickeln: Tempo und Angriff statt Bauernzählen.',
    idea: 'Ein Gambit ist ein Bauernopfer in der Eröffnung: Du gibst Material und bekommst dafür Zeit, offene Linien und Angriff. Im Schottischen Gambit lässt du den Bauern d4 zunächst stehen und stellst lieber den Läufer nach c4, mit Blick auf den schwachen Punkt f7. Meist holst du dir den Bauern später zurück – entscheidend ist, dass deine Figuren schneller im Spiel sind. Oft entstehen Stellungen des Zweispringerspiels oder der Italienischen Partie.',
    plans: [
      'Schnell entwickeln und kurz rochieren – jeder Zug soll eine Figur ins Spiel bringen oder etwas angreifen.',
      'Mit e5 den Springer f6 vertreiben und nach d5 mit Lb5 fesseln: So holst du dir den Bauern d4 zurück.',
      'Nach dem Tausch auf c6 gegen die verdoppelten schwarzen c-Bauern spielen und das Zentrum mit f4 stützen.',
      'Gegen 4...Lc5 mit c3 das Zentrum aufbauen; nimmt Schwarz auf c3, gewinnt Lxf7+ nebst Dd5+ die Figur zurück.'
    ],
    watch: [
      'Nach 7...Lc5 besser nicht auf c6 schlagen: Es folgen Lxf2+ und Dh4, und du musst sehr genau spielen, um dich zu halten. Einfacher ist erst Le3.',
      'Du hast einen Bauern weniger, solange d4 lebt. Tausche nicht planlos Figuren – im Endspiel zählt der Bauer.',
      'Der Springer e4 steht stark. Vertreibe ihn mit f3, bevor Schwarz seine Läufer auf deinen König richtet.'
    ],
    pgn: `
1. e4 {Du besetzt das Zentrum und öffnest Diagonalen für Läufer und Dame.}
e5 {Schwarz antwortet symmetrisch. Der Bauer e5 wird dein Angriffsziel.}
2. Nf3 {Der Springer entwickelt sich mit Angriff auf e5.}
Nc6 {Schwarz deckt e5. Öffne jetzt sofort das Zentrum.}
${RUSSISCH}
${PHILIDOR}
3. d4 {Du greifst e5 ein zweites Mal an und öffnest Linien für deine Figuren.}
exd4 {Schwarz nimmt. Statt zurückzuschlagen, entwickelst du jetzt – das ist das Gambit.}
(3... Nxd4 {Schwarz schlägt mit dem Springer statt mit dem Bauern. Damit kommt dein Gambit nicht aufs Brett: Nach Lc4 würde Schwarz auf f3 tauschen, und du hättest einfach einen Bauern weniger. Tausche die Springer – dann kommt deine Dame ins Zentrum, wo sie kein Springer mehr vertreiben kann.}
 4. Nxd4 {Hier ist das Schlagen richtig, weil Schwarz von der Hauptvariante abgewichen ist. Du tauschst, um mit der Dame zurückzuschlagen.}
 exd4 {Jetzt kann die Dame nehmen.}
 5. Qxd4 {Die Dame steht zentral und sicher. Du entwickelst dich mit Sc3, Lc4 und der Rochade.})
4. Bc4 {[Schottisches Gambit] Du lässt den Bauern d4 stehen und entwickelst den Läufer mit Blick auf f7. Du hast einen Bauern weniger, aber einen Zug mehr.}
Nf6 {Schwarz entwickelt mit Angriff auf e4 – damit ist das Zweispringerspiel erreicht. Vertreibe den Springer mit dem e-Bauern.}
(4... Bc5 {Schwarz deckt d4 und entwickelt. Greife den Bauern d4 mit dem c-Bauern an.}
 5. c3 {Du bietest einen zweiten Bauern für schnelle Entwicklung an. Nimmt Schwarz nicht, baust du ein Zentrum auf.}
 Nf6 {Schwarz entwickelt lieber, statt zu nehmen. Damit ist eine Hauptvariante der Italienischen Partie erreicht.}
 (5... dxc3 {Schwarz nimmt den Bauern. Ein kleiner Trick holt Material zurück.}
  6. Bxf7+ {Der Läufer opfert sich mit Schach, um den König nach f7 zu ziehen.}
  Kxf7 {Der König muss nehmen. Jetzt gewinnt ein Damenschach den Läufer c5.}
  7. Qd5+ {Doppelangriff: Schach und Angriff auf den ungedeckten Läufer c5.}
  Kf8 {Der König weicht aus. Hol dir die Figur zurück.}
  8. Qxc5+ {Figur zurückgewonnen, und der schwarze König kann nicht mehr rochieren.}
  Qe7 {Schwarz bietet den Damentausch an, um den Druck loszuwerden.}
  9. Qxe7+ {Du tauschst und holst dir danach den Bauern c3.}
  Ngxe7 {Schwarz schlägt mit dem Springer zurück.}
  10. Nxc3 {Das Material ist gleich, aber Schwarz hat das Rochaderecht verloren. Du stehst etwas angenehmer.})
 6. cxd4 {Du schlägst zurück und hast zwei Bauern im Zentrum. Der Läufer c5 ist angegriffen.}
 (6. e5 {Die moderne Alternative: Du vertreibst erst den Springer und schlägst danach auf d4.}
  d5 {Schwarz antwortet mit dem Gegenschlag im Zentrum. Der Läufer weicht mit Fesselung aus.}
  7. Bb5 {Der Läufer fesselt den Springer c6.}
  Ne4 {Der Springer zieht ins Zentrum. Jetzt holst du dir den Bauern.}
  8. cxd4 {Das Material ist gleich, und der Läufer c5 muss ziehen.}
  Bb6 {Der Läufer bleibt auf der Diagonale und drückt auf d4. Entwickle weiter.}
  9. Nc3 {Der Springer fordert den Springer e4 heraus.}
  O-O {Schwarz bringt den König in Sicherheit. Decke d4 mit dem Läufer.}
  10. Be3 {Der Läufer stützt d4. Du hast Raum im Zentrum, Schwarz den starken Springer.})
 Bb4+ {Der Läufer weicht mit Schach aus. Stell eine Figur dazwischen.}
 7. Bd2 {Die solide Antwort: Du bietest den Läufertausch an.}
 Bxd2+ {Schwarz tauscht die Läufer.}
 8. Nbxd2 {Der Springer schlägt zurück und deckt e4.}
 d5 {Schwarz greift dein Zentrum sofort an – der wichtigste Zug.}
 9. exd5 {Du tauschst. Es entsteht ein vereinzelter Bauer auf d4, dafür stehen deine Figuren aktiv.}
 Nxd5 {Der Springer steht stark auf d5. Setze ihn unter Druck.}
 10. Qb3 {Die Dame greift d5 und b7 an. Du hast aktives Figurenspiel als Ausgleich für den Einzelbauern.})
(4... Bb4+ {Schwarz gibt Schach, um deine Entwicklung zu stören. Antworte mit dem c-Bauern – das greift den Läufer an.}
 5. c3 {Du bietest einen zweiten Bauern an und gewinnst Zeit gegen den Läufer.}
 dxc3 {Schwarz nimmt. Schlag zurück, dann hast du ein Zentrum und offene Linien für einen Bauern.}
 6. bxc3 {Der Läufer b4 ist angegriffen. Danach rochierst du und rückst mit e5 vor.})
(4... d6 {Schwarz spielt vorsichtig und deckt e5 vorab. Jetzt nimmst du den Bauern einfach zurück.}
 5. Nxd4 {Das Material ist gleich, und du hast mehr Raum im Zentrum.}
 Nf6 {Schwarz entwickelt mit Angriff auf e4. Decke ihn mit dem Springer.}
 6. Nc3 {Der Springer deckt e4 und kontrolliert d5.}
 Be7 {Schwarz will rochieren. Zieh nach.}
 7. O-O {Dein König steht sicher. Du hast das freiere Spiel.})
${MODERN_E5}
`
  });

  // ---------------------------------------------------------------- Königsgambit

  O.push({
    id: 'koenigsgambit', name: 'Königsgambit', side: 'w', eco: 'C30–C39', level: 3,
    tags: ['Gambit', 'Angriff', 'Scharf'],
    summary: 'Mit 2. f4 den f-Bauern opfern: Zentrum mit d4, offene f-Linie, Angriff auf f7 – und ein luftiger eigener König.',
    idea: 'Das Königsgambit ist das berühmteste Gambit der Schachgeschichte. Du bietest den f-Bauern an, um den schwarzen e-Bauern aus dem Zentrum zu locken. Nimmt Schwarz, baust du mit d4 ein starkes Zentrum, holst dir den Bauern f4 oft mit dem Läufer zurück und greifst auf der offenen f-Linie den Punkt f7 an. Der Preis: Dein eigener König steht ohne f-Bauern luftiger. Wer es spielt, lernt, wie viel Zeit und Initiative wert sind – und wie man rechnen muss.',
    plans: [
      'Mit d4 das Zentrum besetzen und den Bauern f4 mit Lxf4 zurückholen.',
      'Läufer nach c4 und kurz rochieren: Turm und Läufer zielen dann gemeinsam auf f7.',
      'Die schwarze Bauernkette g5–f4 mit h4 sprengen, bevor sie sich festsetzt.',
      'Nach g4 den Springer nach e5 stellen (Kieseritzky): Von dort greift er g4 und f7 an.',
      'Entwicklung geht vor Material – einen zweiten Bauern holst du selten sofort zurück.'
    ],
    watch: [
      'Das Schach Dh4+ ist die Kehrseite von f4. Mit dem Springer auf f3 ist es verhindert – deshalb kommt Sf3 zuerst.',
      'Nach 2...Lc5 nicht auf e5 schlagen: Dh4+ gewinnt sofort (g3 Dxe4+ mit Turmgewinn).',
      'Dein König steht offen. Tausche die Damen nur, wenn du den Bauern zurückhast oder klar besser entwickelt bist.',
      'Hält Schwarz den Mehrbauern mit g5 und h6 fest, musst du schnell handeln (h4), sonst bleibt nur der Bauer weniger.',
      'Schachprogramme sehen Weiß nach 2. f4 leicht im Nachteil. In der Praxis zählt, wer die scharfen Stellungen besser kennt – ein Gambit für Mutige.'
    ],
    pgn: `
1. e4 {Du besetzt das Zentrum und öffnest Diagonalen für Läufer und Dame.}
e5 {Schwarz antwortet symmetrisch. Jetzt kommt das Gambit.}
2. f4 {[Königsgambit] Du bietest den f-Bauern an, um e5 aus dem Zentrum zu locken und die f-Linie zu öffnen.}
exf4 {[Angenommenes Königsgambit] Schwarz nimmt den Bauern und droht Dh4+. Verhindere das Schach mit dem Springer.}
(2... Bc5 {[Abgelehntes Königsgambit] Schwarz nimmt nicht und stellt den Läufer auf die Diagonale, die dein f-Zug geöffnet hat. Vorsicht: fxe5 scheitert an Dh4+.}
 3. Nf3 {Der Springer verhindert Dh4+ und greift e5 an.}
 d6 {Schwarz deckt e5. Entwickle weiter.}
 4. Nc3 {Der Springer deckt e4 und entwickelt sich.}
 Nf6 {Schwarz entwickelt. Stell deinen Läufer auf die aktive Diagonale.}
 5. Bc4 {Der Läufer zielt auf f7.}
 Nc6 {Schwarz hat drei Leichtfiguren entwickelt. Stütze e4.}
 6. d3 {Der Bauer deckt e4 und öffnet den Läufer c1. Der Läufer c5 verhindert vorerst deine Rochade – mit Sa4 kannst du ihn abtauschen.})
(2... d5 {[Falkbeer-Gegengambit] Schwarz antwortet selbst mit einem Bauernopfer und will die Initiative. Nimm zuerst mit dem e-Bauern.}
 3. exd5 {Du nimmst den Bauern. Schlägt Schwarz jetzt auf f4, entwickelst du dich mit Sf3.}
 e4 {Der Bauer rückt vor und stört deine Entwicklung. Greife ihn sofort an.}
 (3... exf4 {Schwarz nimmt nun doch. Es entsteht die moderne Verteidigung mit Zugumstellung.}
  4. Nf3 {Der Springer verhindert Dh4+ und entwickelt sich.}
  Nf6 {Schwarz greift d5 an. Entwickle den Läufer.}
  5. Bc4 {Der Läufer deckt d5 und zielt auf f7.})
 4. d3 {Der Bauer greift den Störenfried e4 an.}
 Nf6 {Schwarz entwickelt und deckt e4. Tausche im Zentrum.}
 5. dxe4 {Du beseitigst den Vorposten.}
 Nxe4 {Der Springer steht im Zentrum und droht Dh4+. Entwickle den Springer dagegen.}
 6. Nf3 {Der Springer verhindert Dh4+.}
 Bc5 {Der Läufer zielt auf f2. Decke das Feld mit der Dame.}
 7. Qe2 {Die Dame deckt f2 und fesselt den Springer e4 an den König.}
 Bf5 {Schwarz deckt den Springer. Greife ihn noch einmal an.}
 8. Nc3 {Der Springer greift e4 an.}
 Qe7 {Schwarz deckt den Springer ein weiteres Mal. Fordere den Läufer c5 heraus.}
 9. Be3 {Du bietest den Läufertausch an. Nach den Abtauschen bleibt dir der Mehrbauer auf d5.})
3. Nf3 {[Königsspringergambit] Der Springer verhindert Dh4+ und bereitet d4 vor.}
(3. Bc4 {[Läufergambit] Die Alternative: Du entwickelst zuerst den Läufer und lässt das Schach auf h4 zu – dein König geht dann nach f1.}
 Nf6 {Die moderne Antwort: Schwarz entwickelt und greift e4 an, statt Schach zu geben.}
 (3... Qh4+ {Schwarz gibt das Schach. Dein König verliert die Rochade, aber die Dame wird gleich mit Tempo vertrieben.}
  4. Kf1 {Der König steht auf f1 sicher genug. Als Nächstes greift Sf3 die Dame an.}
  d6 {Schwarz öffnet seinen Läufer c8. Jetzt gewinnst du Zeit.}
  5. Nf3 {Der Springer entwickelt sich mit Angriff auf die Dame.}
  Qh5 {Die Dame weicht aus. Besetze das Zentrum.}
  6. d4 {Du hast das Zentrum und Entwicklungsvorsprung für den Bauern und die verlorene Rochade.})
 4. Nc3 {Der Springer deckt e4.}
 c6 {Schwarz bereitet d5 vor, um deinen Läufer zu vertreiben und das Zentrum zu öffnen.}
 5. Bb3 {Der Läufer weicht vorsorglich aus und bleibt auf der Diagonale nach f7.}
 d5 {Schwarz stößt im Zentrum vor. Tausche.}
 6. exd5 {Du öffnest die e-Linie und die Diagonale deines Läufers.}
 cxd5 {Schwarz hat einen Bauern im Zentrum. Besetze d4.}
 7. d4 {Der Bauer blockiert d5 und öffnet den Läufer c1, der f4 angreift.}
 Bd6 {Schwarz deckt den Bauern f4. Greife ihn ein zweites Mal an.}
 8. Nge2 {Der Springer greift f4 an. Du willst den Bauern zurückgewinnen und danach rochieren.})
g5 {[Klassische Verteidigung] Schwarz deckt den Bauern f4 und droht, mit g4 deinen Springer zu vertreiben. Sprenge die Kette sofort.}
(3... d6 {[Fischer-Verteidigung] Schwarz nimmt deinem Springer das Feld e5, bevor er g5 spielt. Besetze das Zentrum.}
 4. d4 {Du hast das volle Zentrum, und der Läufer c1 greift f4 an.}
 g5 {Schwarz deckt f4. Greife die Kette an.}
 5. h4 {Der Bauer greift g5 an.}
 g4 {Der Bauer weicht aus und greift deinen Springer an. Das Feld e5 ist ihm verwehrt – geh zurück.}
 6. Ng1 {Der Springer zieht sich zurück, kommt aber über e2 wieder und greift dann f4 an.}
 Bh6 {Der Läufer deckt f4. Entwickle den Damenspringer.}
 7. Nc3 {Der Springer entwickelt sich und macht dem anderen Platz auf e2.}
 c6 {Schwarz nimmt deinem Springer das Feld d5. Greife f4 noch einmal an.}
 8. Nge2 {Jetzt ist f4 zweimal angegriffen.}
 Qf6 {Die Dame deckt f4 ein weiteres Mal. Hebel die Kette mit dem g-Bauern aus.}
 9. g3 {Der Bauer greift f4 an. Du öffnest Linien am Königsflügel, wo Schwarz kaum entwickelt ist.})
(3... d5 {[Moderne Verteidigung] Schwarz gibt den Bauern sofort zurück und entwickelt sich dafür frei. Nimm.}
 4. exd5 {Du nimmst den Bauern. Das Material ist gleich.}
 Nf6 {Schwarz greift d5 an und entwickelt. Decke den Bauern mit dem Läufer.}
 5. Bc4 {Der Läufer deckt d5 und zielt auf f7.}
 Nxd5 {Schwarz holt sich den Bauern. Rochiere.}
 6. O-O {Dein König ist sicher, und der Turm steht auf der halboffenen f-Linie.}
 Be7 {Schwarz entwickelt und will rochieren. Besetze das Zentrum.}
 7. d4 {Der Bauer nimmt Raum, und der Läufer c1 greift f4 an.}
 O-O {Schwarz hat rochiert. Hol dir den Bauern f4 zurück.}
 8. Bxd5 {Du beseitigst den Springer, der f4 deckt.}
 Qxd5 {Die Dame schlägt zurück. Jetzt fällt f4.}
 9. Bxf4 {Das Material ist gleich. Du hast das Zentrum und die halboffene f-Linie, Schwarz das Läuferpaar.})
(3... Be7 {[Cunningham-Verteidigung] Schwarz will auf h4 Schach geben und dir die Rochade nehmen. Entwickle den Läufer, damit dein König ein Feld bekommt.}
 4. Bc4 {Der Läufer zielt auf f7 und macht f1 für den König frei.}
 Nf6 {Schwarz verzichtet auf das Schach und greift e4 an. Vertreibe den Springer.}
 5. e5 {Der Bauer greift den Springer an.}
 Ng4 {Der Springer weicht nach g4 aus. Rochiere.}
 6. O-O {Dein König ist sicher, der Turm steht hinter dem Bauern f4. Mit d4 holst du ihn dir zurück.})
4. h4 {Der Bauer greift g5 an, bevor Schwarz die Kette mit h6 und Lg7 festigt.}
g4 {Der Bauer weicht aus und greift deinen Springer an. Zieh ihn ins Zentrum.}
5. Ne5 {[Kieseritzky-Gambit] Der Springer greift g4 und f7 an. Das ist die verlässlichste Fortsetzung.}
Nf6 {[Berliner Verteidigung] Schwarz entwickelt und greift e4 an. Stütze deinen Springer mit dem d-Bauern.}
(5... d6 {Schwarz vertreibt den Springer sofort. Nimm den Bauern g4.}
 6. Nxg4 {Du hast den Bauern zurück.}
 Nf6 {Schwarz bietet den Springertausch an und greift e4 an. Tausche.}
 7. Nxf6+ {Du tauschst mit Schach, damit e4 nicht fällt.}
 Qxf6 {Die Dame schlägt zurück und deckt f4. Entwickle mit Angriff.}
 8. Nc3 {Der Springer droht nach d5 zu springen und Dame und c7 anzugreifen.})
6. d4 {Der Bauer stützt den Springer e5 und öffnet den Läufer c1 gegen f4.}
d6 {Schwarz vertreibt den Springer. Zieh ihn so zurück, dass er f4 angreift.}
7. Nd3 {Der Springer greift f4 an. Den Bauern e4 gibst du dafür her.}
Nxe4 {Schwarz nimmt e4. Hol dir f4.}
8. Bxf4 {Der Läufer ist entwickelt, die f-Linie halb offen. Schwarz hat einen Bauern mehr, aber einen löchrigen Königsflügel.}
Qe7 {Die Dame stellt sich auf die e-Linie und droht ein Abzugsschach. Stell deine Dame dagegen.}
9. Qe2 {Die Dame entschärft die Drohung auf der e-Linie.}
Bg7 {Der Läufer greift d4 an. Decke den Bauern.}
10. c3 {Der Bauer deckt d4. Danach entwickelst du Sd2 und rochierst lang – dein Spiel gegen den schwarzen Königsflügel wiegt den Bauern auf.}
`
  });

  // ---------------------------------------------------------------- Evans-Gambit

  O.push({
    id: 'evans-gambit', name: 'Evans-Gambit', side: 'w', eco: 'C51–C52', level: 2,
    tags: ['Gambit', 'Angriff', 'Offenes Spiel'],
    summary: 'In der Italienischen Partie mit 4. b4 einen Flügelbauern opfern: Der Läufer wird abgelenkt, c3 und d4 kommen mit Tempo.',
    idea: 'Das Evans-Gambit ist die angriffslustige Schwester der Italienischen Partie. Du opferst den b-Bauern, um den Läufer c5 wegzulocken. Danach kommt c3 mit Angriff auf den Läufer und d4 mit einem starken Zentrum – beides mit Tempogewinn. Für den Bauern bekommst du offene Linien, den Läufer auf a3, der die schwarze Rochade stört, und Druck auf f7 mit Db3. Ein ideales Gambit, um zu lernen, wie Entwicklungsvorsprung in Angriff umgemünzt wird.',
    plans: [
      'Mit c3 und d4 das Zentrum aufbauen – jeder der beiden Züge greift etwas an.',
      'Dame nach b3: Zusammen mit dem Läufer c4 entsteht Doppeldruck auf f7.',
      'Läufer nach a3: Er verhindert die schwarze Rochade, solange der König in der Mitte steht.',
      'Kurz rochieren und den Turm auf die e-Linie stellen, dann mit e5 die Stellung aufreißen.',
      'Nicht hastig den Bauern zurückholen – erst alle Figuren ins Spiel bringen.'
    ],
    watch: [
      'Gibt Schwarz den Bauern mit d5 zurück, ist der Angriff vorbei. Spiele dann ruhig mit dem besseren Zentrum weiter.',
      'Nach Sa5 wird dein Läufer c4 abgetauscht. Halte ein Rückzugsfeld bereit oder plane den Tausch ein.',
      'Lehnt Schwarz mit Lb6 ab, hast du keinen Bauern geopfert: Gewinne mit a4 Raum am Damenflügel.'
    ],
    pgn: `
1. e4 {Du besetzt das Zentrum und öffnest Diagonalen für Läufer und Dame.}
e5 {Schwarz antwortet symmetrisch.}
2. Nf3 {Der Springer entwickelt sich mit Angriff auf e5.}
Nc6 {Schwarz deckt e5. Stell den Läufer auf die Diagonale nach f7.}
${RUSSISCH}
${PHILIDOR}
3. Bc4 {[Italienische Partie] Der Läufer zielt auf f7.}
Bc5 {Schwarz stellt seinen Läufer ebenfalls auf die aktive Diagonale. Jetzt kommt das Gambit.}
(3... Nf6 {[Zweispringerspiel] Schwarz greift e4 an, statt den Läufer zu entwickeln. Das Evans-Gambit geht so nicht – öffne stattdessen das Zentrum.}
 4. d4 {Du opferst einen Zentrumsbauern für schnelle Entwicklung.}
 exd4 {Schwarz nimmt. Vertreibe den Springer.}
 ${MODERN_E5})
(3... Be7 {[Ungarische Verteidigung] Schwarz stellt den Läufer bescheiden auf. Nimm dir das Zentrum.}
 4. d4 {Du öffnest die Stellung, solange Schwarz passiv steht.}
 exd4 {Schwarz gibt das Zentrum auf. Schlag zurück.}
 5. Nxd4 {Der Springer steht zentral. Du hast mehr Raum.}
 Nf6 {Schwarz greift e4 an. Decke ihn.}
 6. Nc3 {Der Springer deckt e4.}
 O-O {Schwarz hat rochiert. Zieh nach.}
 7. O-O {Dein König steht sicher. Du hast das freiere Spiel.})
4. b4 {[Evans-Gambit] Du opferst den b-Bauern, um den Läufer wegzulocken und mit c3 und d4 Tempo zu gewinnen.}
Bxb4 {[Angenommenes Evans-Gambit] Schwarz nimmt den Bauern. Greife den Läufer sofort an.}
(4... Bb6 {[Abgelehntes Evans-Gambit] Schwarz nimmt nicht. Du hast Raum am Damenflügel gewonnen, ohne etwas zu opfern.}
 5. a4 {Der Bauer droht a5 und will den Läufer einsperren.}
 a6 {Schwarz verschafft dem Läufer das Rückzugsfeld a7. Entwickle weiter.}
 6. Nc3 {Der Springer zielt nach d5.}
 Nf6 {Schwarz entwickelt und greift e4 an. Spring ins Zentrum.}
 7. Nd5 {Der Springer greift den Läufer b6 und den Springer f6 an.}
 Nxd5 {Schwarz tauscht den starken Springer.}
 8. exd5 {Der Bauer greift den Springer c6 an.}
 Nd4 {Der Springer springt ins Zentrum. Vertreibe zuerst den Läufer.}
 9. a5 {Der Läufer muss in die Ecke.}
 Ba7 {Der Läufer steht auf a7 abseits. Nutze den Moment.}
 10. d6 {Der Bauer sperrt die schwarze Stellung: Der Läufer c8 kommt kaum noch heraus. Schlägt Schwarz auf d6, folgt c3 und du gewinnst Zeit.})
5. c3 {Der Bauer greift den Läufer an und bereitet d4 vor – der erste Tempogewinn.}
Ba5 {Der Läufer bleibt auf der Diagonale nach e1 und fesselt später deinen c-Bauern. Besetze das Zentrum.}
(5... Bc5 {Der Läufer geht zurück, wird aber gleich noch einmal angegriffen.}
 6. d4 {Der zweite Tempogewinn: Der Bauer greift Läufer und e5 an.}
 exd4 {Schwarz nimmt. Rochiere, statt sofort zurückzuschlagen.}
 7. O-O {Dein König ist sicher. Auf dxc3 folgt Angriff mit Db3 oder Lxf7+.}
 d6 {Schwarz entwickelt vorsichtig und gibt den Bauern d4 zurück.}
 8. cxd4 {Du hast das ideale Zentrum. Der Läufer muss weichen.}
 Bb6 {[Normalstellung] Die klassische Stellung des Evans-Gambits: Du hast Zentrum und Entwicklung für einen Bauern.}
 9. Nc3 {Der Springer entwickelt sich auf sein bestes Feld.}
 Na5 {Schwarz will deinen starken Läufer abtauschen. Entwickle mit Angriff auf die Dame.}
 10. Bg5 {Der Läufer greift die Dame an und provoziert eine Schwächung.}
 f6 {Schwarz blockt mit dem Bauern und schwächt dabei seinen Königsflügel.}
 11. Bf4 {Der Läufer bleibt auf einer aktiven Diagonale.}
 Nxc4 {Schwarz tauscht deinen Läufer ab. Hol ihn dir mit einem Zwischenschach zurück.}
 12. Qa4+ {Schach und Angriff auf den Springer c4.}
 Qd7 {Schwarz stellt die Dame dazwischen.}
 13. Qxc4 {Du hast das Zentrum und den sichereren König. Schwarz kann nur mühsam rochieren.})
(5... Be7 {Der Läufer zieht sich zur Verteidigung zurück – die solideste Antwort. Besetze das Zentrum.}
 6. d4 {Der Bauer greift e5 an.}
 Na5 {Schwarz greift deinen Läufer c4 an, um ihn abzutauschen oder zu vertreiben.}
 7. Be2 {Der Läufer weicht aus. Der Springer a5 steht jetzt am Rand.}
 exd4 {Schwarz nimmt im Zentrum. Schlag mit der Dame zurück.}
 8. Qxd4 {Die Dame steht zentral und greift g7 an.}
 Nf6 {Schwarz entwickelt und verstellt deiner Dame die Diagonale nach g7. Vertreibe den Springer.}
 9. e5 {Der Bauer greift den Springer f6 an.}
 Nc6 {Schwarz greift mit dem anderen Springer deine Dame an. Zieh sie an den Königsflügel.}
 10. Qh4 {Die Dame bleibt aktiv und der Springer f6 ist weiter angegriffen.}
 Nd5 {Der Springer weicht ins Zentrum aus, und der Läufer e7 greift nun deine Dame an. Weiche aus.}
 11. Qg3 {Die Dame greift g7 an. Du hast Raum und Angriffschancen für den Bauern.})
(5... Bd6 {Schwarz deckt e5 mit dem Läufer, verstellt aber seinen eigenen d-Bauern. Baue das Zentrum auf.}
 6. d4 {Der Bauer erhöht den Druck auf e5.}
 Nf6 {Schwarz entwickelt. Rochiere.}
 7. O-O {Dein König ist sicher.}
 O-O {Schwarz hat ebenfalls rochiert. Stell den Turm auf die e-Linie.}
 8. Re1 {Der Turm stützt e4. Schwarz steht verkrampft, weil der Läufer d6 seinen Damenflügel blockiert.})
6. d4 {Der Bauer greift e5 an und öffnet den Läufer c1.}
exd4 {Schwarz nimmt. Rochiere, statt sofort zurückzuschlagen.}
(6... d6 {Schwarz stützt e5. Erhöhe den Druck auf f7.}
 7. Qb3 {Dame und Läufer greifen f7 doppelt an.}
 Qd7 {Die Dame deckt f7. Tausche im Zentrum.}
 8. dxe5 {Du öffnest die d-Linie. Schlägt Schwarz zurück, kommt dein Turm mit Tempo nach d1.}
 Bb6 {Schwarz zieht den Läufer aus der Gefahrenzone, bevor er zurückschlägt.}
 9. Nbd2 {Der Springer entwickelt sich und zielt nach c4. Du hast den Bauern zurück und die bessere Entwicklung.})
7. O-O {Dein König ist sicher. Schlägt Schwarz auf c3, öffnen sich weitere Linien für deinen Angriff.}
Nge7 {Die moderne Verteidigung: Schwarz bereitet d5 vor, um den Bauern zurückzugeben und sich zu befreien.}
(7... dxc3 {[Kompromittierte Verteidigung] Schwarz nimmt auch den zweiten Bauern – sehr riskant. Greife sofort f7 an.}
 8. Qb3 {Dame und Läufer zielen auf f7.}
 Qf6 {Die Dame deckt f7. Vertreibe sie.}
 9. e5 {Der Bauer greift die Dame an. Schlägt der Springer, gewinnt Te1 Material.}
 Qg6 {Die Dame weicht aus. Hol dir einen Bauern zurück und entwickle.}
 10. Nxc3 {Alle deine Figuren kommen ins Spiel, Schwarz hat erst wenig entwickelt.}
 Nge7 {Schwarz will endlich rochieren. Verhindere es.}
 11. Ba3 {Der Läufer zielt auf den Springer e7: Rochiert Schwarz, ist der Springer gegen den Turm gefesselt. Dein Angriff läuft.})
(7... d6 {Schwarz gibt den Bauern d4 zurück und entwickelt sich. Stell das Zentrum her.}
 8. cxd4 {Du hast das ideale Zentrum.}
 Bb6 {Der Läufer zieht sich zurück und drückt auf d4 – die Normalstellung des Evans-Gambits.})
8. cxd4 {Du hast das Zentrum. Schwarz muss sofort dagegenschlagen.}
d5 {Schwarz gibt den Mehrbauern zurück und öffnet seine Stellung. Tausche.}
9. exd5 {Du nimmst. Das Material ist gleich.}
Nxd5 {Der Springer steht stark im Zentrum. Stör die schwarze Rochade.}
10. Ba3 {Der Läufer nimmt dem schwarzen König das Feld f8 für die Rochade.}
Be6 {Schwarz stützt den Springer d5 und entwickelt. Fessle den anderen Springer.}
11. Bb5 {Der Läufer fesselt den Springer c6. Du hast Druck und aktive Läufer; Schwarz muss genau spielen, um zu rochieren.}
`
  });
})(typeof self !== 'undefined' ? self : globalThis);
