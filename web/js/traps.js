/* Schachcoach – Eröffnungsfallen als Übungsaufgaben.
 * Jede Falle gehört zu einer Eröffnung (openingId) und wird aus Sicht des Lernenden gestellt (side = Seite der Eröffnung).
 *   line       Züge (UCI) von der Grundstellung bis zur Aufgabe; danach ist der Lernende am Zug.
 *   type 'punish'  Der Gegner hat gerade einen Fehler gemacht. solution = Gewinnzug des Lernenden und die Fortsetzung
 *                  (Gegner, Lernender, …), die den Witz zeigt.
 *   type 'avoid'   Ein naheliegender Zug verliert. tempting = dieser Zug, refute = die Widerlegung (beginnt mit dem Zug des
 *                  Gegners), safe = ein bis drei gute Züge (der erste ist die Empfehlung des Coachs).
 *   name, ask, hint, explain   Texte als { de, en }; die Notation steht schon in der jeweiligen Sprache.
 *   sign       Woran man die Falle in der Aufgabenstellung erkennt: ein Satz mit Figuren und Feldern, { de, en }.
 *              Wird erst nach der Aufgabe gezeigt und darf deshalb den verlockenden oder den richtigen Zug nennen.
 *   rule       Merksatz für andere Partien: ein Satz ohne Züge, { de, en }; jede Falle hat ihren eigenen.
 *   level      Schwierigkeit 1–3.
 * Über jeder Falle steht die Zugfolge zum Nachlesen. „Natürliche Verteidigung“ heißt: Die gezeigte Antwort ist die
 * naheliegende, nicht die zäheste – der Kommentar nennt den Grund (tests/traps-stockfish.js verlangt ihn dann).
 * Prüfen: node tests/validate-traps.js (Aufbau, Züge, Texte) und node tests/traps-stockfish.js (Bewertung mit Stockfish). */
(function (root) {
  const T = root.SC_TRAPS = root.SC_TRAPS || [];

  // ───── italienisch ─────

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4
  // Verlockend: 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3#   Richtig: Nxd4, O-O
  // Natürliche Verteidigung: Nach Dg5 ist Lxf7+ zäher: Weiß bekommt zwei Bauern für die Figur und steht nur etwas schlechter. Gezeigt wird das gierige Sxf7 mit dem bekannten Matt.
  T.push({
    id: 'italienisch-blackburne', openingId: 'italienisch', side: 'w', type: 'avoid', level: 1,
    name: { de: 'Blackburne-Falle: 3…Sd4', en: 'Blackburne Shilling trap: 3…Nd4' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'c6d4'],
    tempting: 'f3e5',
    refute: ['d8g5', 'e5f7', 'g5g2', 'h1f1', 'g2e4', 'c4e2', 'd4f3'],
    safe: ['f3d4', 'e1g1'],
    ask: { de: 'Schwarz zieht den Springer nach d4 und lässt e5 scheinbar ungedeckt. Welchen Zug spielst du?', en: 'Black moves the knight to d4 and seems to leave e5 undefended. Which move do you play?' },
    hint: { de: 'Nicht gierig werden: Nach dem Schlagen auf e5 käme Dg5 mit Doppelangriff auf e5 und g2.', en: 'Do not get greedy: after the capture on e5, Qg5 would come with a double attack on e5 and g2.' },
    sign: { de: 'Schwarzer Springer auf d4, der Bauer e5 sieht frei aus – und die schwarze Dame kann nach g5, wo sie e5 und g2 zugleich angreift.', en: 'Black knight on d4, the e5 pawn looks free – and the black queen can go to g5, attacking e5 and g2 at once.' },
    rule: { de: 'Bevor du einen scheinbar freien Bauern schlägst: Prüfe, ob die gegnerische Dame danach mit Doppelangriff herauskommt.', en: 'Before you take a pawn that looks free, check whether the enemy queen can come out with a double attack afterwards.' },
    explain: { de: 'Sxe5 sieht nach einem Gratisbauern aus, aber Dg5 greift den Springer und g2 zugleich an. Nach Sxf7 Dxg2, Tf1 Dxe4+, Le2 folgt Sf3# – ein ersticktes Matt. Mit Sxd4 exd4 tauschst du den vorwitzigen Springer einfach ab und stehst besser.', en: 'Nxe5 looks like a free pawn, but Qg5 attacks the knight and g2 at the same time. After Nxf7 Qxg2, Rf1 Qxe4+, Be2 comes Nf3# – a smothered mate. With Nxd4 exd4 you simply trade off the cheeky knight and stand better.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 d6 4. Nc3 Bg4 5. h3 Bh5 6. Nxe5 Bxd1
  // Lösung: 7. Bxf7+ Ke7 8. Nd5#
  T.push({
    id: 'italienisch-legal', openingId: 'italienisch', side: 'w', type: 'punish', level: 1,
    name: { de: 'Seekadettenmatt (Légals Matt)', en: "Légal's mate" },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'd7d6', 'b1c3', 'c8g4', 'h2h3', 'g4h5', 'f3e5', 'h5d1'],
    solution: ['c4f7', 'e8e7', 'c3d5'],
    ask: { de: 'Du hast den Springer auf e5 geopfert, und Schwarz hat deine Dame geschlagen. Wie setzt du in zwei Zügen matt?', en: 'You sacrificed the knight on e5, and Black has taken your queen. How do you give mate in two moves?' },
    hint: { de: 'Beginne mit einem Schach auf f7. Der König hat danach nur ein Feld.', en: 'Start with a check on f7. After that the king has only one square.' },
    sign: { de: 'Läufer c4 und Springer e5 greifen f7 an, das nur der König deckt – und der Springer c3 steht bereit für das Matt auf d5.', en: 'Bishop on c4 and knight on e5 both attack f7, which only the king defends – and the knight on c3 is ready to give mate on d5.' },
    rule: { de: 'Auch ohne Dame geht es weiter: Sieh dir zuerst jedes Schach an – besonders auf f7, wenn dort nur der König deckt.', en: 'Even without your queen the game goes on: look at every check first – especially on f7 when only the king defends it.' },
    explain: { de: 'Lxf7+ zwingt den König nach e7, und Sd5# setzt matt: Die beiden Springer und der Läufer nehmen dem König alle Felder. Hätte Schwarz statt der Dame den Springer auf e5 geschlagen, hättest du mit Dxh5 einen Bauern mehr behalten.', en: 'Bxf7+ forces the king to e7, and Nd5# is mate: the two knights and the bishop take every square from the king. Had Black captured the knight on e5 instead of the queen, you would have kept an extra pawn with Qxh5.' }
  });

  // 1. e4 e5 2. Nf3 d6 3. d4 Nd7 4. Bc4 Be7 5. dxe5 dxe5
  // Lösung: 6. Qd5 Nh6 7. Bxh6
  T.push({
    id: 'italienisch-philidor-dd5', openingId: 'italienisch', side: 'w', type: 'punish', level: 1,
    name: { de: 'Philidor-Verteidigung: Doppelangriff auf f7', en: 'Philidor Defense: double attack on f7' },
    line: ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'd2d4', 'b8d7', 'f1c4', 'f8e7', 'd4e5', 'd6e5'],
    solution: ['d1d5', 'g8h6', 'c1h6'],
    ask: { de: 'Schwarz hat sich mit Sd7 und Le7 eng aufgestellt und auf e5 zurückgeschlagen. Wie nutzt du den schwachen Punkt f7 aus?', en: 'Black has set up passively with Nd7 and Be7 and has recaptured on e5. How do you exploit the weak point f7?' },
    hint: { de: 'Dame und Läufer zielen gemeinsam auf f7. Die d-Linie ist gerade aufgegangen.', en: 'Queen and bishop aim at f7 together. The d-file has just opened.' },
    sign: { de: 'Dein Läufer c4 zielt auf f7, das nur der König deckt, und die d-Linie ist offen: Auf d5 stellt sich deine Dame vor den Läufer und droht Matt auf f7.', en: 'Your bishop on c4 aims at f7, which only the king defends, and the d-file is open: on d5 your queen steps in front of the bishop and threatens mate on f7.' },
    rule: { de: 'Zielt dein Läufer schon auf f7, such nach einem Damenzug, der dort gemeinsam mit ihm Matt droht.', en: 'If your bishop already aims at f7, look for a queen move that threatens mate there together with it.' },
    explain: { de: 'Dd5 droht Matt auf f7, und Schwarz kann das Feld nur mit Sh6 decken. Dann schlägst du mit Lxh6 den Verteidiger; nimmt Schwarz zurück, folgt Dxf7#. Schwarz verliert also mindestens eine Figur.', en: 'Qd5 threatens mate on f7, and Black can only defend the square with Nh6. Then you take the defender with Bxh6; if Black recaptures, Qxf7# follows. So Black loses at least a piece.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Be7 4. d4 d6 5. dxe5 Nxe5 6. Nxe5 dxe5
  // Lösung: 7. Qh5 g6 8. Qxe5
  T.push({
    id: 'italienisch-ungarisch-dh5', openingId: 'italienisch', side: 'w', type: 'punish', level: 1,
    name: { de: 'Ungarische Verteidigung: Doppelangriff auf f7 und e5', en: 'Hungarian Defense: double attack on f7 and e5' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8e7', 'd2d4', 'd7d6', 'd4e5', 'c6e5', 'f3e5', 'd6e5'],
    solution: ['d1h5', 'g7g6', 'h5e5'],
    ask: { de: 'Schwarz hat auf e5 erst mit dem Springer geschlagen und nach dem Tausch mit dem Bauern. Welcher Zug ist jetzt stärker als der Damentausch?', en: 'Black first captured on e5 with the knight and, after the trade, with the pawn. Which move is now stronger than trading queens?' },
    hint: { de: 'Dein Läufer c4 zielt auf f7. Suche einen Damenzug, der dort Matt droht und zugleich einen Bauern angreift.', en: 'Your bishop on c4 aims at f7. Look for a queen move that threatens mate there and attacks a pawn at the same time.' },
    sign: { de: 'Dein Läufer c4 zielt auf f7, und der Bauer e5 ist ungedeckt: Von h5 aus greift deine Dame beide Punkte zugleich an.', en: 'Your bishop on c4 aims at f7, and the e5 pawn is undefended: from h5 your queen attacks both points at once.' },
    rule: { de: 'Eine Mattdrohung und ein ungedeckter Bauer ergeben zusammen einen Doppelangriff: Der Gegner kann nur eines von beiden decken.', en: 'A mate threat plus an undefended pawn adds up to a double attack: your opponent can parry only one of the two.' },
    explain: { de: 'Dh5 droht Matt auf f7 und greift zugleich den Bauern e5 an. Schwarz muss mit g6 das Matt decken, und Dxe5 gewinnt den Bauern – dazu ist jetzt der Turm h8 angegriffen. Schwarz hätte gleich mit dem Bauern auf e5 schlagen müssen: Dann deckt der Springer c6 den Bauern.', en: 'Qh5 threatens mate on f7 and attacks the e5 pawn at the same time. Black has to stop the mate with g6, and Qxe5 wins the pawn – and now the rook on h8 is attacked as well. Black should have captured on e5 with the pawn right away: then the knight on c6 defends the pawn.' }
  });

  // ───── spanisch ─────

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 b5 5. Bb3 d6 6. d4 Nxd4 7. Nxd4 exd4
  // Verlockend: 8. Qxd4 c5 9. Qd5 Be6 10. Qc6+ Bd7 11. Qd5 c4   Richtig: c3, Bd5, a4
  T.push({
    id: 'spanisch-arche-noah', openingId: 'spanisch', side: 'w', type: 'avoid', level: 2,
    name: { de: 'Arche-Noah-Falle', en: "Noah's Ark trap" },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'b7b5', 'a4b3', 'd7d6', 'd2d4', 'c6d4', 'f3d4', 'e5d4'],
    tempting: 'd1d4',
    refute: ['c7c5', 'd4d5', 'c8e6', 'd5c6', 'e6d7', 'c6d5', 'c5c4'],
    safe: ['c2c3', 'b3d5', 'a2a4'],
    ask: { de: 'Schwarz hat auf d4 getauscht, und der Bauer d4 scheint frei zu sein. Wie spielst du weiter?', en: 'Black has exchanged on d4, and the d4 pawn seems to be free. How do you continue?' },
    hint: { de: 'Zähle die schwarzen Bauern am Damenflügel: Zusammen können sie deinen Läufer b3 einsperren.', en: "Count Black's queenside pawns: they can lock in your bishop on b3." },
    sign: { de: 'Dein Läufer b3 steht vor den schwarzen Bauern a6 und b5 – nimmt deine Dame den Bauern d4, kommt c5 mit Tempo, und c4 sperrt den Läufer ein.', en: "Your bishop on b3 stands in front of Black's pawns on a6 and b5 – if your queen takes the d4 pawn, c5 comes with tempo and c4 locks the bishop in." },
    rule: { de: 'Steht dein Läufer vor gegnerischen Bauern, sichere ihm erst ein Rückzugsfeld, bevor du Bauern einsammelst.', en: 'When your bishop stands in front of enemy pawns, secure a retreat square for it before you go collecting pawns.' },
    explain: { de: 'Nach Dxd4 gewinnt c5 ein Tempo gegen die Dame, und nach c4 ist der Läufer b3 gefangen – die Bauern bauen ihm die „Arche“. Opfere lieber mit c3 einen Bauern für die Entwicklung, oder hole ihn dir mit Ld5 gefahrlos zurück.', en: 'After Qxd4, c5 gains a tempo on the queen, and after c4 the bishop on b3 is trapped – the pawns build its “ark”. Better to sacrifice a pawn for development with c3, or to win it back safely with Bd5.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Nxe4 6. d4 b5 7. Bb3 d5 8. dxe5 Be6 9. c3 Be7 10. Re1 O-O 11. Nd4 Qd7
  // Lösung: 12. Nxe6 fxe6 13. Rxe4
  T.push({
    id: 'spanisch-tarrasch', openingId: 'spanisch', side: 'w', type: 'punish', level: 3,
    name: { de: 'Tarrasch-Falle in der Offenen Verteidigung', en: 'Tarrasch trap in the Open Defense' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f6e4', 'd2d4', 'b7b5', 'a4b3', 'd7d5', 'd4e5', 'c8e6', 'c2c3', 'f8e7', 'f1e1', 'e8g8', 'f3d4', 'd8d7'],
    solution: ['d4e6', 'f7e6', 'e1e4'],
    ask: { de: 'Schwarz hat die Dame nach d7 gestellt, um e6 zu decken. Warum war das ein Fehler?', en: 'Black has put the queen on d7 to defend e6. Why was that a mistake?' },
    hint: { de: 'Auf der d-Linie stehen sich die Damen gegenüber. Der Bauer d5 kann deshalb den Springer e4 nicht wirklich decken.', en: 'The queens face each other on the d-file. So the d5 pawn cannot really defend the knight on e4.' },
    sign: { de: 'Die Damen stehen sich auf der d-Linie gegenüber, dazwischen nur dein Springer d4 und der Bauer d5 – und nur dieser Bauer deckt den Springer e4.', en: 'The queens face each other on the d-file with only your knight on d4 and the d5 pawn in between – and only that pawn defends the knight on e4.' },
    rule: { de: 'Steht ein Bauer zwischen den beiden Damen, prüfe, ob er überhaupt schlagen darf – sonst deckt er nur zum Schein.', en: 'When a pawn stands between the two queens, check whether it may capture at all – otherwise it only pretends to defend.' },
    explain: { de: 'Sxe6 beseitigt den Läufer, und nach fxe6 schlägt Txe4 den Springer. Nimmt der Bauer d5 zurück, schlägt deine Dame auf d7 die schwarze Dame. Du gewinnst also eine Figur.', en: "Nxe6 removes the bishop, and after fxe6, Rxe4 takes the knight. If the d5 pawn recaptures, your queen takes Black's queen on d7. So you win a piece." }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. d3 Ne7
  // Verlockend: 5. Nxe5 c6 6. Nc4 d6 7. Ba4 b5   Richtig: Nc3, Bc4, d4
  // Natürliche Verteidigung: Nach c6 ist Sc4 (mit der Mattdrohung auf d6) der Zug, auf den die Falle baut; zäher ist es, die Figur sofort zu geben.
  T.push({
    id: 'spanisch-mortimer', openingId: 'spanisch', side: 'w', type: 'avoid', level: 2,
    name: { de: 'Mortimer-Falle', en: 'Mortimer trap' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'g8f6', 'd2d3', 'c6e7'],
    tempting: 'f3e5',
    refute: ['c7c6', 'e5c4', 'd7d6', 'b5a4', 'b7b5'],
    safe: ['b1c3', 'b5c4', 'd3d4'],
    ask: { de: 'Schwarz zieht den Springer von c6 nach e7 – der Bauer e5 ist jetzt ungedeckt. Welchen Zug spielst du?', en: 'Black moves the knight from c6 to e7 – the e5 pawn is now undefended. Which move do you play?' },
    hint: { de: 'Schau, was c6 anrichten würde, wenn dein Springer auf e5 stünde: Der Läufer b5 hängt, und auf a5 droht ein Damenschach.', en: 'See what c6 would do if your knight stood on e5: the bishop on b5 is hanging, and a queen check on a5 is threatened.' },
    sign: { de: 'Schwarzer Springer auf e7 statt auf c6, der Bauer e5 sieht frei aus – aber c6 greift deinen Läufer b5 an und öffnet der Dame den Weg nach a5.', en: "Black knight on e7 instead of c6, the e5 pawn looks free – but c6 attacks your bishop on b5 and opens the queen's path to a5." },
    rule: { de: 'Gibt der Gegner scheinbar grundlos einen Bauern her, prüfe, ob sein nächster Bauernzug eine deiner Figuren mit Tempo angreift.', en: 'If your opponent gives up a pawn for no obvious reason, check whether his next pawn move hits one of your pieces with tempo.' },
    explain: { de: 'Nach Sxe5 greift c6 den Läufer an und droht Da5+ mit Gewinn des Springers e5. Auf Sc4 folgt d6, und nach La4 gabelt b5 Läufer und Springer – eine Figur geht verloren. Entwickle dich lieber ruhig mit Sc3.', en: 'After Nxe5, c6 attacks the bishop and threatens Qa5+, winning the knight on e5. On Nc4 comes d6, and after Ba4 the push b5 forks bishop and knight – a piece is lost. Better to develop calmly with Nc3.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O Ng4 5. h3 h5
  // Verlockend: 6. hxg4 hxg4 7. Ne1 Qh4 8. f3 g3   Richtig: c3, d4, d3
  // Natürliche Verteidigung: Nach hxg4 hxg4 ist Se1 der naheliegende Rückzug; die zäheste Verteidigung gibt die Figur sofort zurück.
  T.push({
    id: 'spanisch-angelrute', openingId: 'spanisch', side: 'w', type: 'avoid', level: 2,
    name: { de: 'Angelruten-Falle', en: 'Fishing pole trap' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'g8f6', 'e1g1', 'f6g4', 'h2h3', 'h7h5'],
    tempting: 'h3g4',
    refute: ['h5g4', 'f3e1', 'd8h4', 'f2f3', 'g4g3'],
    safe: ['c2c3', 'd2d4', 'd2d3'],
    ask: { de: 'Der Springer g4 hängt, und Schwarz hat ihn nur mit dem h-Bauern gedeckt. Welchen Zug spielst du?', en: 'The knight on g4 is hanging, and Black has defended it only with the h-pawn. Which move do you play?' },
    hint: { de: 'Wenn du auf g4 schlägst, öffnet sich die h-Linie für den Turm h8 – direkt auf deinen König.', en: 'If you capture on g4, the h-file opens for the rook on h8 – straight at your king.' },
    sign: { de: 'Schwarzer Springer auf g4, gedeckt vom Bauern h5, dahinter der Turm h8 – und dein König auf g1: Schlägst du, öffnet sich die h-Linie.', en: 'Black knight on g4, defended by the h5 pawn, with the rook on h8 behind it – and your king on g1: if you capture, the h-file opens.' },
    rule: { de: 'Hast du kurz rochiert, schlage keine Figur, wenn der Gegner mit dem h-Bauern zurückschlägt und sein Turm noch auf h8 steht.', en: 'After castling short, do not take a piece if the reply is a recapture with the h-pawn while the rook is still on h8.' },
    explain: { de: 'Nach hxg4 hxg4 muss der Springer f3 weichen, und Dh4 droht Matt auf der offenen h-Linie. Selbst f3 hilft nicht, weil g3 dem König das Fluchtfeld f2 nimmt. Lass den Springer stehen und spiele c3 und d4: Er kann dir nichts tun.', en: 'After hxg4 hxg4 the knight on f3 has to move, and Qh4 threatens mate on the open h-file. Even f3 does not help, because g3 takes the escape square f2 from the king. Leave the knight alone and play c3 and d4: it cannot hurt you.' }
  });

  // ───── schottisch ─────

  // 1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Nf6
  // Lösung: 6. Nxc6 bxc6 7. Bxc5
  T.push({
    id: 'schottisch-laeufer-c5', openingId: 'schottisch', side: 'w', type: 'punish', level: 1,
    name: { de: 'Schottisch: Der Läufer c5 hängt', en: 'Scotch Game: the bishop on c5 hangs' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'f8c5', 'c1e3', 'g8f6'],
    solution: ['d4c6', 'b7c6', 'e3c5'],
    ask: { de: 'Schwarz hat ganz natürlich Sf6 entwickelt. Warum war das ein Fehler, und wie gewinnst du eine Figur?', en: 'Black has developed naturally with Nf6. Why was that a mistake, and how do you win a piece?' },
    hint: { de: 'Dein Läufer e3 zielt durch den Springer d4 hindurch auf c5.', en: 'Your bishop on e3 aims through the knight on d4 at c5.' },
    sign: { de: 'Dein Läufer e3 zielt durch den eigenen Springer d4 auf den ungedeckten Läufer c5 – und der Springer kann mit Angriff auf die Dame wegziehen.', en: 'Your bishop on e3 aims through your own knight on d4 at the undefended bishop on c5 – and the knight can move away with an attack on the queen.' },
    rule: { de: 'Steht eine eigene Figur zwischen deinem Läufer und einer ungedeckten Figur, such einen Zug, der sie mit Tempo wegzieht.', en: 'When one of your pieces stands between your bishop and an undefended piece, look for a move that clears it away with tempo.' },
    explain: { de: 'Sxc6 räumt die Diagonale mit Tempo, denn der Springer greift die Dame an. Schlägt Schwarz auf c6 zurück, nimmt Lxc5 den Läufer. Deshalb spielt Schwarz hier sonst Df6 oder Lb6.', en: 'Nxc6 clears the diagonal with tempo, because the knight attacks the queen. If Black recaptures on c6, Bxc5 takes the bishop. That is why Black normally plays Qf6 or Bb6 here.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nc3 Bb4
  // Verlockend: 6. Bd3 Nxd4   Richtig: Nxc6
  T.push({
    id: 'schottisch-springer-d4', openingId: 'schottisch', side: 'w', type: 'avoid', level: 2,
    name: { de: 'Schottisches Vierspringerspiel: Springer d4', en: 'Scotch Four Knights: the knight on d4' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'g8f6', 'b1c3', 'f8b4'],
    tempting: 'f1d3',
    refute: ['c6d4'],
    safe: ['d4c6'],
    ask: { de: 'Der Läufer b4 fesselt deinen Springer c3, und e4 ist angegriffen. Wie deckst du den Bauern e4?', en: 'The bishop on b4 pins your knight on c3, and e4 is under attack. How do you defend the e4 pawn?' },
    hint: { de: 'Dein Springer d4 wird nur von der Dame gedeckt. Verstelle die d-Linie nicht.', en: 'Your knight on d4 is defended only by the queen. Do not block the d-file.' },
    sign: { de: 'Dein Springer d4 wird vom Springer c6 angegriffen und nur von der Dame d1 gedeckt – stellst du etwas auf d2 oder d3 dazwischen, hängt er.', en: 'Your knight on d4 is attacked by the knight on c6 and defended only by the queen on d1 – if you put anything in between on d2 or d3, it hangs.' },
    rule: { de: 'Bevor du eine Figur entwickelst, schau nach, ob sie einer anderen eigenen Figur die Deckung verstellt.', en: 'Before you develop a piece, see whether it blocks the line along which another of your pieces is defended.' },
    explain: { de: 'Ld3 deckt e4, verstellt aber der Dame den Blick auf d4: Sxd4 gewinnt sofort eine Figur. Richtig ist erst Sxc6 bxc6 und dann Ld3 – der Springer d4 ist dann schon abgetauscht.', en: "Bd3 defends e4 but blocks the queen's view of d4: Nxd4 wins a piece at once. The right way is Nxc6 bxc6 first and only then Bd3 – by then the knight on d4 has already been traded." }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Nf6 5. Nc3 Bb4 6. Nxc6 bxc6 7. Bd3 d5 8. exd5 Nxd5 9. O-O Nxc3 10. bxc3 Bxc3
  // Lösung: 11. Ba3 Bxa1 12. Qxa1
  T.push({
    id: 'schottisch-la3', openingId: 'schottisch', side: 'w', type: 'punish', level: 2,
    name: { de: 'Schottisches Vierspringerspiel: Bauernraub auf c3', en: 'Scotch Four Knights: pawn grab on c3' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f3d4', 'g8f6', 'b1c3', 'f8b4', 'd4c6', 'b7c6', 'f1d3', 'd7d5', 'e4d5', 'f6d5', 'e1g1', 'd5c3', 'b2c3', 'b4c3'],
    solution: ['c1a3', 'c3a1', 'd1a1'],
    ask: { de: 'Schwarz hat auf c3 einen Bauern gewonnen und greift deinen Turm a1 an. Sein König steht aber noch in der Mitte. Was spielst du?', en: 'Black has won a pawn on c3 and attacks your rook on a1. But his king is still in the center. What do you play?' },
    hint: { de: 'Rette nicht den Turm. Verhindere lieber die schwarze Rochade.', en: 'Do not save the rook. Stop Black from castling instead.' },
    sign: { de: 'Der schwarze König auf e8 hat noch nicht rochiert, die e-Linie ist offen, und von a3 aus kann dein Läufer ihm die kurze Rochade nehmen.', en: "Black's king on e8 has not castled yet, the e-file is open, and from a3 your bishop can stop him from castling short." },
    rule: { de: 'Steht der gegnerische König noch in der Mitte, ist ein Zug, der ihm die Rochade nimmt, oft mehr wert als Material.', en: 'With the enemy king still in the center, a move that stops him from castling is often worth more than material.' },
    explain: { de: 'La3 nimmt dem König die Rochade und opfert den Turm: Nach Lxa1 Dxa1 drohen Dxg7 und ein Turmschach auf der e-Linie zugleich. Der schwarze König bleibt in der Mitte stecken, und dein Angriff ist mehr wert als die Qualität.', en: "Ba3 stops the king from castling and sacrifices the rook: after Bxa1 Qxa1, both Qxg7 and a rook check on the e-file are threatened. Black's king is stuck in the center, and your attack is worth more than the exchange." }
  });

  // 1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6
  // Lösung: 7. Qb3 Qe7 8. Nc3
  T.push({
    id: 'schottisch-philidor-db3', openingId: 'schottisch', side: 'w', type: 'punish', level: 2,
    name: { de: 'Philidor-Verteidigung: Morphys Doppelangriff', en: "Philidor Defense: Morphy's double attack" },
    line: ['e2e4', 'e7e5', 'g1f3', 'd7d6', 'd2d4', 'c8g4', 'd4e5', 'g4f3', 'd1f3', 'd6e5', 'f1c4', 'g8f6'],
    solution: ['f3b3', 'd8e7', 'b1c3'],
    ask: { de: 'Schwarz deckt f7 mit dem Springer f6. Mit welchem Damenzug stellst du gleich zwei Drohungen auf?', en: 'Black defends f7 with the knight on f6. Which queen move creates two threats at once?' },
    hint: { de: 'Die Dame soll f7 und b7 gleichzeitig angreifen.', en: 'The queen should attack f7 and b7 at the same time.' },
    sign: { de: 'Dein Läufer c4 zielt auf f7, und der schwarze Läufer von c8 ist getauscht: Der Bauer b7 ist ungedeckt, und deine Dame kann von b3 aus b7 und f7 angreifen.', en: "Your bishop on c4 aims at f7, and Black's bishop from c8 has been traded: the b7 pawn is undefended, and from b3 your queen attacks b7 and f7." },
    rule: { de: 'Fehlt dem Gegner der Läufer von c8, ist b7 schwach: Ein Damenzug nach b3 greift dann oft b7 und f7 zugleich an.', en: 'Once the bishop from c8 is gone, b7 is weak: a queen move to b3 then often attacks b7 and f7 at the same time.' },
    explain: { de: 'Db3 greift f7 und b7 zugleich an. Schwarz muss mit De7 den Punkt f7 decken und sperrt dabei seinen Läufer f8 ein. Jetzt entwickelst du mit Sc3 weiter: Auf Dxb7 könnte Schwarz mit einem Damenschach auf b4 die Damen tauschen.', en: 'Qb3 attacks f7 and b7 at once. Black has to defend f7 with Qe7 and shuts in his bishop on f8. Now you keep developing with Nc3: after Qxb7 Black could trade queens with a queen check on b4.' }
  });

  // ───── schottisches-gambit ─────

  // 1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Bc4 Nf6 5. e5 Ng4 6. O-O Ngxe5
  // Lösung: 7. Nxe5 Nxe5 8. Re1 Qe7 9. f4
  T.push({
    id: 'schottisches-gambit-fesselung-e5', openingId: 'schottisches-gambit', side: 'w', type: 'punish', level: 2,
    name: { de: 'Schottisches Gambit: Fesselung auf der e-Linie', en: 'Scotch Gambit: pin on the e-file' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f1c4', 'g8f6', 'e4e5', 'f6g4', 'e1g1', 'g4e5'],
    solution: ['f3e5', 'c6e5', 'f1e1', 'd8e7', 'f2f4'],
    ask: { de: 'Schwarz hat mit dem Springer von g4 aus den Bauern e5 geschlagen. Wie bestrafst du das?', en: 'Black has taken the e5 pawn with the knight from g4. How do you punish that?' },
    hint: { de: 'Tausche einmal auf e5 und stelle dann den Turm auf die e-Linie.', en: 'Trade once on e5 and then put the rook on the e-file.' },
    sign: { de: 'Schwarzer Springer auf e5 genau vor dem König auf e8, kein Bauer mehr auf der e-Linie – nach dem Tausch auf e5 fesselt dein Turm von e1 aus.', en: 'Black knight on e5 right in front of the king on e8, no pawns left on the e-file – after the trade on e5 your rook pins from e1.' },
    rule: { de: 'Steht eine Figur auf offener Linie vor ihrem unrochierten König: mit dem Turm fesseln, dann mit einem Bauern angreifen.', en: 'When a piece stands on an open file in front of its uncastled king: pin it with a rook, then attack it with a pawn.' },
    explain: { de: 'Nach Sxe5 Sxe5 fesselt Te1 den Springer an den König. Schwarz kann ihn mit De7 decken, aber f4 greift ihn ein zweites Mal an, und er geht verloren. Der König in der Mitte kostet Schwarz eine Figur.', en: 'After Nxe5 Nxe5, Re1 pins the knight to the king. Black can defend it with Qe7, but f4 attacks it a second time and it is lost. The king in the center costs Black a piece.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Bc4 Nf6 5. e5 Ne4 6. Qe2 d5
  // Lösung: 7. exd6 f5 8. dxc7 Qxc7 9. Nbd2
  T.push({
    id: 'schottisches-gambit-en-passant', openingId: 'schottisches-gambit', side: 'w', type: 'punish', level: 2,
    name: { de: 'Schottisches Gambit: Schlagen im Vorbeigehen', en: 'Scotch Gambit: capturing en passant' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f1c4', 'g8f6', 'e4e5', 'f6e4', 'd1e2', 'd7d5'],
    solution: ['e5d6', 'f7f5', 'd6c7', 'd8c7', 'b1d2'],
    ask: { de: 'Schwarz deckt seinen Springer e4 mit d5. Welche besondere Regel hilft dir jetzt?', en: 'Black defends his knight on e4 with d5. Which special rule helps you now?' },
    hint: { de: 'Der Bauer ist gerade zwei Felder vorgerückt und steht jetzt neben deinem Bauern e5.', en: 'The pawn has just advanced two squares and now stands next to your pawn on e5.' },
    sign: { de: 'Der Bauer d5 ist gerade zwei Felder gezogen und steht neben deinem Bauern e5; deine Dame e2, der Springer e4 und der König e8 stehen auf einer Linie.', en: 'The d5 pawn has just advanced two squares and stands next to your pawn on e5; your queen on e2, the knight on e4 and the king on e8 are all on one file.' },
    rule: { de: 'Zieht ein Bauer zwei Felder vor und landet neben deinem Bauern, denk ans Schlagen im Vorbeigehen – es geht nur sofort.', en: 'When a pawn advances two squares and lands beside your pawn, remember en passant – it is only possible right away.' },
    explain: { de: 'exd6 schlägt im Vorbeigehen und öffnet die e-Linie: Der Springer e4 ist jetzt an den König gefesselt. Schwarz muss ihn mit f5 stützen, du schlägst auf c7 und greifst den Springer mit Sbd2 erneut an. Du gewinnst mindestens einen Bauern und behältst den Angriff.', en: 'exd6 captures en passant and opens the e-file: the knight on e4 is now pinned to the king. Black has to support it with f5; you capture on c7 and attack the knight again with Nbd2. You win at least a pawn and keep the attack.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Bc4 Nf6 5. e5 d5
  // Verlockend: 6. exf6 dxc4   Richtig: Bb5
  T.push({
    id: 'schottisches-gambit-d5', openingId: 'schottisches-gambit', side: 'w', type: 'avoid', level: 2,
    name: { de: 'Schottisches Gambit: Gegenstoß d5', en: 'Scotch Gambit: the counterthrust d5' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'd2d4', 'e5d4', 'f1c4', 'g8f6', 'e4e5', 'd7d5'],
    tempting: 'e5f6',
    refute: ['d5c4'],
    safe: ['c4b5'],
    ask: { de: 'Schwarz kontert mit d5 und greift deinen Läufer c4 an, während dein Bauer e5 den Springer f6 bedroht. Was spielst du?', en: 'Black counters with d5 and attacks your bishop on c4, while your e5 pawn threatens the knight on f6. What do you play?' },
    hint: { de: 'Zähle nach, was nach dem gegenseitigen Schlagen übrig bleibt. Dein Läufer kann sich mit Tempo retten.', en: 'Count what is left after both sides capture. Your bishop can save itself with tempo.' },
    sign: { de: 'Zwei Figuren sind zugleich angegriffen: dein Läufer c4 vom Bauern d5 und der Springer f6 von deinem Bauern e5 – und dein Läufer kann mit Fesselung nach b5.', en: 'Two pieces are attacked at once: your bishop on c4 by the d5 pawn and the knight on f6 by your pawn on e5 – and your bishop can go to b5 with a pin.' },
    rule: { de: 'Greift ihr euch gegenseitig an, zähle erst, was nach beiden Schlagzügen übrig bleibt – und such einen Rettungszug mit Tempo.', en: 'When both sides attack a piece, first count what is left after both captures – and look for a saving move that gains a tempo.' },
    explain: { de: 'Nach exf6 dxc4 hat Schwarz deinen wichtigen Läufer geschlagen und behält den Mehrbauern und das Läuferpaar. Richtig ist Lb5: Der Läufer fesselt den Springer c6, und Schwarz muss mit Se4 erst seinen Springer retten.', en: 'After exf6 dxc4 Black has taken your important bishop and keeps the extra pawn and the bishop pair. The right move is Bb5: the bishop pins the knight on c6, and Black first has to save his knight with Ne4.' }
  });

  // 1. e4 e5 2. Nf3 Nf6 3. Nxe5 Nxe4 4. Qe2 Nf6
  // Lösung: 5. Nc6+ Be7 6. Nxd8
  T.push({
    id: 'schottisches-gambit-russisch', openingId: 'schottisches-gambit', side: 'w', type: 'punish', level: 1,
    name: { de: 'Russische Verteidigung: Abzugsschach', en: "Petrov's Defense: discovered check" },
    line: ['e2e4', 'e7e5', 'g1f3', 'g8f6', 'f3e5', 'f6e4', 'd1e2', 'e4f6'],
    solution: ['e5c6', 'f8e7', 'c6d8'],
    ask: { de: 'Schwarz hat sofort auf e4 zurückgeschlagen und den Springer dann nach f6 zurückgezogen. Wie gewinnst du die Dame?', en: 'Black recaptured on e4 at once and then retreated the knight to f6. How do you win the queen?' },
    hint: { de: 'Dame und König stehen sich auf der e-Linie gegenüber – nur dein Springer steht dazwischen.', en: 'Queen and king face each other on the e-file – only your knight stands in between.' },
    sign: { de: 'Deine Dame e2 und der schwarze König e8 stehen auf der e-Linie, dazwischen nur dein Springer e5 – zieht er weg, steht der König im Schach.', en: "Your queen on e2 and Black's king on e8 are on the e-file with only your knight on e5 in between – when it moves away, the king is in check." },
    rule: { de: 'Steht nur deine eigene Figur zwischen deiner Dame und dem gegnerischen König, zieh sie mit Angriff auf das wertvollste Ziel ab.', en: 'If only your own piece stands between your queen and the enemy king, move it away with an attack on the most valuable target.' },
    explain: { de: 'Sc6+ ist ein Abzugsschach: Deine Dame gibt Schach, und der Springer greift zugleich die Dame d8 an. Schwarz muss das Schach decken, und Sxd8 gewinnt die Dame. Deshalb vertreibt Schwarz in der Russischen Verteidigung erst mit d6 den Springer e5, bevor er auf e4 schlägt.', en: "Nc6+ is a discovered check: your queen gives check while the knight attacks the queen on d8. Black has to block the check, and Nxd8 wins the queen. That is why in Petrov's Defense Black first chases the knight from e5 with d6 before capturing on e4." }
  });

  // ───── koenigsgambit ─────

  // 1. e4 e5 2. f4 Bc5
  // Verlockend: 3. fxe5 Qh4+ 4. g3 Qxe4+ 5. Qe2 Qxh1   Richtig: Nf3, Nc3
  T.push({
    id: 'koenigsgambit-lc5', openingId: 'koenigsgambit', side: 'w', type: 'avoid', level: 1,
    name: { de: 'Abgelehntes Königsgambit: 2…Lc5', en: "King's Gambit Declined: 2…Bc5" },
    line: ['e2e4', 'e7e5', 'f2f4', 'f8c5'],
    tempting: 'f4e5',
    refute: ['d8h4', 'g2g3', 'h4e4', 'd1e2', 'e4h1'],
    safe: ['g1f3', 'b1c3'],
    ask: { de: 'Schwarz lehnt das Gambit ab und entwickelt den Läufer. Der Bauer e5 ist ungedeckt. Welchen Zug spielst du?', en: 'Black declines the gambit and develops the bishop. The e5 pawn is undefended. Which move do you play?' },
    hint: { de: 'Nach f4 ist die Diagonale e1–h4 offen. Verhindere zuerst das Damenschach auf h4.', en: 'After f4 the e1–h4 diagonal is open. Prevent the queen check on h4 first.' },
    sign: { de: 'Der Bauer e5 sieht frei aus, aber seit f4 ist die Diagonale e1–h4 zu deinem König offen – die schwarze Dame kommt in einem Zug nach h4.', en: "The e5 pawn looks free, but since f4 the e1–h4 diagonal to your king has been open – Black's queen reaches h4 in one move." },
    rule: { de: 'Hast du den f-Bauern gezogen, denk vor jedem Schlagen an das Damenschach auf h4 – am besten deckt dein Springer das Feld.', en: 'Once your f-pawn has moved, think of the queen check on h4 before every capture – ideally your knight covers that square.' },
    explain: { de: 'Nach fxe5 kommt Dh4+. Auf g3 schlägt Dxe4+ mit Gabel auf König und Turm h1, und nach Ke2 würde die Dame auf e4 sogar mattsetzen. Mit Sf3 nimmst du der Dame das Feld h4 und drohst erst dann wirklich, auf e5 zu schlagen.', en: 'After fxe5 comes Qh4+. On g3, Qxe4+ forks the king and the rook on h1, and after Ke2 the queen would even give mate on e4. With Nf3 you take the h4 square from the queen, and only then do you really threaten to capture on e5.' }
  });

  // 1. e4 e5 2. f4 d5 3. exd5 e4 4. d3 Nf6 5. dxe4 Nxe4 6. Nf3 Bc5 7. Qe2 Bf2+ 8. Kd1 Qxd5+
  // Lösung: 9. Nfd2 O-O 10. Qxe4
  T.push({
    id: 'koenigsgambit-falkbeer', openingId: 'koenigsgambit', side: 'w', type: 'punish', level: 3,
    name: { de: 'Falkbeer-Gegengambit: gefesselter Springer e4', en: 'Falkbeer Countergambit: pinned knight on e4' },
    line: ['e2e4', 'e7e5', 'f2f4', 'd7d5', 'e4d5', 'e5e4', 'd2d3', 'g8f6', 'd3e4', 'f6e4', 'g1f3', 'f8c5', 'd1e2', 'c5f2', 'e1d1', 'd8d5'],
    solution: ['f3d2', 'e8g8', 'e2e4'],
    ask: { de: 'Schwarz hat auf f2 Schach gegeben und dann mit Schach auf d5 geschlagen. Du musst das Schach auf der d-Linie decken. Mit welcher Figur?', en: 'Black gave check on f2 and then captured on d5 with check. You have to block the check on the d-file. With which piece?' },
    hint: { de: 'Der Springer e4 ist an den schwarzen König gefesselt. Greife ihn beim Dazwischenziehen ein weiteres Mal an.', en: "The knight on e4 is pinned to Black's king. Attack it once more as you block the check." },
    sign: { de: 'Der Springer e4 steht zwischen deiner Dame e2 und dem König e8: Er ist gefesselt und nur von der Dame d5 gedeckt – von d2 aus greift ihn dein Springer noch einmal an.', en: 'The knight on e4 stands between your queen on e2 and the king on e8: it is pinned and defended only by the queen on d5 – from d2 your knight attacks it once more.' },
    rule: { de: 'Musst du ein Schach abwehren, such die Abwehr, die zugleich eine gefesselte Figur ein weiteres Mal angreift.', en: 'When you have to answer a check, look for the reply that also attacks a pinned piece one more time.' },
    explain: { de: 'Sfd2 deckt das Schach und greift den Springer e4 zum zweiten Mal an – er hängt an der e-Linie fest. Nach 0-0 schlägst du mit Dxe4 eine Figur. Mit Sbd2 hätte Schwarz den Springer dagegen mit f5 halten können.', en: 'Nfd2 blocks the check and attacks the knight on e4 a second time – it is stuck on the e-file. After O-O you take a piece with Qxe4. With Nbd2, by contrast, Black could have held the knight with f5.' }
  });

  // 1. e4 e5 2. f4 exf4 3. Bc4 Qh4+
  // Verlockend: 4. g3 fxg3 5. Nf3 g2+ 6. Nxh4 gxh1=Q+   Richtig: Kf1
  // Natürliche Verteidigung: Nach fxg3 ist Sf3 der naheliegende Zug (Angriff auf die Dame); auch die zäheren Züge retten die Partie nicht.
  T.push({
    id: 'koenigsgambit-g3', openingId: 'koenigsgambit', side: 'w', type: 'avoid', level: 2,
    name: { de: 'Läufergambit: Schach auf h4', en: "Bishop's Gambit: check on h4" },
    line: ['e2e4', 'e7e5', 'f2f4', 'e5f4', 'f1c4', 'd8h4'],
    tempting: 'g2g3',
    refute: ['f4g3', 'g1f3', 'g3g2', 'f3h4', 'g2h1q'],
    safe: ['e1f1'],
    ask: { de: 'Schwarz gibt Schach auf h4. Du kannst den König ziehen oder einen Bauern dazwischenstellen. Was ist richtig?', en: 'Black gives check on h4. You can move the king or block with a pawn. Which is right?' },
    hint: { de: 'Ein dazwischengestellter Bauer wird einfach geschlagen, und dann hängt der Turm h1 in der Luft.', en: 'A blocking pawn is simply captured, and then the rook on h1 is left hanging.' },
    sign: { de: 'Die Dame h4 gibt Schach, und der schwarze Bauer f4 steht bereit: Ziehst du g3 dazwischen, schlägt er, und Bauer h2 und Turm h1 geraten unter Beschuss.', en: "The queen on h4 gives check and Black's pawn on f4 is ready: if you block with g3, it captures, and the h2 pawn and the rook on h1 come under fire." },
    rule: { de: 'Wehre ein Schach nicht mit einem Bauern ab, den ein gegnerischer Bauer einfach schlagen kann – oft ist der Königszug sicherer.', en: 'Do not block a check with a pawn that an enemy pawn can simply capture – moving the king is often safer.' },
    explain: { de: 'Nach g3 fxg3 droht ein Abzugsschach. Auf Sf3 folgt g2+, und nach Sxh4 schlägt der Bauer den Turm h1 und wird mit Schach zur Dame. Richtig ist Kf1: Der König steht dort sicher, und du gewinnst später mit Sf3 ein Tempo gegen die Dame.', en: 'After g3 fxg3 a discovered check is threatened. On Nf3 comes g2+, and after Nxh4 the pawn takes the rook on h1 and promotes to a queen with check. The right move is Kf1: the king is safe there, and later you gain a tempo on the queen with Nf3.' }
  });

  // 1. e4 e5 2. f4 exf4 3. Nf3 g5 4. h4 f6 5. Nxg5 fxg5
  // Lösung: 6. Qh5+ Ke7 7. Qxg5+ Nf6 8. e5
  T.push({
    id: 'koenigsgambit-f6', openingId: 'koenigsgambit', side: 'w', type: 'punish', level: 2,
    name: { de: 'Königsgambit: 4…f6 und das Schach auf h5', en: "King's Gambit: 4…f6 and the check on h5" },
    line: ['e2e4', 'e7e5', 'f2f4', 'e5f4', 'g1f3', 'g7g5', 'h2h4', 'f7f6', 'f3g5', 'f6g5'],
    solution: ['d1h5', 'e8e7', 'h5g5', 'g8f6', 'e4e5'],
    ask: { de: 'Schwarz hat g5 mit f6 gestützt, und du hast den Springer auf g5 geopfert. Wie geht der Angriff weiter?', en: 'Black supported g5 with f6, and you sacrificed the knight on g5. How does the attack continue?' },
    hint: { de: 'Mit f6 hat Schwarz die Diagonale h5–e8 geöffnet.', en: 'With f6 Black has opened the h5–e8 diagonal.' },
    sign: { de: 'Der schwarze f-Bauer hat f7 verlassen: Die Diagonale h5–e8 zum König ist offen, und deine Dame kommt von d1 mit Schach nach h5.', en: "Black's f-pawn has left f7: the h5–e8 diagonal to the king is open, and your queen gets from d1 to h5 with check." },
    rule: { de: 'Zieht der Gegner früh seinen f-Bauern, schau sofort, ob deine Dame auf h5 Schach geben kann.', en: 'When your opponent moves his f-pawn early, see at once whether your queen can give check on h5.' },
    explain: { de: 'Dh5+ treibt den König nach e7, und Dxg5+ holt mit Schach einen Bauern zurück. Auf Sf6 fesselt die Dame den Springer, und e5 gewinnt ihn. Der Zug f6 nimmt dem Springer g8 sein Feld und öffnet die Diagonale zum König – im Königsgambit fast immer ein Fehler.', en: "Qh5+ drives the king to e7, and Qxg5+ wins back a pawn with check. After Nf6 the queen pins the knight, and e5 wins it. The move f6 takes away the g8 knight's square and opens the diagonal to the king – almost always a mistake in the King's Gambit." }
  });

  // ───── evans-gambit ─────

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O dxc3 8. Qb3 Qf6 9. e5 Nxe5
  // Lösung: 10. Re1 d6 11. Bg5
  T.push({
    id: 'evans-gambit-te1', openingId: 'evans-gambit', side: 'w', type: 'punish', level: 3,
    name: { de: 'Evans-Gambit: Springer auf e5 gefesselt', en: 'Evans Gambit: knight pinned on e5' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'b2b4', 'c5b4', 'c2c3', 'b4a5', 'd2d4', 'e5d4', 'e1g1', 'd4c3', 'd1b3', 'd8f6', 'e4e5', 'c6e5'],
    solution: ['f1e1', 'd7d6', 'c1g5'],
    ask: { de: 'Schwarz hat mit dem Springer den Bauern e5 geschlagen. Sein König steht noch auf e8. Wie nutzt du das aus?', en: 'Black has taken the e5 pawn with the knight. His king is still on e8. How do you exploit that?' },
    hint: { de: 'Stelle den Turm auf die offene e-Linie.', en: 'Put the rook on the open e-file.' },
    sign: { de: 'Schwarzer Springer auf e5 vor dem König auf e8, die e-Linie ist offen – und ihn deckt nur die Dame f6, die dein Läufer von g5 aus angreifen kann.', en: 'Black knight on e5 in front of the king on e8, the e-file is open – and only the queen on f6 defends it, which your bishop can attack from g5.' },
    rule: { de: 'Eine gefesselte Figur gewinnst du, indem du ihre Verteidiger angreifst oder vertreibst.', en: 'You win a pinned piece by attacking its defenders or driving them away.' },
    explain: { de: 'Te1 fesselt den Springer e5 an den König. Schwarz deckt ihn mit d6, aber Lg5 greift die Dame an, die den Springer ebenfalls decken muss. Schwarz verliert mindestens eine Figur, und sein König kommt nicht mehr zur Rochade.', en: 'Re1 pins the knight on e5 to the king. Black defends it with d6, but Bg5 attacks the queen, which also has to defend the knight. Black loses at least a piece, and his king never gets to castle.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Bc5 6. d4 exd4 7. O-O Nge7 8. cxd4 Bb6 9. Ng5 O-O
  // Lösung: 10. Qh5 h6 11. Nxf7 Rxf7 12. Bxf7+
  T.push({
    id: 'evans-gambit-dh5', openingId: 'evans-gambit', side: 'w', type: 'punish', level: 2,
    name: { de: 'Evans-Gambit: Angriff auf h7 und f7', en: 'Evans Gambit: attack on h7 and f7' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'b2b4', 'c5b4', 'c2c3', 'b4c5', 'd2d4', 'e5d4', 'e1g1', 'g8e7', 'c3d4', 'c5b6', 'f3g5', 'e8g8'],
    solution: ['d1h5', 'h7h6', 'g5f7', 'f8f7', 'c4f7'],
    ask: { de: 'Schwarz hat den Springer nach e7 statt nach f6 entwickelt und kurz rochiert. Was fehlt seiner Königsstellung, und wie greifst du an?', en: "Black developed the knight to e7 instead of f6 and castled short. What is missing in his king's position, and how do you attack?" },
    hint: { de: 'Auf f6 steht kein Springer – also kann deine Dame mit einer Mattdrohung an den König heran.', en: 'There is no knight on f6 – so your queen can approach the king with a mate threat.' },
    sign: { de: 'Kein schwarzer Springer auf f6, dein Springer g5 greift h7 und f7 an, dein Läufer c4 zielt auf f7 – und deine Dame kommt frei nach h5.', en: 'No black knight on f6, your knight on g5 attacks h7 and f7, your bishop on c4 aims at f7 – and your queen has a free path to h5.' },
    rule: { de: 'Fehlt dem rochierten König der Springer auf f6, bring Dame und Springer zusammen gegen h7.', en: 'When the castled king has no knight on f6, bring queen and knight together against h7.' },
    explain: { de: 'Dh5 droht Matt auf h7. Nach h6 schlägt Sxf7 ein: Nimmt der Turm, gewinnst du mit Lxf7+ die Qualität und einen Bauern, und der Angriff läuft weiter. Ohne Springer auf f6 ist die Rochadestellung gegen Dame, Springer und Läufer c4 nicht zu halten.', en: 'Qh5 threatens mate on h7. After h6, Nxf7 crashes in: if the rook takes, Bxf7+ wins the exchange and a pawn, and the attack goes on. Without a knight on f6 the castled position cannot be held against queen, knight and the bishop on c4.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 Nf6 7. dxe5 Nxe4
  // Lösung: 8. Qd5 Qe7 9. Qxe4
  T.push({
    id: 'evans-gambit-dd5', openingId: 'evans-gambit', side: 'w', type: 'punish', level: 2,
    name: { de: 'Evans-Gambit: Doppelangriff der Dame', en: "Evans Gambit: the queen's double attack" },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'b2b4', 'c5b4', 'c2c3', 'b4a5', 'd2d4', 'g8f6', 'd4e5', 'f6e4'],
    solution: ['d1d5', 'd8e7', 'd5e4'],
    ask: { de: 'Schwarz hat mit dem Springer auf e4 geschlagen. Der Springer hat dort keinen Schutz. Was spielst du?', en: 'Black has captured on e4 with the knight. The knight has no protection there. What do you play?' },
    hint: { de: 'Suche einen Damenzug, der den Springer e4 angreift und zugleich Matt auf f7 droht.', en: 'Look for a queen move that attacks the knight on e4 and threatens mate on f7 at the same time.' },
    sign: { de: 'Der schwarze Springer e4 ist ungedeckt, dein Läufer c4 zielt auf f7 – und von d5 aus greift deine Dame den Springer und f7 zugleich an.', en: "Black's knight on e4 is undefended, your bishop on c4 aims at f7 – and from d5 your queen attacks the knight and f7 at once." },
    rule: { de: 'Ungedeckte Figur plus schwacher Punkt f7: Such das Feld, von dem deine Dame beides zugleich angreift.', en: 'An undefended piece plus the weak point f7: look for the square from which your queen attacks both at once.' },
    explain: { de: 'Dd5 greift den Springer e4 an und droht Dxf7#. Schwarz kann nur eines von beiden abwehren: Nach De7 nimmst du mit Dxe4 die Figur. Ein ungedeckter Springer und der schwache Punkt f7 – das reicht oft schon für einen Doppelangriff.', en: 'Qd5 attacks the knight on e4 and threatens Qxf7#. Black can parry only one of the two: after Qe7 you take the piece with Qxe4. An undefended knight and the weak point f7 – that is often enough for a double attack.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. b4 Bxb4 5. c3 Ba5 6. d4 exd4 7. O-O d6 8. cxd4 Bb6 9. Nc3 Bg4 10. Qa4 Bxf3
  // Verlockend: 11. gxf3 Bxd4   Richtig: d5
  T.push({
    id: 'evans-gambit-zwischenzug', openingId: 'evans-gambit', side: 'w', type: 'avoid', level: 3,
    name: { de: 'Evans-Gambit: Zwischenzug statt Zurückschlagen', en: 'Evans Gambit: in-between move instead of recapturing' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'b2b4', 'c5b4', 'c2c3', 'b4a5', 'd2d4', 'e5d4', 'e1g1', 'd7d6', 'c3d4', 'a5b6', 'b1c3', 'c8g4', 'd1a4', 'g4f3'],
    tempting: 'g2f3',
    refute: ['b6d4'],
    safe: ['d4d5'],
    ask: { de: 'Schwarz hat auf f3 deinen Springer geschlagen, der d4 gedeckt hat. Wie spielst du weiter?', en: 'Black has captured your knight on f3, which was defending d4. How do you continue?' },
    hint: { de: 'Der Läufer f3 läuft nicht weg. Dein Zwischenzug greift den gefesselten Springer c6 an.', en: 'The bishop on f3 will not run away. Your in-between move attacks the pinned knight on c6.' },
    sign: { de: 'Dein Bauer d4 ist ungedeckt, und der Läufer f3 lässt sich schlagen – aber der Springer c6 ist durch deine Dame a4 an den König gefesselt, und d5 würde ihn angreifen.', en: 'Your d4 pawn is undefended and the bishop on f3 can be taken – but the knight on c6 is pinned to the king by your queen on a4, and d5 would attack it.' },
    rule: { de: 'Musst du nicht sofort zurückschlagen, such erst einen Zwischenzug – besonders gegen eine gefesselte Figur.', en: 'If you do not have to recapture at once, look for an in-between move first – especially against a pinned piece.' },
    explain: { de: 'Nach gxf3 schlägt Lxd4: Schwarz hat zwei Bauern mehr, und dein Königsflügel ist aufgerissen. Stärker ist der Zwischenzug d5. Der Springer c6 ist durch die Dame a4 gefesselt, der Läufer f3 hängt weiter – du gewinnst die Figur zurück und behältst den Angriff.', en: 'After gxf3, Bxd4 follows: Black is two pawns up and your kingside is torn open. The in-between move d5 is stronger. The knight on c6 is pinned by the queen on a4, the bishop on f3 is still hanging – you win the piece back and keep the attack.' }
  });

  // ───── damengambit ─────

  // 1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5 5. Bg5 Nbd7
  // Verlockend: 6. Nxd5 Nxd5 7. Bxd8 Bb4+ 8. Qd2 Kxd8   Richtig: e3, Nf3, Qc2
  T.push({
    id: 'damengambit-elefantenfalle', openingId: 'damengambit', side: 'w', type: 'avoid', level: 1,
    name: { de: 'Elefantenfalle', en: 'Elephant trap' },
    line: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'c4d5', 'e6d5', 'c1g5', 'b8d7'],
    tempting: 'c3d5',
    refute: ['f6d5', 'g5d8', 'f8b4', 'd1d2', 'e8d8'],
    safe: ['e2e3', 'g1f3', 'd1c2'],
    ask: { de: 'Der Springer f6 ist gefesselt, und der Bauer d5 scheint deshalb nur einmal gedeckt zu sein. Welchen Zug spielst du?', en: 'The knight on f6 is pinned, so the d5 pawn seems to be defended only once. Which move do you play?' },
    hint: { de: 'Die Fesselung gilt nur der Dame, nicht dem König. Schwarz darf den Springer f6 ziehen, wenn er dafür mehr bekommt.', en: 'The pin is only against the queen, not the king. Black may move the knight on f6 if he gets more in return.' },
    sign: { de: 'Dein Läufer g5 fesselt den Springer f6 nur an die Dame d8, nicht an den König – und verlässt dein Springer c3 sein Feld, ist die Diagonale b4–e1 zu deinem König offen.', en: 'Your bishop on g5 pins the knight on f6 only to the queen on d8, not to the king – and once your knight on c3 leaves, the b4–e1 diagonal to your king is open.' },
    rule: { de: 'Eine Fesselung an die Dame hält nicht immer: Die Figur darf ziehen, wenn der Gegner danach mehr zurückbekommt.', en: 'A pin against the queen does not always hold: the piece may still move if your opponent gets more back afterwards.' },
    explain: { de: 'Nach Sxd5 schlägt Schwarz einfach mit Sxd5 zurück und lässt die Dame stehen: Auf Lxd8 folgt Lb4+, und du musst mit Dd2 deine eigene Dame dazwischenstellen. Schwarz nimmt in Ruhe mit Kxd8 den Läufer, die gefesselte Dame läuft ihm nicht weg – am Ende hat er eine Figur mehr. Spiele ruhig e3 – der Bauer d5 läuft nicht weg.', en: 'After Nxd5 Black simply recaptures with Nxd5 and leaves the queen hanging: on Bxd8 comes Bb4+, and you have to block with your own queen on Qd2. Black calmly takes the bishop with Kxd8, since the pinned queen will not run away – in the end he is a piece up. Just play e3 – the d5 pawn will not run away.' }
  });

  // 1. d4 d5 2. c4 dxc4 3. e3 b5 4. a4 c6 5. axb5 cxb5
  // Lösung: 6. Qf3 Qc7 7. Qxa8
  T.push({
    id: 'damengambit-angenommen-df3', openingId: 'damengambit', side: 'w', type: 'punish', level: 1,
    name: { de: 'Angenommenes Damengambit: Diagonale nach a8', en: "Queen's Gambit Accepted: the diagonal to a8" },
    line: ['d2d4', 'd7d5', 'c2c4', 'd5c4', 'e2e3', 'b7b5', 'a2a4', 'c7c6', 'a4b5', 'c6b5'],
    solution: ['d1f3', 'd8c7', 'f3a8'],
    ask: { de: 'Schwarz klammert sich mit b5 und c6 an den Bauern c4, und du hast auf b5 getauscht. Welcher Zug gewinnt jetzt Material?', en: 'Black is clinging to the c4 pawn with b5 and c6, and you have exchanged on b5. Which move wins material now?' },
    hint: { de: 'Die lange weiße Diagonale bis a8 ist offen, und der Turm a8 hat keinen Schutz.', en: 'The long light-squared diagonal to a8 is open, and the rook on a8 has no protection.' },
    sign: { de: 'Auf b7 und c6 steht kein schwarzer Bauer mehr: Die Diagonale von f3 bis a8 ist leer, und an ihrem Ende steht der ungedeckte Turm a8.', en: 'No black pawn is left on b7 or c6: the diagonal from f3 to a8 is empty, and at its end stands the undefended rook on a8.' },
    rule: { de: 'Hat der Gegner b- und c-Bauern vorgezogen, sieh dir die lange Diagonale an: Oft hängt der Turm in der Ecke.', en: 'Once your opponent has advanced his b- and c-pawns, look at the long diagonal: the rook in the corner is often hanging.' },
    explain: { de: 'Df3 greift den Turm a8 an, und Schwarz kann ihn nicht retten: Stellt er den Springer nach c6 dazwischen, schlägt ihn die Dame mit Schach. Nach Dc7 nimmst du mit Dxa8 den ganzen Turm. Merke: Im Angenommenen Damengambit lässt sich der Bauer c4 nicht mit b5 halten.', en: "Qf3 attacks the rook on a8, and Black cannot save it: if he blocks with the knight on c6, the queen takes it with check. After Qc7 you take the whole rook with Qxa8. Remember: in the Queen's Gambit Accepted the c4 pawn cannot be held with b5." }
  });

  // 1. d4 d5 2. c4 e5 3. dxe5 d4 4. e3 Bb4+ 5. Bd2 dxe3
  // Verlockend: 6. Bxb4 exf2+ 7. Ke2 fxg1=N+   Richtig: fxe3
  T.push({
    id: 'damengambit-albin-lasker', openingId: 'damengambit', side: 'w', type: 'avoid', level: 2,
    name: { de: 'Albins Gegengambit: Lasker-Falle', en: 'Albin Countergambit: Lasker trap' },
    line: ['d2d4', 'd7d5', 'c2c4', 'e7e5', 'd4e5', 'd5d4', 'e2e3', 'f8b4', 'c1d2', 'd4e3'],
    tempting: 'd2b4',
    refute: ['e3f2', 'e1e2', 'f2g1n'],
    safe: ['f2e3'],
    ask: { de: 'Du hast d4 mit e3 angegriffen; Schwarz hat Schach gegeben und auf e3 geschlagen. Jetzt hängen sein Läufer b4 und sein Bauer e3. Was schlägst du?', en: 'You attacked d4 with e3; Black gave check and captured on e3. Now his bishop on b4 and his pawn on e3 are both hanging. What do you capture?' },
    hint: { de: 'Der Bauer e3 ist gefährlicher als der Läufer: Er kann auf f2 mit Schach schlagen.', en: 'The e3 pawn is more dangerous than the bishop: it can capture on f2 with check.' },
    sign: { de: 'Der schwarze Bauer e3 steht nah an deinem König e1 und kann auf f2 mit Schach schlagen – er ist gefährlicher als der ungedeckte Läufer b4.', en: "Black's pawn on e3 is close to your king on e1 and can capture on f2 with check – it is more dangerous than the undefended bishop on b4." },
    rule: { de: 'Hängen zwei Dinge zugleich, schlage zuerst das, was deinem König Schach geben kann.', en: 'When two things are hanging at once, first take the one that can give check to your king.' },
    explain: { de: 'Nach Lxb4 schlägt der Bauer mit Schach auf f2, und nach Ke2 schlägt er auf g1 und wird zum Springer – wieder mit Schach. Du verlierst Material. Mit fxe3 beseitigst du den gefährlichen Bauern sofort. Noch besser spielst du im vierten Zug Sf3 statt e3.', en: 'After Bxb4 the pawn captures on f2 with check, and after Ke2 it captures on g1 and becomes a knight – again with check. You lose material. With fxe3 you get rid of the dangerous pawn at once. Even better is to play Nf3 instead of e3 on move four.' }
  });

  // 1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7 7. Rc1 a6 8. cxd5 exd5 9. Bd3 c6 10. Qc2 Re8 11. O-O Ne4 12. Bf4 f5
  // Lösung: 13. Nxd5 cxd5 14. Bc7
  // Natürliche Verteidigung: Schwarz verliert am wenigsten, wenn er das Opfer ablehnt (ein Bauer weniger); gezeigt wird die Annahme mit dem Damenfang.
  T.push({
    id: 'damengambit-rubinstein', openingId: 'damengambit', side: 'w', type: 'punish', level: 3,
    name: { de: 'Rubinstein-Falle', en: 'Rubinstein trap' },
    line: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'c1g5', 'f8e7', 'e2e3', 'e8g8', 'g1f3', 'b8d7', 'a1c1', 'a7a6', 'c4d5', 'e6d5', 'f1d3', 'c7c6', 'd1c2', 'f8e8', 'e1g1', 'f6e4', 'g5f4', 'f7f5'],
    solution: ['c3d5', 'c6d5', 'f4c7'],
    ask: { de: 'Schwarz hat den Springer e4 mit f5 gestützt. Schau dir die schwarze Dame an: Wie gewinnst du Material?', en: "Black has supported the knight on e4 with f5. Look at Black's queen: how do you win material?" },
    hint: { de: 'Die Dame d8 hat nur einen Ausweg: über c7. Öffne die c-Linie mit einem Opfer.', en: 'The queen on d8 has only one way out: via c7. Open the c-file with a sacrifice.' },
    sign: { de: 'Die Dame d8 ist von eigenen Figuren umstellt, ihr einziger Ausgang führt über c7 – dorthin zielt dein Läufer f4, und hinter dem Springer c3 steht deine Dame c2.', en: 'The queen on d8 is hemmed in by its own pieces, its only way out leads via c7 – that is where your bishop on f4 aims, and behind the knight on c3 stands your queen on c2.' },
    rule: { de: 'Hat die gegnerische Dame kaum Felder, such einen Zug, der ihr das letzte nimmt – dafür lohnt sich auch ein Opfer.', en: 'When the enemy queen has hardly any squares, look for a move that takes away the last one – even a sacrifice is worth it.' },
    explain: { de: 'Sxd5 opfert den Springer: Nach cxd5 zieht Lc7, und die Dame d8 ist gefangen – alle Felder sind von eigenen Figuren verstellt. Nimmt Schwarz nicht, hast du einfach einen Bauern mehr. Akiba Rubinstein ist selbst zweimal in diese Falle gegangen.', en: 'Nxd5 sacrifices the knight: after cxd5 comes Bc7, and the queen on d8 is trapped – all its squares are blocked by its own pieces. If Black does not take, you are simply a pawn up. Akiba Rubinstein himself fell into this trap twice.' }
  });

  // 1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Nbd7 5. e3 c6 6. Nf3 Qa5 7. Nd2 dxc4
  // Verlockend: 8. Nxc4 Qxg5   Richtig: Bxf6
  T.push({
    id: 'damengambit-cambridge-springs', openingId: 'damengambit', side: 'w', type: 'avoid', level: 2,
    name: { de: 'Cambridge-Springs-Falle', en: 'Cambridge Springs trap' },
    line: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'c1g5', 'b8d7', 'e2e3', 'c7c6', 'g1f3', 'd8a5', 'f3d2', 'd5c4'],
    tempting: 'd2c4',
    refute: ['a5g5'],
    safe: ['g5f6'],
    ask: { de: 'Schwarz hat auf c4 geschlagen. Wie holst du dir den Bauern zurück, ohne etwas einzustellen?', en: 'Black has captured on c4. How do you win the pawn back without leaving anything hanging?' },
    hint: { de: 'Die Dame a5 schaut entlang der fünften Reihe bis zu deinem Läufer g5.', en: 'The queen on a5 looks along the fifth rank all the way to your bishop on g5.' },
    sign: { de: 'Seit dxc4 ist die fünfte Reihe leer: Die Dame a5 greift deinen ungedeckten Läufer g5 an – der Springer d2 deckt ihn nicht mehr.', en: 'Since dxc4 the fifth rank has been empty: the queen on a5 attacks your undefended bishop on g5 – the knight on d2 no longer defends it.' },
    rule: { de: 'Schau nach jedem Bauerntausch, welche Linie oder Reihe jetzt offen ist – und welche deiner Figuren dort ungedeckt steht.', en: 'After every pawn exchange, see which file or rank is now open – and which of your pieces stands undefended on it.' },
    explain: { de: 'Mit dem Schlagen auf c4 hat Schwarz die fünfte Reihe geöffnet: Die Dame a5 greift deinen Läufer g5 an. Nach Sxc4 nimmt Dxg5 den Läufer und entkommt zugleich dem Springer. Tausche darum erst mit Lxf6 ab; nach Sxf6 holst du mit Sxc4 den Bauern mit Tempo zurück.', en: 'By capturing on c4 Black has opened the fifth rank: the queen on a5 attacks your bishop on g5. After Nxc4, Qxg5 takes the bishop and escapes the knight at the same time. So trade with Bxf6 first; after Nxf6 you win the pawn back with tempo by Nxc4.' }
  });

  // ───── london ─────

  // 1. d4 d5 2. Bf4 c5 3. e3 Qb6 4. Nc3 Qxb2
  // Lösung: 5. Nxd5 Na6 6. Bxa6
  // Natürliche Verteidigung: Sa6 ist die naheliegende Deckung von c7; am zähesten ist Lf5, aber auch dann verliert Schwarz entscheidend Material.
  T.push({
    id: 'london-bauer-b2', openingId: 'london', side: 'w', type: 'punish', level: 2,
    name: { de: 'Londoner System: vergifteter Bauer b2', en: 'London System: poisoned pawn on b2' },
    line: ['d2d4', 'd7d5', 'c1f4', 'c7c5', 'e2e3', 'd8b6', 'b1c3', 'b6b2'],
    solution: ['c3d5', 'b8a6', 'f1a6'],
    ask: { de: 'Schwarz hat mit der Dame den Bauern b2 geschlagen. Seit sie d8 verlassen hat, fehlt dort hinten ein Verteidiger. Was spielst du?', en: 'Black has captured the b2 pawn with the queen. Since she left d8, a defender is missing back there. What do you play?' },
    hint: { de: 'Dein Springer will nach c7: Von dort gabelt er König und Turm, und dein Läufer f4 deckt das Feld schon.', en: 'Your knight wants to reach c7: from there it forks king and rook, and your bishop on f4 already covers that square.' },
    sign: { de: 'Die schwarze Dame b2 fehlt auf d8: Der Bauer d5 ist ungedeckt, und auf c7 zielt schon dein Läufer f4 – dein Springer c3 kommt über d5 dorthin.', en: "Black's queen on b2 is missing from d8: the d5 pawn is undefended, and your bishop on f4 already aims at c7 – your knight on c3 gets there via d5." },
    rule: { de: 'Geht die gegnerische Dame auf Bauernjagd nach b2, schau sofort, was sie zu Hause nicht mehr deckt – oft das Feld c7.', en: 'When the enemy queen goes pawn hunting on b2, see at once what it no longer defends at home – often the c7 square.' },
    explain: { de: 'Sxd5 droht die Gabel auf c7, und deckt Schwarz mit Sa6, schlägt Lxa6 den Verteidiger weg. Schwarz verliert mindestens die Qualität, und seine Dame steht im Abseits. Deshalb ist b2 im Londoner System oft vergiftet, wenn dein Springer nach c3 kann.', en: 'Nxd5 threatens the fork on c7, and if Black defends with Na6, Bxa6 removes the defender. Black loses at least the exchange, and his queen is out of play. That is why b2 is often poisoned in the London System when your knight can go to c3.' }
  });

  // 1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6 5. Nd2 e6 6. Ngf3 Bd6 7. Bg3 O-O 8. Bd3 Qe7 9. Ne5 Nd7 10. Nxd7 Bxd7 11. Bxd6 Qxd6 12. dxc5 Qxc5
  // Lösung: 13. Bxh7+ Kxh7 14. Qh5+ Kg8 15. Ne4
  T.push({
    id: 'london-laeuferopfer-h7', openingId: 'london', side: 'w', type: 'punish', level: 3,
    name: { de: 'Londoner System: Läuferopfer auf h7', en: 'London System: bishop sacrifice on h7' },
    line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'e7e6', 'g1f3', 'f8d6', 'f4g3', 'e8g8', 'f1d3', 'd8e7', 'f3e5', 'f6d7', 'e5d7', 'c8d7', 'g3d6', 'e7d6', 'd4c5', 'd6c5'],
    solution: ['d3h7', 'g8h7', 'd1h5', 'h7g8', 'd2e4'],
    ask: { de: 'Schwarz hat mit der Dame auf c5 zurückgeschlagen. Auf f6 steht kein Springer mehr. Welches klassische Opfer geht jetzt?', en: 'Black has recaptured on c5 with the queen. There is no knight left on f6. Which classic sacrifice works now?' },
    hint: { de: 'Läufer, Dame und Springer müssen zusammenspielen. Der Springer d2 kommt über e4 mit Tempo ins Spiel.', en: 'Bishop, queen and knight have to work together. The knight on d2 joins in via e4 with tempo.' },
    sign: { de: 'Kein schwarzer Springer auf f6, dein Läufer d3 zielt auf h7, deine Dame kommt nach h5 – und dein Springer d2 kann über e4 die Dame c5 angreifen.', en: 'No black knight on f6, your bishop on d3 aims at h7, your queen can reach h5 – and your knight on d2 can attack the queen on c5 via e4.' },
    rule: { de: 'Opfere den Läufer auf h7 nur, wenn Dame und Springer sofort nachkommen – zähle vorher, ob wirklich drei Figuren mitspielen.', en: 'Sacrifice the bishop on h7 only if queen and knight follow at once – first count whether three pieces really join in.' },
    explain: { de: 'Lxh7+ Kxh7, Dh5+ Kg8 und dann Se4: Der Springer greift die Dame c5 an und will nach g5, wo er Matt auf h7 droht. Schlägt der Bauer d5 den Springer, hängt die Dame c5. Schwarz muss Material zurückgeben, und du behältst mindestens einen Bauern mehr.', en: 'Bxh7+ Kxh7, Qh5+ Kg8 and then Ne4: the knight attacks the queen on c5 and is heading for g5, where it threatens mate on h7. If the d5 pawn takes the knight, the queen on c5 hangs. Black has to give material back, and you stay at least a pawn up.' }
  });

  // 1. d4 Nf6 2. Bf4 g6 3. Nf3 Bg7 4. e3 O-O 5. Be2 d6 6. h3 Nbd7 7. O-O Qe8 8. c4 e5 9. dxe5 dxe5
  // Verlockend: 10. Nxe5 Nxe5 11. Bxe5 Qxe5   Richtig: Bh2
  // Natürliche Verteidigung: Nach Sxe5 Sxe5 ist das Zurückschlagen Lxe5 naheliegend; ohne es bleibt Weiß ebenfalls eine Figur im Rückstand.
  T.push({
    id: 'london-koenigsindisch-e5', openingId: 'london', side: 'w', type: 'avoid', level: 2,
    name: { de: 'London gegen Königsindisch: der Bauer e5', en: "London vs. King's Indian: the e5 pawn" },
    line: ['d2d4', 'g8f6', 'c1f4', 'g7g6', 'g1f3', 'f8g7', 'e2e3', 'e8g8', 'f1e2', 'd7d6', 'h2h3', 'b8d7', 'e1g1', 'd8e8', 'c2c4', 'e7e5', 'd4e5', 'd6e5'],
    tempting: 'f3e5',
    refute: ['d7e5', 'f4e5', 'e8e5'],
    safe: ['f4h2'],
    ask: { de: 'Schwarz hat e5 durchgesetzt, und dein Läufer f4 ist angegriffen. Der Bauer e5 ist zweimal angegriffen und scheinbar nur einmal gedeckt. Was spielst du?', en: 'Black has pushed through e5, and your bishop on f4 is attacked. The e5 pawn is attacked twice and seems to be defended only once. What do you play?' },
    hint: { de: 'Zähle die Verteidiger von e5 genau: Die Dame e8 steht hinter dem Bauern.', en: 'Count the defenders of e5 carefully: the queen on e8 stands behind the pawn.' },
    sign: { de: 'Der Bauer e5 ist zweimal angegriffen, aber auch zweimal gedeckt: vom Springer d7 und von der Dame e8, die auf der e-Linie hinter ihm steht.', en: 'The e5 pawn is attacked twice but also defended twice: by the knight on d7 and by the queen on e8, which stands behind it on the e-file.' },
    rule: { de: 'Zähle vor dem Schlagen auch die Verteidiger, die weiter hinten auf derselben Linie stehen.', en: 'Before you capture, also count the defenders standing further back on the same file.' },
    explain: { de: 'Nach Sxe5 Sxe5, Lxe5 schlägt Dxe5 – die Dame e8 deckt den Bauern von hinten, und du hast eine Figur für einen Bauern gegeben. Zieh den Läufer nach h2 zurück: Genau dafür hast du h3 gespielt.', en: 'After Nxe5 Nxe5, Bxe5 comes Qxe5 – the queen on e8 defends the pawn from behind, and you have given a piece for a pawn. Retreat the bishop to h2: that is exactly why you played h3.' }
  });

  // ───── englisch ─────

  // 1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 Nd4 5. Nxe5 Qe7
  // Verlockend: 6. Nd3 Nf3#   Richtig: f4
  T.push({
    id: 'englisch-matt-f3', openingId: 'englisch', side: 'w', type: 'avoid', level: 2,
    name: { de: 'Englisch: ersticktes Matt auf f3', en: 'English Opening: smothered mate on f3' },
    line: ['c2c4', 'e7e5', 'b1c3', 'g8f6', 'g1f3', 'b8c6', 'g2g3', 'c6d4', 'f3e5', 'd8e7'],
    tempting: 'e5d3',
    refute: ['d4f3'],
    safe: ['f2f4'],
    ask: { de: 'Du hast den Bauern e5 geschlagen, und die Dame e7 greift deinen Springer an. Wohin mit ihm – oder deckst du ihn?', en: 'You have taken the e5 pawn, and the queen on e7 attacks your knight. Where should it go – or do you defend it?' },
    hint: { de: 'Der Springer d4 schielt nach f3. Dein e-Bauer ist an den König gefesselt, sobald dein Springer die e-Linie verlässt.', en: 'The knight on d4 is eyeing f3. Your e-pawn is pinned to the king as soon as your knight leaves the e-file.' },
    sign: { de: 'Schwarzer Springer auf d4, schwarze Dame auf e7: Zwischen ihr und deinem König e1 stehen nur dein Springer e5 und der Bauer e2 – genau die beiden, die f3 decken.', en: 'Black knight on d4, black queen on e7: between it and your king on e1 stand only your knight on e5 and the e2 pawn – the very two that guard f3.' },
    rule: { de: 'Steht die gegnerische Dame deinem König auf einer Linie gegenüber, halte die Linie geschlossen – ein gefesselter Bauer deckt nichts.', en: 'When the enemy queen faces your king on a file, keep the file closed – a pinned pawn defends nothing.' },
    explain: { de: 'Nach Sd3 setzt Sf3# matt: Der Bauer e2 ist durch die Dame gefesselt und darf nicht schlagen, und der König hat kein Feld. Mit f4 hältst du den Springer auf e5 und die e-Linie geschlossen. Einfacher ist es, im fünften Zug Lg2 zu spielen und e5 gar nicht zu nehmen.', en: 'After Nd3, Nf3# is mate: the e2 pawn is pinned by the queen and may not capture, and the king has no square. With f4 you keep the knight on e5 and the e-file closed. It is simpler to play Bg2 on move five and not take on e5 at all.' }
  });

  // 1. c4 e5 2. Nc3 Nf6 3. g3 Nc6 4. Bg2 Bc5 5. e3 d6 6. Nge2 Be6
  // Lösung: 7. d4 exd4 8. exd4 Bb6 9. d5
  // Natürliche Verteidigung: Am zähesten ist Lxc4 (Schwarz gibt die Figur für zwei Bauern); gezeigt wird der Rückzug des Läufers mit der Gabel.
  T.push({
    id: 'englisch-bauerngabel', openingId: 'englisch', side: 'w', type: 'punish', level: 1,
    name: { de: 'Englisch: Bauerngabel auf d5', en: 'English Opening: pawn fork on d5' },
    line: ['c2c4', 'e7e5', 'b1c3', 'g8f6', 'g2g3', 'b8c6', 'f1g2', 'f8c5', 'e2e3', 'd7d6', 'g1e2', 'c8e6'],
    solution: ['d2d4', 'e5d4', 'e3d4', 'c5b6', 'd4d5'],
    ask: { de: 'Schwarz hat den Läufer nach e6 entwickelt und greift c4 an. Wie bestrafst du die Aufstellung der schwarzen Läufer?', en: "Black has developed the bishop to e6 and attacks c4. How do you punish the placement of Black's bishops?" },
    hint: { de: 'Ein Bauer kann zwei Figuren nacheinander angreifen: erst den Läufer c5, dann Läufer und Springer zugleich.', en: 'A pawn can attack two pieces one after the other: first the bishop on c5, then bishop and knight at once.' },
    sign: { de: 'Schwarzer Läufer auf c5, Springer auf c6 und Läufer auf e6: Dein d-Bauer greift mit d4 den ersten an und kann danach auf d5 die beiden anderen gabeln.', en: 'Black bishop on c5, knight on c6 and bishop on e6: your d-pawn attacks the first with d4 and can then fork the other two on d5.' },
    rule: { de: 'Stehen zwei gegnerische Figuren mit einem Feld Abstand auf derselben Reihe, such die Bauerngabel dazwischen.', en: 'When two enemy pieces stand on the same rank with one square between them, look for the pawn fork in between.' },
    explain: { de: 'Der Vorstoß d4 greift den Läufer c5 an. Nach exd4 exd4 muss er ziehen, und d5 gabelt den Läufer e6 und den Springer c6. Schwarz verliert eine Figur. Dafür hast du e3 und Sge2 gespielt: Der Zug d4 ist immer gedeckt.', en: 'The advance d4 attacks the bishop on c5. After exd4 exd4 it has to move, and d5 forks the bishop on e6 and the knight on c6. Black loses a piece. That is what e3 and Nge2 were for: the move d4 is always supported.' }
  });

  // 1. c4 e5 2. Nc3 Nf6 3. Nf3 Nc6 4. g3 Bb4 5. Nd5 Nxd5 6. cxd5 e4 7. dxc6 exf3
  // Lösung: 8. Qb3 a5 9. a3
  T.push({
    id: 'englisch-db3', openingId: 'englisch', side: 'w', type: 'punish', level: 3,
    name: { de: 'Englisch: Doppelangriff auf b4 und b7', en: 'English Opening: double attack on b4 and b7' },
    line: ['c2c4', 'e7e5', 'b1c3', 'g8f6', 'g1f3', 'b8c6', 'g2g3', 'f8b4', 'c3d5', 'f6d5', 'c4d5', 'e5e4', 'd5c6', 'e4f3'],
    solution: ['d1b3', 'a7a5', 'a2a3'],
    ask: { de: 'Beide Seiten haben einen Springer geschlagen, und überall hängen Bauern. Welcher ruhige Zug gewinnt eine Figur?', en: 'Both sides have captured a knight, and pawns are hanging everywhere. Which quiet move wins a piece?' },
    hint: { de: 'Der Läufer b4 hat keinen Schutz. Greife ihn mit der Dame an und drohe dabei noch etwas.', en: 'The bishop on b4 has no protection. Attack it with the queen and threaten something else as well.' },
    sign: { de: 'Der schwarze Läufer b4 ist ungedeckt, und dein Bauer c6 greift b7 an – auf der b-Linie zielt deine Dame von b3 aus erst auf den Läufer und dahinter auf b7.', en: "Black's bishop on b4 is undefended, and your pawn on c6 attacks b7 – from b3 your queen aims along the b-file first at the bishop and, behind it, at b7." },
    rule: { de: 'Eine ungedeckte Figur ist ein Ziel: Greife sie so an, dass dein Zug gleich noch eine zweite Drohung aufstellt.', en: 'An undefended piece is a target: attack it with a move that sets up a second threat as well.' },
    explain: { de: 'Db3 greift den Läufer b4 an und droht zugleich, mit dem Bauern auf b7 zu schlagen. Deckt Schwarz den Läufer mit a5, vertreibt ihn a3 – und sobald er zieht, kostet das Schlagen auf b7 den Läufer c8. Schwarz verliert eine Figur.', en: 'Qb3 attacks the bishop on b4 and at the same time threatens to capture on b7 with the pawn. If Black defends the bishop with a5, a3 chases it away – and as soon as it moves, the capture on b7 costs the bishop on c8. Black loses a piece.' }
  });

  // ───── offenes-spiel ─────

  // 1. e4 e5 2. Qh5 Nc6 3. Bc4
  // Verlockend: 3... Nf6 4. Qxf7#   Richtig: g6, Qe7
  T.push({
    id: 'offenes-spiel-schaefermatt', openingId: 'offenes-spiel', side: 'b', type: 'avoid', level: 1,
    name: { de: 'Schäfermatt', en: "Scholar's mate" },
    line: ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4'],
    tempting: 'g8f6',
    refute: ['h5f7'],
    safe: ['g7g6', 'd8e7'],
    ask: { de: 'Dame und Läufer zielen auf f7. Du möchtest die Dame am liebsten sofort vertreiben. Welchen Zug spielst du?', en: 'Queen and bishop are aiming at f7. You would love to chase the queen away at once. Which move do you play?' },
    hint: { de: 'Decke zuerst f7 oder sperre der Dame den Weg dorthin. Erst danach wird sie gejagt.', en: "First defend f7 or block the queen's path to it. Only then do you chase her." },
    sign: { de: 'Weiße Dame auf h5 und Läufer auf c4 zielen beide auf f7 – und f7 deckt nur dein König.', en: 'White queen on h5 and bishop on c4 both aim at f7 – and only your king defends f7.' },
    rule: { de: 'Zielen zwei Figuren auf f7, wird erst gedeckt und dann angegriffen – eine Mattdrohung geht jeder eigenen Idee vor.', en: 'When two pieces aim at f7, defend first and attack later – a mate threat comes before any idea of your own.' },
    explain: { de: 'Sf6 greift die Dame an, aber Dxf7# ist Matt – der Springer kommt einen Zug zu spät. Mit g6 sperrst du der Dame den Weg; nach Df3 deckst du f7 mit Sf6 und entwickelst dich dabei. Die weiße Dame steht dann nur im Weg.', en: "Nf6 attacks the queen, but Qxf7# is mate – the knight comes one move too late. With g6 you block the queen's path; after Qf3 you defend f7 with Nf6 and develop at the same time. White's queen is then merely in the way." }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. d4 Nxd4 9. Nxd4 exd4 10. Qxd4
  // Lösung: 10... c5 11. Qd3 c4
  T.push({
    id: 'offenes-spiel-arche-noah', openingId: 'offenes-spiel', side: 'b', type: 'punish', level: 2,
    name: { de: 'Arche-Noah-Falle', en: "Noah's Ark trap" },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'd7d6', 'd2d4', 'c6d4', 'f3d4', 'e5d4', 'd1d4'],
    solution: ['c7c5', 'd4d3', 'c5c4'],
    ask: { de: 'Weiß hat ohne c3 sofort d4 gespielt und mit der Dame auf d4 zurückgeschlagen. Wie fängst du den Läufer b3?', en: 'White played d4 at once without c3 and recaptured on d4 with the queen. How do you trap the bishop on b3?' },
    hint: { de: 'Deine Bauern rücken mit Tempo gegen die Dame vor.', en: 'Your pawns advance with tempo against the queen.' },
    sign: { de: 'Weißer Läufer auf b3 vor deinen Bauern a6 und b5, der Bauer c2 verstellt ihm den Rückzug – und die Dame d4 lässt sich von c5 mit Tempo angreifen.', en: 'White bishop on b3 in front of your pawns on a6 and b5, the c2 pawn blocks its retreat – and the queen on d4 can be attacked with tempo by c5.' },
    rule: { de: 'Steht ein gegnerischer Läufer ohne Rückzug vor deinen Flügelbauern, rücke mit Tempo vor und sperre ihn ein.', en: 'When an enemy bishop stands in front of your wing pawns with no retreat, advance with tempo and lock it in.' },
    explain: { de: 'c5 vertreibt die Dame mit Tempo, und danach sperrt c4 den Läufer b3 ein: Er hat kein Feld mehr und geht für höchstens zwei Bauern verloren. Deshalb bereitet Weiß im Spanier den Vorstoß d4 mit c3 vor – der Läufer braucht das Feld c2.', en: 'c5 chases the queen away with tempo, and then c4 locks in the bishop on b3: it has no square left and is lost for two pawns at most. That is why White prepares the advance d4 with c3 in the Ruy Lopez – the bishop needs the c2 square.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Nc3 Nxe4 8. O-O Bxc3 9. bxc3
  // Verlockend: 9... Nxc3 10. Qe1+ Ne7 11. Qxc3   Richtig: d5
  T.push({
    id: 'offenes-spiel-springer-c3', openingId: 'offenes-spiel', side: 'b', type: 'avoid', level: 3,
    name: { de: 'Italienisch: Bauernraub auf c3', en: 'Italian Game: pawn grab on c3' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'c2c3', 'g8f6', 'd2d4', 'e5d4', 'c3d4', 'c5b4', 'b1c3', 'f6e4', 'e1g1', 'b4c3', 'b2c3'],
    tempting: 'e4c3',
    refute: ['d1e1', 'c6e7', 'e1c3'],
    safe: ['d7d5'],
    ask: { de: 'Du hast einen Bauern mehr, und dein Springer e4 kann noch einen auf c3 schlagen. Dein König steht aber noch in der Mitte. Was spielst du?', en: 'You are a pawn up, and your knight on e4 can take another one on c3. But your king is still in the center. What do you play?' },
    hint: { de: 'Die e-Linie ist offen. Ein Damenschach auf e1 würde zugleich einen Springer auf c3 angreifen.', en: 'The e-file is open. A queen check on e1 would attack a knight on c3 at the same time.' },
    sign: { de: 'Dein König e8 hat noch nicht rochiert, und die e-Linie ist offen: Schlägt dein Springer e4 auf c3, gibt die Dame von e1 aus Schach und greift ihn zugleich an.', en: 'Your king on e8 has not castled yet, and the e-file is open: if your knight on e4 captures on c3, the queen checks from e1 and attacks it at the same time.' },
    rule: { de: 'Kein Bauernraub mit dem König in der Mitte: Auf einer offenen Linie kommt das Schach, das zugleich deine Figur angreift.', en: 'No pawn grabbing with your king in the center: on an open file comes the check that also attacks your piece.' },
    explain: { de: 'Nach Sxc3 gibt De1+ Schach und greift den Springer an: Du musst das Schach decken, und Dxc3 gewinnt die Figur. Mit d5 schließt du die Diagonale des Läufers c4, stützt den Springer e4 und kommst zur Rochade.', en: 'After Nxc3, Qe1+ gives check and attacks the knight: you have to block the check, and Qxc3 wins the piece. With d5 you close the diagonal of the bishop on c4, support the knight on e4 and get to castle.' }
  });

  // 1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Na5 6. Bb5+ c6 7. dxc6 bxc6 8. Ba4 h6 9. Nf3 e4 10. Ne5
  // Lösung: 10... Qd4 11. Bxc6+ Nxc6 12. Nxc6 Qc5
  // Natürliche Verteidigung: Mit Lxc6+ versucht Weiß, den Springer zu retten; Stockfish gibt die Figur lieber gleich und bekommt ein paar Bauern dafür.
  T.push({
    id: 'offenes-spiel-dd4', openingId: 'offenes-spiel', side: 'b', type: 'punish', level: 3,
    name: { de: 'Zweispringerspiel: Damengabel auf d4', en: 'Two Knights Defense: queen fork on d4' },
    line: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6', 'f3g5', 'd7d5', 'e4d5', 'c6a5', 'c4b5', 'c7c6', 'd5c6', 'b7c6', 'b5a4', 'h7h6', 'g5f3', 'e5e4', 'f3e5'],
    solution: ['d8d4', 'a4c6', 'a5c6', 'e5c6', 'd4c5'],
    ask: { de: 'Weiß hat den Läufer nach a4 statt nach e2 zurückgezogen und den Springer nach e5 gestellt. Beide Figuren stehen ungedeckt. Was spielst du?', en: 'White retreated the bishop to a4 instead of e2 and put the knight on e5. Both pieces are undefended. What do you play?' },
    hint: { de: 'Suche ein Feld, von dem deine Dame beide Figuren zugleich angreift.', en: 'Look for a square from which your queen attacks both pieces at once.' },
    sign: { de: 'Der weiße Läufer a4 und der Springer e5 sind beide ungedeckt – von d4 aus erreicht deine Dame beide: den Läufer auf der vierten Reihe, den Springer diagonal.', en: "White's bishop on a4 and knight on e5 are both undefended – from d4 your queen reaches both: the bishop along the fourth rank, the knight diagonally." },
    rule: { de: 'Zwei ungedeckte Figuren laden zur Gabel ein: Such das Feld, von dem deine Dame beide sieht.', en: 'Two undefended pieces invite a fork: look for the square from which your queen sees both.' },
    explain: { de: 'Dd4 greift Springer e5 und Läufer a4 zugleich an. Nach Lxc6+ Sxc6, Sxc6 gewinnt Dc5 den Springer, der kein Rückzugsfeld hat; deckt Weiß stattdessen mit f4, fällt der Läufer a4. Du bekommst eine Figur für die geopferten Bauern.', en: 'Qd4 attacks the knight on e5 and the bishop on a4 at once. After Bxc6+ Nxc6, Nxc6, Qc5 wins the knight, which has no retreat square; if White defends with f4 instead, the bishop on a4 falls. You get a piece for the sacrificed pawns.' }
  });

  // ───── sizilianisch ─────

  // 1. e4 c5 2. Nf3 d6 3. c3 Nf6 4. Be2
  // Verlockend: 4... Nxe4 5. Qa4+ Nc6 6. Qxe4   Richtig: g6, Bd7
  T.push({
    id: 'sizilianisch-bauer-e4', openingId: 'sizilianisch', side: 'b', type: 'avoid', level: 1,
    name: { de: 'Alapin-Variante: vergifteter Bauer e4', en: 'Alapin Variation: poisoned pawn on e4' },
    line: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'c2c3', 'g8f6', 'f1e2'],
    tempting: 'f6e4',
    refute: ['d1a4', 'b8c6', 'a4e4'],
    safe: ['g7g6', 'c8d7'],
    ask: { de: 'Weiß hat den Läufer nach e2 gestellt und den Bauern e4 scheinbar vergessen. Welchen Zug spielst du?', en: 'White has put the bishop on e2 and seems to have forgotten the e4 pawn. Which move do you play?' },
    hint: { de: 'Mit c3 hat Weiß der Dame die Diagonale nach a4 geöffnet. Von dort gäbe sie Schach.', en: 'With c3 White has opened the diagonal to a4 for the queen. From there she would give check.' },
    sign: { de: 'Der Bauer e4 sieht frei aus, aber seit c3 kann die weiße Dame nach a4: Von dort gibt sie Schach und blickt die vierte Reihe entlang bis e4.', en: "The e4 pawn looks free, but since c3 White's queen can go to a4: from there it gives check and looks along the fourth rank all the way to e4." },
    rule: { de: 'Bevor du einen Mittelbauern schlägst, rechne nach, ob ein Damenschach zugleich deine schlagende Figur angreift.', en: 'Before you take a center pawn, work out whether a queen check would also attack the capturing piece.' },
    explain: { de: 'Nach Sxe4 gibt Da4+ Schach und greift zugleich den Springer e4 an – er geht verloren. Der Bauer e4 ist in solchen Stellungen nur scheinbar ungedeckt. Entwickle dich mit g6 weiter; nehmen kannst du den Bauern erst, wenn das Schach auf a4 nichts mehr einbringt.', en: 'After Nxe4, Qa4+ gives check and attacks the knight on e4 at the same time – it is lost. In positions like this the e4 pawn only looks undefended. Keep developing with g6; you can take the pawn only once the check on a4 no longer achieves anything.' }
  });

  // 1. e4 c5 2. d4 cxd4 3. c3 dxc3 4. Nxc3 Nc6 5. Nf3 e6 6. Bc4 Qc7 7. O-O Nf6 8. Qe2 Ng4 9. h3
  // Lösung: 9... Nd4 10. hxg4 Nxe2+
  T.push({
    id: 'sizilianisch-sibirische-falle', openingId: 'sizilianisch', side: 'b', type: 'punish', level: 3,
    name: { de: 'Morra-Gambit: Sibirische Falle', en: 'Smith–Morra Gambit: Siberian trap' },
    line: ['e2e4', 'c7c5', 'd2d4', 'c5d4', 'c2c3', 'd4c3', 'b1c3', 'b8c6', 'g1f3', 'e7e6', 'f1c4', 'd8c7', 'e1g1', 'g8f6', 'd1e2', 'f6g4', 'h2h3'],
    solution: ['c6d4', 'h3g4', 'd4e2'],
    ask: { de: 'Weiß will deinen Springer g4 mit h3 vertreiben. Du musst ihn aber gar nicht wegziehen. Was spielst du?', en: 'White wants to chase your knight from g4 with h3. But you do not have to move it at all. What do you play?' },
    hint: { de: 'Dame und Springer zielen auf h2. Nur der Springer f3 deckt das Feld – lenke ihn ab.', en: 'Queen and knight are aiming at h2. Only the knight on f3 defends that square – deflect it.' },
    sign: { de: 'Deine Dame c7 und dein Springer g4 zielen auf h2, das außer dem König nur der Springer f3 deckt – von d4 aus greift dein zweiter Springer ihn und die Dame e2 an.', en: 'Your queen on c7 and your knight on g4 aim at h2, which apart from the king only the knight on f3 defends – from d4 your other knight attacks it and the queen on e2.' },
    rule: { de: 'Deckt nur eine Figur das Mattfeld, lenke sie ab – am besten mit einem Zug, der zugleich die Dame angreift.', en: 'If only one piece guards the mating square, deflect it – ideally with a move that attacks the queen as well.' },
    explain: { de: 'Sd4 greift die Dame an und lenkt den Springer f3 ab: Nach Sxd4 setzt deine Dame auf h2 matt. Zieht die weiße Dame weg, schlägt dein Springer auf f3 mit Schach, und wieder folgt das Matt auf h2. Weiß muss die Dame geben.', en: "Nd4 attacks the queen and deflects the knight on f3: after Nxd4 your queen gives mate on h2. If White's queen moves away, your knight captures on f3 with check, and again mate on h2 follows. White has to give up the queen." }
  });

  // 1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 Nc6 6. Bc4 g6 7. Nxc6 bxc6 8. e5
  // Verlockend: 8... dxe5 9. Bxf7+ Kxf7 10. Qxd8   Richtig: Ng4
  T.push({
    id: 'sizilianisch-magnus-smith', openingId: 'sizilianisch', side: 'b', type: 'avoid', level: 3,
    name: { de: 'Magnus-Smith-Falle', en: 'Magnus Smith trap' },
    line: ['e2e4', 'c7c5', 'g1f3', 'd7d6', 'd2d4', 'c5d4', 'f3d4', 'g8f6', 'b1c3', 'b8c6', 'f1c4', 'g7g6', 'd4c6', 'b7c6', 'e4e5'],
    tempting: 'd6e5',
    refute: ['c4f7', 'e8f7', 'd1d8'],
    safe: ['f6g4'],
    ask: { de: 'Weiß greift mit e5 deinen Springer f6 an. Du kannst den Bauern schlagen oder den Springer ziehen. Was ist richtig?', en: 'White attacks your knight on f6 with e5. You can take the pawn or move the knight. Which is right?' },
    hint: { de: 'Wenn du auf e5 schlägst, öffnet sich die d-Linie – und deine Dame d8 wird nur vom König gedeckt.', en: 'If you capture on e5, the d-file opens – and your queen on d8 is defended only by the king.' },
    sign: { de: 'Weißer Läufer auf c4 zielt auf f7, und zwischen den Damen auf d1 und d8 steht nur dein Bauer d6 – deine Dame deckt allein der König.', en: 'White bishop on c4 aims at f7, and between the queens on d1 and d8 stands only your pawn on d6 – your queen is defended by the king alone.' },
    rule: { de: 'Deckt nur dein König die Dame, öffne die d-Linie nicht: Ein Läuferopfer mit Schach auf f7 lenkt ihn ab.', en: 'If only your king defends your queen, do not open the d-file: a bishop sacrifice with check on f7 deflects him.' },
    explain: { de: 'Nach dxe5 opfert Weiß mit Lxf7+ den Läufer: Dein König muss schlagen und gibt die Deckung der Dame auf, Dxd8 gewinnt sie. Zieh stattdessen den Springer nach g4. Merke dir das Motiv: Läufer auf c4, offene d-Linie, Dame nur vom König gedeckt.', en: 'After dxe5 White sacrifices the bishop with Bxf7+: your king has to take and gives up the defense of the queen, and Qxd8 wins it. Move the knight to g4 instead. Remember the pattern: bishop on c4, open d-file, queen defended only by the king.' }
  });

  // 1. e4 c5 2. Nc3 d6 3. g3 Nc6 4. Bg2 g6 5. d3 Bg7 6. f4 e6 7. Nf3 Nge7 8. O-O O-O 9. Be3 Nd4 10. Nxd4
  // Lösung: 10... cxd4 11. Bd2 dxc3
  T.push({
    id: 'sizilianisch-bauerngabel-d4', openingId: 'sizilianisch', side: 'b', type: 'punish', level: 1,
    name: { de: 'Geschlossene Variante: Bauerngabel auf d4', en: 'Closed Variation: pawn fork on d4' },
    line: ['e2e4', 'c7c5', 'b1c3', 'd7d6', 'g2g3', 'b8c6', 'f1g2', 'g7g6', 'd2d3', 'f8g7', 'f2f4', 'e7e6', 'g1f3', 'g8e7', 'e1g1', 'e8g8', 'c1e3', 'c6d4', 'f3d4'],
    solution: ['c5d4', 'e3d2', 'd4c3'],
    ask: { de: 'Weiß hat deinen Springer auf d4 geschlagen. Mit welcher Figur schlägst du zurück?', en: 'White has captured your knight on d4. Which piece do you recapture with?' },
    hint: { de: 'Ein Bauer auf d4 würde Läufer e3 und Springer c3 zugleich angreifen.', en: 'A pawn on d4 would attack the bishop on e3 and the knight on c3 at once.' },
    sign: { de: 'Weißer Läufer auf e3 und Springer auf c3 stehen mit einem Feld Abstand nebeneinander – schlägt dein Bauer c5 auf d4 zurück, greift er beide an.', en: 'White bishop on e3 and knight on c3 stand one square apart on the same rank – if your pawn on c5 recaptures on d4, it attacks both.' },
    rule: { de: 'Kannst du auf zwei Arten zurückschlagen, wähle die, die sofort etwas angreift – ein Bauer gabelt gern zwei Figuren.', en: 'If you can recapture in two ways, choose the one that attacks something at once – a pawn loves to fork two pieces.' },
    explain: { de: 'cxd4 schlägt mit dem Bauern zurück und gabelt Läufer e3 und Springer c3 – eine der beiden Figuren geht verloren. Mit Lxd4 hättest du nur getauscht. Schau bei jedem Tausch nach, welche Figur beim Zurückschlagen am meisten angreift.', en: 'cxd4 recaptures with the pawn and forks the bishop on e3 and the knight on c3 – one of the two pieces is lost. With Bxd4 you would only have traded. With every exchange, check which recapture attacks the most.' }
  });

  // ───── franzoesisch ─────

  // 1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3 cxd4 7. cxd4
  // Verlockend: 7... Nxd4 8. Nxd4 Qxd4 9. Bb5+   Richtig: Bd7
  // Natürliche Verteidigung: Nach Sxd4 Sxd4 ist Dxd4 der Zug, für den Schwarz auf d4 geschlagen hat; ohne ihn bleibt Schwarz eine Figur im Rückstand.
  T.push({
    id: 'franzoesisch-bauer-d4', openingId: 'franzoesisch', side: 'b', type: 'avoid', level: 1,
    name: { de: 'Vorstoßvariante: vergifteter Bauer d4', en: 'Advance Variation: poisoned pawn on d4' },
    line: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'e4e5', 'c7c5', 'c2c3', 'b8c6', 'g1f3', 'd8b6', 'f1d3', 'c5d4', 'c3d4'],
    tempting: 'c6d4',
    refute: ['f3d4', 'b6d4', 'd3b5'],
    safe: ['c8d7'],
    ask: { de: 'Der Bauer d4 ist zweimal angegriffen, und der Läufer d3 verstellt der weißen Dame die d-Linie. Welchen Zug spielst du?', en: "The d4 pawn is attacked twice, and the bishop on d3 blocks the d-file for White's queen. Which move do you play?" },
    hint: { de: 'Der Läufer d3 kann mit Schach wegziehen. Dann steht deine Dame auf d4 der weißen Dame gegenüber.', en: "The bishop on d3 can move away with check. Then your queen on d4 faces White's queen." },
    sign: { de: 'Der Läufer d3 steht vor der weißen Dame d1, deshalb wirkt der Bauer d4 schwach – aber der Läufer kann mit Schach nach b5 wegziehen, wenn dein Springer c6 fort ist.', en: "The bishop on d3 stands in front of White's queen on d1, so the d4 pawn looks weak – but the bishop can move away to b5 with check once your knight on c6 is gone." },
    rule: { de: 'Steht eine Figur nur vor ihrer Dame, zählt die Dame als Verteidiger mit, sobald die Figur mit Schach wegziehen kann.', en: 'A queen hidden behind its own piece still counts as a defender if that piece can move away with check.' },
    explain: { de: 'Nach Sxd4 Sxd4, Dxd4 zieht Lb5+ den Läufer mit Schach weg, und die weiße Dame schlägt deine Dame auf d4. Mit Ld7 nimmst du dem Läufer zuerst das Schachfeld b5 – erst danach droht das Schlagen auf d4 wirklich.', en: "After Nxd4 Nxd4, Qxd4 the bishop moves away with check by Bb5+, and White's queen captures your queen on d4. With Bd7 you first take the checking square b5 from the bishop – only then is the capture on d4 a real threat." }
  });

  // 1. e4 e6 2. d4 d5 3. Nc3 Nf6 4. e5 Nfd7 5. Nf3 c5 6. dxc5 Nc6 7. Bf4 Bxc5 8. Bd3
  // Verlockend: 8... O-O 9. Bxh7+ Kxh7 10. Ng5+ Kg8 11. Qh5   Richtig: a6, h6, Be7
  // Natürliche Verteidigung: Nach Lxh7+ ist Kxh7 das naheliegende Schlagen; am zähesten ist Kh8, wonach Schwarz nur den Bauern verliert.
  T.push({
    id: 'franzoesisch-laeuferopfer-h7', openingId: 'franzoesisch', side: 'b', type: 'avoid', level: 2,
    name: { de: 'Französisch: Läuferopfer auf h7', en: 'French Defense: bishop sacrifice on h7' },
    line: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'b1c3', 'g8f6', 'e4e5', 'f6d7', 'g1f3', 'c7c5', 'd4c5', 'b8c6', 'c1f4', 'f8c5', 'f1d3'],
    tempting: 'e8g8',
    refute: ['d3h7', 'g8h7', 'f3g5', 'h7g8', 'd1h5'],
    safe: ['a7a6', 'h7h6', 'c5e7'],
    ask: { de: 'Deine Figuren sind entwickelt, die Rochade liegt nahe. Der weiße Bauer e5 hat aber deinen Springer von f6 vertrieben. Welchen Zug spielst du?', en: "Your pieces are developed and castling suggests itself. But White's e5 pawn has driven your knight away from f6. Which move do you play?" },
    hint: { de: 'Läufer d3, Springer f3 und die Dame auf d1: Das reicht für das klassische Opfer auf h7, wenn kein Springer f6 deckt.', en: 'Bishop on d3, knight on f3 and the queen on d1: that is enough for the classic sacrifice on h7 when no knight on f6 defends.' },
    sign: { de: 'Weißer Bauer auf e5 nimmt deinem Springer das Feld f6, der Läufer d3 zielt auf h7, Springer f3 und Dame d1 stehen bereit – nach der Rochade deckt h7 nur dein König.', en: "White's pawn on e5 takes f6 from your knight, the bishop on d3 aims at h7, the knight on f3 and queen on d1 stand ready – after castling only your king defends h7." },
    rule: { de: 'Rochiere nicht kurz in einen Läufer hinein, der auf h7 zielt, wenn dir der Springer auf f6 als Verteidiger fehlt.', en: 'Do not castle short into a bishop aiming at h7 when you lack the knight on f6 as a defender.' },
    explain: { de: 'Nach 0-0 schlägt Lxh7+ ein: Auf Kxh7 folgen Sg5+ und Dh5, und das Matt auf h7 lässt sich nur noch mit Dxg5 verhindern – du gibst die Dame für zwei Figuren. Ohne Springer auf f6 ist die kurze Rochade hier zu früh. Spiele erst a6 oder h6.', en: 'After O-O, Bxh7+ crashes in: on Kxh7 come Ng5+ and Qh5, and mate on h7 can only be stopped by Qxg5 – you give the queen for two pieces. Without a knight on f6, castling short is premature here. Play a6 or h6 first.' }
  });

  // 1. e4 e6 2. d4 d5 3. e5 c5 4. c3 Nc6 5. Nf3 Qb6 6. Bd3 cxd4 7. cxd4 Bd7 8. Be3
  // Lösung: 8... Qxb2 9. Nbd2 Nb4
  T.push({
    id: 'franzoesisch-bauer-b2', openingId: 'franzoesisch', side: 'b', type: 'punish', level: 2,
    name: { de: 'Vorstoßvariante: Der Bauer b2 ist frei', en: 'Advance Variation: the b2 pawn is free' },
    line: ['e2e4', 'e7e6', 'd2d4', 'd7d5', 'e4e5', 'c7c5', 'c2c3', 'b8c6', 'g1f3', 'd8b6', 'f1d3', 'c5d4', 'c3d4', 'c8d7', 'c1e3'],
    solution: ['b6b2', 'b1d2', 'c6b4'],
    ask: { de: 'Weiß hat d4 mit dem Läufer von c1 aus gedeckt. Was hat dieser Läufer dafür aufgegeben?', en: 'White has defended d4 with the bishop from c1. What has this bishop given up in return?' },
    hint: { de: 'Prüfe, ob deine Dame nach dem Schlagen wieder herauskommt: Der Turm a1 hängt, der Springer b1 ist gebunden.', en: 'Check whether your queen gets out again after capturing: the rook on a1 is hanging, and the knight on b1 is tied down.' },
    sign: { de: 'Der weiße Läufer e3 hat c1 verlassen: Der Bauer b2 ist ungedeckt, deine Dame b6 greift ihn an, und dahinter steht der ungedeckte Turm a1.', en: "White's bishop on e3 has left c1: the b2 pawn is undefended, your queen on b6 attacks it, and behind it stands the undefended rook on a1." },
    rule: { de: 'Den Bauern b2 nimmst du mit der Dame nur, wenn du ihren Rückweg nachgerechnet hast – sonst wird sie dort gefangen.', en: 'Take the b2 pawn with your queen only after you have checked its way back – otherwise it gets trapped there.' },
    explain: { de: 'Dxb2 gewinnt einen Bauern und greift den Turm a1 an. Nach Sbd2 kommt Sb4 und tauscht den starken Läufer d3 ab oder dringt auf c2 ein; deine Dame ist nicht zu fangen. Sonst gilt: Auf b2 nimmst du nur, wenn du den Rückweg nachgerechnet hast.', en: 'Qxb2 wins a pawn and attacks the rook on a1. After Nbd2 comes Nb4, trading off the strong bishop on d3 or invading on c2; your queen cannot be trapped. Otherwise the rule is: take on b2 only when you have checked the way back.' }
  });

  // ───── caro-kann ─────

  // 1. e4 c6 2. d4 d5 3. e5 Bf5 4. h4
  // Verlockend: 4... e6 5. g4 Be4 6. f3 Bg6 7. h5   Richtig: h5, h6
  T.push({
    id: 'caro-kann-laeuferfang', openingId: 'caro-kann', side: 'b', type: 'avoid', level: 2,
    name: { de: 'Vorstoßvariante: gefangener Läufer', en: 'Advance Variation: trapped bishop' },
    line: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4e5', 'c8f5', 'h2h4'],
    tempting: 'e7e6',
    refute: ['g2g4', 'f5e4', 'f2f3', 'e4g6', 'h4h5'],
    safe: ['h7h5', 'h7h6'],
    ask: { de: 'Weiß hat den h-Bauern zwei Felder vorgezogen. Dein Läufer f5 steht außerhalb der Bauernkette. Welchen Zug spielst du?', en: 'White has advanced the h-pawn two squares. Your bishop on f5 stands outside the pawn chain. Which move do you play?' },
    hint: { de: 'Dein Läufer braucht ein Rückzugsfeld auf der Diagonale nach h7 – oder der g-Bauer darf gar nicht erst vorrücken.', en: 'Your bishop needs a retreat square on the diagonal to h7 – or the g-pawn must not be allowed to advance at all.' },
    sign: { de: 'Dein Läufer f5 steht außerhalb deiner Bauernkette, und der weiße Bauer h4 will mit g4 nachrücken: Schließt e6 den Rückweg nach c8, wird der Läufer gejagt und gefangen.', en: "Your bishop on f5 stands outside your pawn chain, and White's pawn on h4 wants to follow up with g4: if e6 closes the way back to c8, the bishop is chased and trapped." },
    rule: { de: 'Steht dein Läufer vor der eigenen Bauernkette, halte ihm einen Rückweg offen, bevor gegnerische Bauern heranrücken.', en: 'When your bishop stands outside your own pawn chain, keep a retreat open for it before enemy pawns advance.' },
    explain: { de: 'Der natürliche Zug e6 sperrt dem Läufer den Rückweg: Nach g4 Le4, f3 Lg6 rückt der h-Bauer noch ein Feld vor, und der Läufer ist gefangen. Mit h5 hältst du den g-Bauern auf; auch h6 geht, weil der Läufer dann nach h7 ausweichen kann.', en: "The natural move e6 cuts off the bishop's retreat: after g4 Be4, f3 Bg6 the h-pawn advances one more square and the bishop is trapped. With h5 you stop the g-pawn; h6 also works, because the bishop can then drop back to h7." }
  });

  // 1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nd7 5. Qe2
  // Verlockend: 5... Ngf6 6. Nd6#   Richtig: Ndf6, Qc7
  T.push({
    id: 'caro-kann-matt-d6', openingId: 'caro-kann', side: 'b', type: 'avoid', level: 1,
    name: { de: 'Caro-Kann: ersticktes Matt auf d6', en: 'Caro-Kann: smothered mate on d6' },
    line: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'b1c3', 'd5e4', 'c3e4', 'b8d7', 'd1e2'],
    tempting: 'g8f6',
    refute: ['e4d6'],
    safe: ['d7f6', 'd8c7'],
    ask: { de: 'Weiß hat die Dame vor seinen eigenen Läufer nach e2 gestellt – ein seltsamer Zug. Du willst den Springer g8 entwickeln. Welchen Zug spielst du?', en: 'White has put the queen on e2 in front of his own bishop – a strange move. You want to develop the g8 knight. Which move do you play?' },
    hint: { de: 'Dein e-Bauer ist durch die Dame e2 gefesselt, sobald der Springer e4 wegzieht.', en: 'Your e-pawn is pinned by the queen on e2 as soon as the knight leaves e4.' },
    sign: { de: 'Weiße Dame auf e2 hinter dem Springer e4, gegenüber dein Bauer e7 und dein König e8 – zieht der Springer nach d6, ist der Bauer gefesselt, und dein König hat kein Feld.', en: 'White queen on e2 behind the knight on e4, facing your pawn on e7 and your king on e8 – if the knight jumps to d6, the pawn is pinned and your king has no square.' },
    rule: { de: 'Ist dein König von eigenen Figuren eingemauert, genügt ein Springerschach zum Matt – gib ihm rechtzeitig ein Fluchtfeld.', en: 'When your king is walled in by its own pieces, a single knight check can be mate – give it an escape square in time.' },
    explain: { de: 'Nach Sgf6 setzt Sd6# matt: Der Bauer e7 ist durch die Dame gefesselt und darf nicht schlagen, und dein König ist von eigenen Figuren eingemauert. Mit Sdf6 machst du deinem König Luft und forderst den Springer e4 heraus. Erst danach entwickelst du den Springer g8.', en: 'After Ngf6, Nd6# is mate: the e7 pawn is pinned by the queen and may not capture, and your king is walled in by its own pieces. With Ndf6 you give your king air and challenge the knight on e4. Only then do you develop the g8 knight.' }
  });

  // 1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Nf6 5. Qd3 e5 6. dxe5 Qa5+ 7. Bd2 Qxe5 8. O-O-O
  // Verlockend: 8... Nxe4 9. Qd8+ Kxd8 10. Bg5+ Kc7 11. Bd8#   Richtig: Be7
  T.push({
    id: 'caro-kann-reti-tartakower', openingId: 'caro-kann', side: 'b', type: 'avoid', level: 2,
    name: { de: 'Réti–Tartakower: Damenopfer auf d8', en: 'Réti–Tartakower: queen sacrifice on d8' },
    line: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'b1c3', 'd5e4', 'c3e4', 'g8f6', 'd1d3', 'e7e5', 'd4e5', 'd8a5', 'c1d2', 'a5e5', 'e1c1'],
    tempting: 'f6e4',
    refute: ['d3d8', 'e8d8', 'd2g5', 'd8c7', 'g5d8'],
    safe: ['f8e7'],
    ask: { de: 'Du hast mit der Dame einen Bauern zurückgeholt. Der Springer e4 ist zweimal angegriffen und nur von der Dame gedeckt. Schlägst du ihn?', en: 'You have won a pawn back with your queen. The knight on e4 is attacked twice and defended only by the queen. Do you take it?' },
    hint: { de: 'Weiß hat lang rochiert: Der Turm d1 steht auf der offenen d-Linie deinem König gegenüber.', en: 'White has castled long: the rook on d1 faces your king on the open d-file.' },
    sign: { de: 'Weißer Turm auf d1, davor Dame d3 und Läufer d2 auf der d-Linie – das Feld d8 neben deinem König e8 deckt nur der König selbst.', en: 'White rook on d1 with the queen on d3 and bishop on d2 in front of it on the d-file – the d8 square next to your king on e8 is guarded only by the king itself.' },
    rule: { de: 'Zielen Dame und Turm auf einer offenen Linie auf deinen unrochierten König, decke das Einbruchsfeld, bevor du etwas schlägst.', en: 'When queen and rook aim down an open file at your uncastled king, cover the entry square before you capture anything.' },
    explain: { de: 'Nach Sxe4 opfert Weiß mit Dd8+ die Dame: Kxd8, Lg5+ ist ein Doppelschach, und auf Kc7 setzt Ld8# matt (auf Ke8 der Turm auf d8). Mit Le7 deckst du das Feld d8 und bereitest die Rochade vor. Bequem stehst du trotzdem nicht: Der frühe Vorstoß e5 war zu riskant.', en: 'After Nxe4 White sacrifices the queen with Qd8+: Kxd8, Bg5+ is a double check, and on Kc7, Bd8# is mate (on Ke8 the rook mates on d8). With Be7 you cover the d8 square and prepare to castle. You are still not comfortable: the early advance e5 was too risky.' }
  });

  // 1. e4 c6 2. d4 d5 3. Nc3 dxe4 4. Nxe4 Bf5 5. Ng3 Bg6 6. Bc4 e6 7. N1e2 Nf6 8. Nf4 Bd6 9. c3 Qc7 10. O-O
  // Lösung: 10... Bxf4 11. Bxf4 Qxf4
  T.push({
    id: 'caro-kann-springer-f4', openingId: 'caro-kann', side: 'b', type: 'punish', level: 1,
    name: { de: 'Caro-Kann: Springer f4 zu wenig gedeckt', en: 'Caro-Kann: knight on f4 underdefended' },
    line: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'b1c3', 'd5e4', 'c3e4', 'c8f5', 'e4g3', 'f5g6', 'f1c4', 'e7e6', 'g1e2', 'g8f6', 'e2f4', 'f8d6', 'c2c3', 'd8c7', 'e1g1'],
    solution: ['d6f4', 'c1f4', 'c7f4'],
    ask: { de: 'Weiß hat rochiert, ohne noch einmal nachzuzählen. Welche weiße Figur ist öfter angegriffen als gedeckt?', en: 'White has castled without counting once more. Which white piece is attacked more often than it is defended?' },
    hint: { de: 'Dein Läufer d6 und deine Dame c7 schauen auf dasselbe Feld.', en: 'Your bishop on d6 and your queen on c7 are looking at the same square.' },
    sign: { de: 'Dein Läufer d6 und dahinter deine Dame c7 zielen auf derselben Diagonale auf den Springer f4 – und den deckt nur der Läufer c1.', en: 'Your bishop on d6 and, behind it, your queen on c7 aim along the same diagonal at the knight on f4 – and only the bishop on c1 defends it.' },
    rule: { de: 'Zähle Angreifer und Verteidiger – und zähle die Figur mit, die hinter deinem Angreifer auf derselben Diagonale steht.', en: 'Count attackers and defenders – and include the piece standing behind your attacker on the same diagonal.' },
    explain: { de: 'Lxf4 gewinnt eine Figur: Der Springer f4 ist von Läufer und Dame angegriffen, aber nur vom Läufer c1 gedeckt. Schlägt Weiß zurück, nimmt Dxf4, und du hast einen Springer mehr. Zähle vor jedem Schlagen Angreifer und Verteidiger.', en: 'Bxf4 wins a piece: the knight on f4 is attacked by bishop and queen but defended only by the bishop on c1. If White recaptures, Qxf4 takes, and you are a knight up. Before every capture, count attackers and defenders.' }
  });

  // 1. e4 c6 2. d4 d5 3. exd5 cxd5 4. c4 Nf6 5. Nc3 e6 6. Nf3 Be7 7. c5 O-O 8. Bd3 b6 9. b4 a5 10. a3
  // Lösung: 10... axb4 11. axb4 Rxa1
  // Natürliche Verteidigung: Das Zurückschlagen axb4 liegt nahe und verliert den Turm; am zähesten ist Sa4, wonach Weiß nur einen Bauern verliert.
  T.push({
    id: 'caro-kann-panow-a-bauer', openingId: 'caro-kann', side: 'b', type: 'punish', level: 2,
    name: { de: 'Panow-Angriff: gefesselter a-Bauer', en: 'Panov Attack: pinned a-pawn' },
    line: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4d5', 'c6d5', 'c2c4', 'g8f6', 'b1c3', 'e7e6', 'g1f3', 'f8e7', 'c4c5', 'e8g8', 'f1d3', 'b7b6', 'b2b4', 'a7a5', 'a2a3'],
    solution: ['a5b4', 'a3b4', 'a8a1'],
    ask: { de: 'Weiß stützt seinen Bauern b4 mit a3. Reicht diese Deckung wirklich?', en: 'White supports his b4 pawn with a3. Is this defense really enough?' },
    hint: { de: 'Auf der a-Linie stehen sich die Türme gegenüber. Der Turm a1 ist ungedeckt.', en: 'The rooks face each other on the a-file. The rook on a1 is undefended.' },
    sign: { de: 'Dein Turm a8 und der ungedeckte Turm a1 stehen sich auf der a-Linie gegenüber, dazwischen nur die Bauern a5 und a3 – schlägst du auf b4, ist der Bauer a3 gefesselt.', en: 'Your rook on a8 and the undefended rook on a1 face each other on the a-file with only the pawns on a5 and a3 in between – once you capture on b4, the a3 pawn is pinned.' },
    rule: { de: 'Stehen sich Türme auf einer Linie gegenüber, schau, ob der gegnerische gedeckt ist – wenn nicht, ist der Bauer vor ihm gefesselt.', en: 'When rooks face each other on a file, see whether the enemy one is defended – if not, the pawn in front of it is pinned.' },
    explain: { de: 'axb4 gewinnt einen Bauern, denn der Bauer a3 ist gefesselt: Schlägt er auf b4 zurück, nimmt Txa1 den ungedeckten Turm. Weiß muss b4 aufgeben, und danach fällt auch seine Bauernkette. Richtig war Sa4 mit Druck auf b6.', en: 'axb4 wins a pawn, because the a3 pawn is pinned: if it recaptures on b4, Rxa1 takes the undefended rook. White has to give up b4, and after that his pawn chain collapses too. The right move was Na4 with pressure on b6.' }
  });

  // 1. e4 c6 2. d4 d5 3. exd5 cxd5 4. Bd3 Nc6 5. c3 Nf6 6. Bf4 Bg4 7. Qb3
  // Verlockend: 7... e6 8. Qxb7   Richtig: Qd7, Na5, Qc8
  T.push({
    id: 'caro-kann-bauer-b7', openingId: 'caro-kann', side: 'b', type: 'avoid', level: 2,
    name: { de: 'Abtauschvariante: der Bauer b7', en: 'Exchange Variation: the b7 pawn' },
    line: ['e2e4', 'c7c6', 'd2d4', 'd7d5', 'e4d5', 'c6d5', 'f1d3', 'b8c6', 'c2c3', 'g8f6', 'c1f4', 'c8g4', 'd1b3'],
    tempting: 'e7e6',
    refute: ['b3b7'],
    safe: ['d8d7', 'c6a5', 'd8c8'],
    ask: { de: 'Die weiße Dame ist nach b3 gezogen. Welche zwei Bauern greift sie an, und was spielst du?', en: "White's queen has moved to b3. Which two pawns does it attack, and what do you play?" },
    hint: { de: 'Seit dein Läufer c8 nach g4 gezogen ist, deckt niemand mehr den Bauern b7.', en: 'Since your bishop left c8 for g4, nobody defends the b7 pawn any more.' },
    sign: { de: 'Die weiße Dame b3 greift die Bauern b7 und d5 an – und seit dein Läufer auf g4 steht, deckt niemand mehr b7.', en: "White's queen on b3 attacks the pawns on b7 and d5 – and with your bishop on g4, nobody defends b7 any more." },
    rule: { de: 'Hast du den Läufer von c8 entwickelt, behalte b7 im Auge: Eine Dame auf b3 greift den Bauern sofort an.', en: 'Once your bishop has left c8, keep an eye on b7: a queen on b3 attacks that pawn at once.' },
    explain: { de: 'Der natürliche Zug e6 deckt d5, aber Dxb7 schlägt den anderen Bauern und greift gleich den Springer c6 an. Mit Dd7 deckst du b7 und den Springer zugleich; auch Sa5 mit Angriff auf die Dame ist gut.', en: 'The natural move e6 defends d5, but Qxb7 takes the other pawn and immediately attacks the knight on c6. With Qd7 you defend b7 and the knight at once; Na5, attacking the queen, is good as well.' }
  });

  // ───── skandinavisch ─────

  // 1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5 7. Bd2 e6 8. Qe2
  // Verlockend: 8... Bxc2 9. d5 cxd5 10. Bb5+ Nc6 11. Nxd5   Richtig: Bb4, Qc7
  // Natürliche Verteidigung: Das Zurückschlagen cxd5 und das Dazwischenziehen Sc6 liegen nahe; etwas zäher sind b5 und Sbd7, Schwarz steht aber auch dann auf Verlust.
  T.push({
    id: 'skandinavisch-bauer-c2', openingId: 'skandinavisch', side: 'b', type: 'avoid', level: 3,
    name: { de: 'Skandinavisch: Bauernraub auf c2', en: 'Scandinavian Defense: pawn grab on c2' },
    line: ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5a5', 'd2d4', 'g8f6', 'g1f3', 'c7c6', 'f1c4', 'c8f5', 'c1d2', 'e7e6', 'd1e2'],
    tempting: 'f5c2',
    refute: ['d4d5', 'c6d5', 'c4b5', 'b8c6', 'c3d5'],
    safe: ['f8b4', 'a5c7'],
    ask: { de: 'Der Bauer c2 ist ungedeckt, und dein Läufer f5 schaut genau dorthin. Nimmst du ihn?', en: 'The c2 pawn is undefended, and your bishop on f5 is looking right at it. Do you take it?' },
    hint: { de: 'Dein König steht noch auf e8, und der Läufer d2 lauert hinter dem Springer c3 auf deine Dame. Entwickle dich erst zu Ende.', en: 'Your king is still on e8, and the bishop on d2 lurks behind the knight on c3, eyeing your queen. Finish your development first.' },
    sign: { de: 'Der Bauer c2 ist ungedeckt, aber dein König e8 hat noch nicht rochiert, und hinter dem Springer c3 lauert der Läufer d2 auf deine Dame a5.', en: 'The c2 pawn is undefended, but your king on e8 has not castled yet, and behind the knight on c3 the bishop on d2 lurks, eyeing your queen on a5.' },
    rule: { de: 'Erst entwickeln und rochieren, dann Bauern holen – ein Bauernraub am Rand kostet Zeit, die der Gegner in der Mitte nutzt.', en: 'Develop and castle first, grab pawns later – a pawn grab on the wing costs time your opponent uses in the center.' },
    explain: { de: 'Nach Lxc2 reißt d5 die Mitte auf: Auf cxd5 folgt Lb5+, und nach Sc6 schlägt Sxd5. Der Springer gibt dem Läufer d2 den Angriff auf deine Dame frei und droht selbst eine Gabel auf c7 – du verlierst entscheidend Material. Spiele Lb4 und rochiere, bevor du an Bauern denkst.', en: 'After Bxc2, d5 rips the center open: cxd5 is met by Bb5+, and after Nc6 comes Nxd5. The knight unleashes the bishop on d2 against your queen and itself threatens a fork on c7 – you lose decisive material. Play Bb4 and castle before you think about pawns.' }
  });

  // 1. e4 d5 2. exd5 Qxd5 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 c6 6. Bc4 Bf5 7. Bd2 e6 8. Qe2 Bb4 9. a3 Nbd7 10. axb4
  // Lösung: 10... Qxa1+ 11. Nd1 Bxc2
  T.push({
    id: 'skandinavisch-a-bauer', openingId: 'skandinavisch', side: 'b', type: 'punish', level: 1,
    name: { de: 'Skandinavisch: gefesselter a-Bauer', en: 'Scandinavian Defense: pinned a-pawn' },
    line: ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5a5', 'd2d4', 'g8f6', 'g1f3', 'c7c6', 'f1c4', 'c8f5', 'c1d2', 'e7e6', 'd1e2', 'f8b4', 'a2a3', 'b8d7', 'a3b4'],
    solution: ['a5a1', 'c3d1', 'f5c2'],
    ask: { de: 'Weiß hat deinen Läufer b4 mit dem a-Bauern geschlagen. War der Läufer wirklich zu haben?', en: 'White has captured your bishop on b4 with the a-pawn. Was the bishop really there for the taking?' },
    hint: { de: 'Der a-Bauer hat die a-Linie verlassen. Was stand hinter ihm?', en: 'The a-pawn has left the a-file. What was standing behind it?' },
    sign: { de: 'Der weiße a-Bauer hat auf b4 geschlagen und die a-Linie verlassen: Zwischen deiner Dame a5 und dem ungedeckten Turm a1 steht nichts mehr.', en: "White's a-pawn has captured on b4 and left the a-file: nothing stands between your queen on a5 and the undefended rook on a1 any more." },
    rule: { de: 'Schlägt ein Bauer von seiner Linie weg, schau, was er dort freigibt – vielleicht hängt die Figur dahinter.', en: 'When a pawn captures away from its file, look at what it uncovers – the piece behind it may be hanging.' },
    explain: { de: 'Dxa1+ schlägt den Turm mit Schach: Der a-Bauer war an den Turm a1 gefesselt und hätte nicht schlagen dürfen. Nach Sd1 holst du dir mit Lxc2 noch einen Bauern und greifst den gefesselten Springer an. Du hast Turm und Bauern für den Läufer gewonnen.', en: 'Qxa1+ takes the rook with check: the a-pawn was pinned to the rook on a1 and should not have captured. After Nd1 you pick up another pawn with Bxc2 and attack the pinned knight. You have won a rook and a pawn for the bishop.' }
  });

  // ───── damengambit-abgelehnt ─────

  // 1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Nbd7 5. cxd5 exd5 6. Nxd5
  // Lösung: 6... Nxd5 7. Bxd8 Bb4+ 8. Qd2 Kxd8
  T.push({
    id: 'damengambit-abgelehnt-elefantenfalle', openingId: 'damengambit-abgelehnt', side: 'b', type: 'punish', level: 1,
    name: { de: 'Elefantenfalle', en: 'Elephant trap' },
    line: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'c1g5', 'b8d7', 'c4d5', 'e6d5', 'c3d5'],
    solution: ['f6d5', 'g5d8', 'f8b4', 'd1d2', 'e8d8'],
    ask: { de: 'Weiß hat auf d5 einen Bauern geschlagen, weil dein Springer f6 gefesselt ist. Wie zeigst du, dass die Fesselung nicht hält?', en: 'White has captured a pawn on d5 because your knight on f6 is pinned. How do you show that the pin does not hold?' },
    hint: { de: 'Du darfst die Dame hergeben, wenn du sie mit einem Läuferschach sofort zurückbekommst.', en: 'You may give up the queen if a bishop check wins it back at once.' },
    sign: { de: 'Der Läufer g5 fesselt deinen Springer f6 nur an die Dame, und der weiße Springer hat c3 verlassen: Die Diagonale b4–e1 zum weißen König ist offen für deinen Läufer f8.', en: "The bishop on g5 pins your knight on f6 only to the queen, and White's knight has left c3: the b4–e1 diagonal to White's king is open for your bishop on f8." },
    rule: { de: 'Bist du nur an die Dame gefesselt, rechne nach, ob du sie hergeben und mit einem Schach mehr zurückholen kannst.', en: 'If you are pinned only to your queen, work out whether you can give it up and win back more with a check.' },
    explain: { de: 'Sxd5 lässt die Dame stehen: Nach Lxd8 gibt Lb4+ Schach, und Weiß kann nur mit Dd2 die eigene Dame dazwischenstellen. Diese Dame ist gefesselt und läuft nicht weg: Nimm erst mit Kxd8 den Läufer und danach die Dame – du hast eine Figur mehr. Weil diese Falle so bekannt ist, kannst du Sbd7 ruhig spielen.', en: 'Nxd5 leaves the queen hanging: after Bxd8, Bb4+ gives check, and White can only block with his own queen on Qd2. That queen is pinned and will not run away: first take the bishop with Kxd8 and then the queen – you are a piece up. Because this trap is so well known, you can play Nbd7 without worry.' }
  });

  // 1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Nf3 Be7 5. Bf4 O-O 6. e3 c5 7. dxc5 Bxc5 8. Qc2 Nc6 9. a3 Qa5 10. b4
  // Lösung: 10... Bxb4 11. axb4 Qxa1+
  // Natürliche Verteidigung: Das Zurückschlagen axb4 liegt nahe und verliert den Turm; am zähesten ist Tc1, aber auch dann behält Schwarz klaren Materialvorteil.
  T.push({
    id: 'damengambit-abgelehnt-lxb4', openingId: 'damengambit-abgelehnt', side: 'b', type: 'punish', level: 2,
    name: { de: 'Damengambit mit Lf4: gefesselter a-Bauer', en: "Queen's Gambit with Bf4: pinned a-pawn" },
    line: ['d2d4', 'd7d5', 'c2c4', 'e7e6', 'b1c3', 'g8f6', 'g1f3', 'f8e7', 'c1f4', 'e8g8', 'e2e3', 'c7c5', 'd4c5', 'e7c5', 'd1c2', 'b8c6', 'a2a3', 'd8a5', 'b2b4'],
    solution: ['c5b4', 'a3b4', 'a5a1'],
    ask: { de: 'Weiß greift mit b4 deine Dame und deinen Läufer c5 an. Musst du wirklich zurückweichen?', en: 'With b4 White attacks your queen and your bishop on c5. Do you really have to retreat?' },
    hint: { de: 'Der Bauer a3 soll b4 decken – aber hinter ihm steht der ungedeckte Turm a1.', en: 'The a3 pawn is supposed to defend b4 – but behind it stands the undefended rook on a1.' },
    sign: { de: 'Der Bauer b4 wird nur vom Bauern a3 gedeckt – und der steht auf der a-Linie zwischen deiner Dame a5 und dem ungedeckten Turm a1.', en: 'The b4 pawn is defended only by the a3 pawn – which stands on the a-file between your queen on a5 and the undefended rook on a1.' },
    rule: { de: 'Ein Bauer, der vor einer ungedeckten Figur steht, ist ein schlechter Verteidiger: Schlägt er, fällt die Figur hinter ihm.', en: 'A pawn standing in front of an undefended piece is a poor defender: if it captures, the piece behind it falls.' },
    explain: { de: 'Lxb4 schlägt den Bauern einfach: Nimmt der a-Bauer zurück, fällt mit Dxa1+ der Turm. Der Bauer a3 ist an den Turm a1 gefesselt und der Springer c3 an den König, sobald dein Läufer auf b4 steht. Du gewinnst mindestens einen Bauern und behältst die Fesselung. Auch Sxb4 gewinnt.', en: 'Bxb4 simply takes the pawn: if the a-pawn recaptures, the rook falls to Qxa1+. The a3 pawn is pinned to the rook on a1, and the knight on c3 to the king once your bishop stands on b4. You win at least a pawn and keep the pin. Nxb4 wins as well.' }
  });

  // 1. d4 d5 2. Bf4 Nf6 3. e3 c5 4. c3 Nc6 5. Nd2 e6 6. Ngf3 Bd6 7. Bg3 O-O 8. Bd3 b6 9. Ne5
  // Verlockend: 9... Nxe5 10. dxe5 Be7 11. exf6   Richtig: Bb7, Qc7
  T.push({
    id: 'damengambit-abgelehnt-london-gabel', openingId: 'damengambit-abgelehnt', side: 'b', type: 'avoid', level: 1,
    name: { de: 'Gegen das Londoner System: Bauerngabel auf e5', en: 'Against the London System: pawn fork on e5' },
    line: ['d2d4', 'd7d5', 'c1f4', 'g8f6', 'e2e3', 'c7c5', 'c2c3', 'b8c6', 'b1d2', 'e7e6', 'g1f3', 'f8d6', 'f4g3', 'e8g8', 'f1d3', 'b7b6', 'f3e5'],
    tempting: 'c6e5',
    refute: ['d4e5', 'd6e7', 'e5f6'],
    safe: ['c8b7', 'd8c7'],
    ask: { de: 'Der weiße Springer hat sich auf e5 festgesetzt und greift deinen ungedeckten Springer c6 an. Wie reagierst du?', en: "White's knight has settled on e5 and attacks your undefended knight on c6. How do you react?" },
    hint: { de: 'Überlege, womit Weiß auf e5 zurückschlagen würde: Ein Bauer auf e5 greift d6 und f6 zugleich an.', en: 'Think about how White would recapture on e5: a pawn on e5 attacks d6 and f6 at once.' },
    sign: { de: 'Dein Läufer d6 und dein Springer f6 stehen mit einem Feld Abstand nebeneinander – schlägst du auf e5, schlägt der Bauer d4 zurück und greift beide an.', en: 'Your bishop on d6 and your knight on f6 stand one square apart on the same rank – if you capture on e5, the d4 pawn recaptures and attacks both.' },
    rule: { de: 'Überlege vor jedem Tausch, womit der Gegner zurückschlägt: Ein zurückschlagender Bauer kann zwei deiner Figuren gabeln.', en: 'Before every trade, think about how your opponent recaptures: a recapturing pawn may fork two of your pieces.' },
    explain: { de: 'Nach Sxe5 schlägt Weiß mit dxe5 zurück, und der Bauer gabelt Läufer d6 und Springer f6 – eine Figur geht verloren. Decke stattdessen den Springer c6 mit Lb7 oder Dc7 und lass den Springer e5 vorerst stehen.', en: 'After Nxe5 White recaptures with dxe5, and the pawn forks the bishop on d6 and the knight on f6 – a piece is lost. Instead, defend the knight on c6 with Bb7 or Qc7 and leave the knight on e5 alone for now.' }
  });

  // ───── slawisch ─────

  // 1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. e3 Bf5 5. Nc3 e6 6. Nh4 Bg6 7. Nxg6 hxg6 8. Bd3 Nbd7 9. O-O Bd6 10. e4 dxe4 11. Nxe4 Nxe4 12. Bxe4
  // Lösung: 12... Bxh2+ 13. Kh1 Bg3+ 14. Kg1 Rh1+ 15. Kxh1 Qh4+
  // Natürliche Verteidigung: Nach dem Abzugsschach kann Weiß noch die Dame auf h5 dazwischenstellen; das verzögert das Matt nur. Gezeigt wird Kg1.
  T.push({
    id: 'slawisch-matt-h-linie', openingId: 'slawisch', side: 'b', type: 'punish', level: 2,
    name: { de: 'Slawisch: Matt auf der h-Linie', en: 'Slav Defense: mate on the h-file' },
    line: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'e2e3', 'c8f5', 'b1c3', 'e7e6', 'f3h4', 'f5g6', 'h4g6', 'h7g6', 'f1d3', 'b8d7', 'e1g1', 'f8d6', 'e3e4', 'd5e4', 'c3e4', 'f6e4', 'd3e4'],
    solution: ['d6h2', 'g1h1', 'h2g3', 'h1g1', 'h8h1', 'g1h1', 'd8h4'],
    ask: { de: 'Weiß hat auf g6 getauscht, dir damit die h-Linie geöffnet und trotzdem kurz rochiert. Wie greifst du den König an?', en: 'White exchanged on g6, opening the h-file for you, and castled short anyway. How do you attack the king?' },
    hint: { de: 'Dein Turm h8 steht schon bereit. Der Bauer h2 wird nur vom König gedeckt.', en: 'Your rook on h8 is already in place. The h2 pawn is defended only by the king.' },
    sign: { de: 'Dein h-Bauer ist weg: Dein Turm h8 und dein Läufer d6 zielen beide auf h2, das nur der König deckt – und deine Dame kommt von d8 nach h4.', en: 'Your h-pawn is gone: your rook on h8 and your bishop on d6 both aim at h2, which only the king defends – and your queen can get from d8 to h4.' },
    rule: { de: 'Hat dir ein Tausch die h-Linie geöffnet und dein Turm steht noch auf h8, greif den kurz rochierten König dort an.', en: 'If an exchange has opened the h-file for you and your rook is still on h8, attack the short-castled king there.' },
    explain: { de: 'Lxh2+ Kh1, dann zieht der Läufer mit Abzugsschach nach g3. Nach Kg1 opferst du mit Th1+ den Turm: Kxh1 Dh4+, und im nächsten Zug setzt die Dame auf h2 matt. Nach dem Tausch auf g6 ist die kurze Rochade für Weiß gefährlich, solange dein Turm auf h8 steht.', en: 'Bxh2+ Kh1, then the bishop moves to g3 with a discovered check. After Kg1 you sacrifice the rook with Rh1+: Kxh1 Qh4+, and on the next move the queen gives mate on h2. After the exchange on g6, castling short is dangerous for White as long as your rook stands on h8.' }
  });

  // 1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. e3 b5 6. a4
  // Verlockend: 6... a6 7. axb5 cxb5 8. Nxb5   Richtig: b4
  T.push({
    id: 'slawisch-a-bauer', openingId: 'slawisch', side: 'b', type: 'avoid', level: 2,
    name: { de: 'Slawisch: gefesselter a-Bauer', en: 'Slav Defense: pinned a-pawn' },
    line: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'd5c4', 'e2e3', 'b7b5', 'a2a4'],
    tempting: 'a7a6',
    refute: ['a4b5', 'c6b5', 'c3b5'],
    safe: ['b5b4'],
    ask: { de: 'Du hältst den Bauern c4 mit b5 fest, und Weiß greift die Kette mit a4 an. Wie reagierst du?', en: 'You are holding the c4 pawn with b5, and White attacks the chain with a4. How do you react?' },
    hint: { de: 'Ein Bauer auf a6 könnte auf b5 nicht zurückschlagen: Hinter ihm stünde dein Turm a8 ungedeckt.', en: 'A pawn on a6 could not recapture on b5: behind it your rook on a8 would be undefended.' },
    sign: { de: 'Der weiße Turm a1 steht hinter dem Bauern a4, und dein Turm a8 ist ungedeckt: Ziehst du a6, ist dieser Bauer nach dem Tausch auf b5 an den Turm gefesselt.', en: "White's rook on a1 stands behind the a4 pawn, and your rook on a8 is undefended: if you play a6, that pawn is pinned to the rook after the exchange on b5." },
    rule: { de: 'Stütze eine Bauernkette nicht mit einem Bauern, der nach dem Tausch an deinen ungedeckten Turm gefesselt ist.', en: 'Do not prop up a pawn chain with a pawn that ends up pinned to your undefended rook after the exchange.' },
    explain: { de: 'a6 sieht nach der natürlichen Stütze aus, aber nach axb5 cxb5 schlägt Sxb5 trotzdem: Der Bauer a6 ist an den Turm a8 gefesselt. Du verlierst einen Bauern und die ganze Kette. Mit b4 vertreibst du stattdessen den Springer c3 und gibst c4 später zurück.', en: 'a6 looks like the natural support, but after axb5 cxb5, Nxb5 captures anyway: the a6 pawn is pinned to the rook on a8. You lose a pawn and the whole chain. With b4 you chase the knight from c3 instead and give c4 back later.' }
  });

  // 1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. e4 b5 6. e5 Nd5 7. a4 e6 8. axb5 Nxc3 9. bxc3 cxb5 10. Ng5
  // Verlockend: 10... h6 11. Nxf7 Kxf7 12. Qf3+ Kg8 13. Qxa8   Richtig: Bb7
  T.push({
    id: 'slawisch-opfer-f7', openingId: 'slawisch', side: 'b', type: 'avoid', level: 3,
    name: { de: 'Slawisch mit 5.e4: Opfer auf f7', en: 'Slav Defense with 5.e4: sacrifice on f7' },
    line: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'd5c4', 'e2e4', 'b7b5', 'e4e5', 'f6d5', 'a2a4', 'e7e6', 'a4b5', 'd5c3', 'b2c3', 'c6b5', 'f3g5'],
    tempting: 'h7h6',
    refute: ['g5f7', 'e8f7', 'd1f3', 'f7g8', 'f3a8'],
    safe: ['c8b7'],
    ask: { de: 'Der Springer g5 schielt auf f7 und h7, und die weiße Dame kann nach f3 oder h5. Wie verteidigst du dich?', en: "The knight on g5 is eyeing f7 and h7, and White's queen can go to f3 or h5. How do you defend?" },
    hint: { de: 'Die lange Diagonale von f3 nach a8 ist offen, und dein Turm a8 ist ungedeckt. Schließe sie zuerst.', en: 'The long diagonal from f3 to a8 is open, and your rook on a8 is undefended. Close it first.' },
    sign: { de: 'Weißer Springer auf g5 zielt auf f7, und die Diagonale von f3 bis a8 ist leer: An ihrem Ende steht dein ungedeckter Turm a8, und die weiße Dame kommt nach f3.', en: "White knight on g5 aims at f7, and the diagonal from f3 to a8 is empty: at its far end stands your undefended rook on a8, and White's queen can reach f3." },
    rule: { de: 'Sind deine b- und c-Bauern vorgerückt, schließe die lange Diagonale mit dem Läufer, bevor du dich um anderes kümmerst.', en: 'Once your b- and c-pawns have advanced, close the long diagonal with your bishop before you deal with anything else.' },
    explain: { de: 'Auf h6 opfert Weiß mit Sxf7: Nach Kxf7 gibt Df3+ Schach und greift zugleich den Turm a8 an – Dxa8 gewinnt ihn. Mit Lb7 besetzt du die lange Diagonale, deckst den Turm und kannst danach den Springer g5 in Ruhe vertreiben.', en: 'On h6 White sacrifices with Nxf7: after Kxf7, Qf3+ gives check and attacks the rook on a8 at the same time – Qxa8 wins it. With Bb7 you occupy the long diagonal, defend the rook and can then chase the knight from g5 in peace.' }
  });

  // 1. d4 d5 2. c4 c6 3. Nf3 Nf6 4. Nc3 dxc4 5. a4 Bf5 6. Ne5 Nbd7 7. Nxc4 Qc7 8. g3 e5 9. dxe5 Nxe5 10. Bf4
  // Verlockend: 10... Bd6 11. Qxd6 Qxd6 12. Nxd6+   Richtig: Nfd7, Rd8
  // Natürliche Verteidigung: Das Zurückschlagen Dxd6 liegt nahe; ohne den Damentausch (De7) bleibt die Figur genauso verloren.
  T.push({
    id: 'slawisch-fesselung-e5', openingId: 'slawisch', side: 'b', type: 'avoid', level: 2,
    name: { de: 'Slawisch: gefesselter Springer e5', en: 'Slav Defense: pinned knight on e5' },
    line: ['d2d4', 'd7d5', 'c2c4', 'c7c6', 'g1f3', 'g8f6', 'b1c3', 'd5c4', 'a2a4', 'c8f5', 'f3e5', 'b8d7', 'e5c4', 'd8c7', 'g2g3', 'e7e5', 'd4e5', 'd7e5', 'c1f4'],
    tempting: 'f8d6',
    refute: ['d1d6', 'c7d6', 'c4d6'],
    safe: ['f6d7', 'a8d8'],
    ask: { de: 'Der Läufer f4 fesselt deinen Springer e5 an die Dame c7. Wie stützt du den Springer?', en: 'The bishop on f4 pins your knight on e5 to the queen on c7. How do you support the knight?' },
    hint: { de: 'Das Feld d6 wird von Springer c4 und Dame d1 angegriffen, aber nur von deiner Dame gedeckt.', en: 'The d6 square is attacked by the knight on c4 and the queen on d1 but defended only by your queen.' },
    sign: { de: 'Der Läufer f4 fesselt deinen Springer e5 an die Dame c7, und das Feld d6 greifen Springer c4 und Dame d1 an – ein Läufer dort hätte nur die Dame als Schutz.', en: 'The bishop on f4 pins your knight on e5 to the queen on c7, and the knight on c4 and queen on d1 both attack d6 – a bishop there would have only your queen as cover.' },
    rule: { de: 'Stelle keine Figur auf ein Feld, das öfter angegriffen als gedeckt ist – auch wenn der Zug ganz natürlich aussieht.', en: 'Do not put a piece on a square that is attacked more often than it is defended – however natural the move looks.' },
    explain: { de: 'Ld6 wirkt natürlich, stellt aber eine Figur ein: Das Feld d6 ist zweimal angegriffen und nur einmal gedeckt. Nach Dxd6 Dxd6, Sxd6+ hat Weiß den Läufer gewonnen, und dein Springer e5 und dein Läufer f5 hängen auch noch. Stütze den Springer mit Sfd7, oder nimm mit Td8 der weißen Dame die d-Linie.', en: "Bd6 looks natural but loses a piece: the d6 square is attacked twice and defended only once. After Qxd6 Qxd6, Nxd6+ White has won the bishop, and your knight on e5 and your bishop on f5 are hanging as well. Support the knight with Nfd7, or take the d-file from White's queen with Rd8." }
  });

  // ───── koenigsindisch ─────

  // 1. d4 Nf6 2. c4 g6 3. Nf3 Bg7 4. g3 O-O 5. Bg2 d6 6. O-O Nbd7 7. Nc3 e5 8. e4 exd4 9. Nxd4 Re8 10. h3 Nc5 11. Re1
  // Verlockend: 11... Nfxe4 12. Nxe4 Nxe4 13. Rxe4   Richtig: a5, Bd7
  // Natürliche Verteidigung: Nach Sxe4 ist das Zurückschlagen Sxe4 naheliegend; zäher ist der Zwischenzug Lxh3, der aber auch eine Figur kostet.
  T.push({
    id: 'koenigsindisch-bauer-e4', openingId: 'koenigsindisch', side: 'b', type: 'avoid', level: 3,
    name: { de: 'Fianchetto-System: der Bauer e4', en: 'Fianchetto System: the e4 pawn' },
    line: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'g1f3', 'f8g7', 'g2g3', 'e8g8', 'f1g2', 'd7d6', 'e1g1', 'b8d7', 'b1c3', 'e7e5', 'e2e4', 'e5d4', 'f3d4', 'f8e8', 'h2h3', 'd7c5', 'f1e1'],
    tempting: 'f6e4',
    refute: ['c3e4', 'c5e4', 'e1e4'],
    safe: ['a7a5', 'c8d7'],
    ask: { de: 'Dein Springer c5 und dein Turm e8 drücken auf e4, und Weiß hat gerade den Turm nach e1 gestellt. Kannst du auf e4 schlagen?', en: 'Your knight on c5 and your rook on e8 press on e4, and White has just put the rook on e1. Can you capture on e4?' },
    hint: { de: 'Zähle Angreifer und Verteidiger von e4 – und vergiss den Läufer g2 nicht.', en: 'Count the attackers and defenders of e4 – and do not forget the bishop on g2.' },
    sign: { de: 'Der Bauer e4 ist dreimal angegriffen (Springer f6, Springer c5, Turm e8), aber auch dreimal gedeckt: vom Springer c3, vom Turm e1 und vom Läufer g2.', en: 'The e4 pawn is attacked three times (knight on f6, knight on c5, rook on e8) but also defended three times: by the knight on c3, the rook on e1 and the bishop on g2.' },
    rule: { de: 'Zähle vor dem Schlagen Angreifer und Verteidiger: Bei gleicher Zahl verliert meist, wer zuerst schlägt.', en: 'Count attackers and defenders before you capture: with equal numbers, whoever captures first usually loses out.' },
    explain: { de: 'Nach Sfxe4 Sxe4, Sxe4 schlägt Txe4, und der Läufer g2 deckt den Turm: e4 war dreimal angegriffen, aber auch dreimal gedeckt. Du hast eine Figur für einen Bauern gegeben. Spiele a5 und sichere erst den Springer c5 gegen b4; auf e4 schlägst du nur, wenn ein Verteidiger fehlt.', en: 'After Nfxe4 Nxe4, Nxe4 comes Rxe4, and the bishop on g2 defends the rook: e4 was attacked three times but also defended three times. You have given a piece for a pawn. Play a5 and first secure the knight on c5 against b4; capture on e4 only when a defender is missing.' }
  });

  // 1. d4 Nf6 2. Nf3 g6 3. Bf4 Bg7 4. e3 O-O 5. Be2 d6 6. O-O Nbd7 7. h3 Qe8 8. c4 e5 9. dxe5 dxe5 10. Nxe5
  // Lösung: 10... Nxe5 11. Bxe5 Qxe5
  // Natürliche Verteidigung: Lxe5 ist das naheliegende Zurückschlagen; ohne es bleibt Weiß ebenfalls eine Figur im Rückstand.
  T.push({
    id: 'koenigsindisch-london-e5', openingId: 'koenigsindisch', side: 'b', type: 'punish', level: 1,
    name: { de: 'Gegen das Londoner System: Dame e8 deckt e5', en: 'Against the London System: queen on e8 defends e5' },
    line: ['d2d4', 'g8f6', 'g1f3', 'g7g6', 'c1f4', 'f8g7', 'e2e3', 'e8g8', 'f1e2', 'd7d6', 'e1g1', 'b8d7', 'h2h3', 'd8e8', 'c2c4', 'e7e5', 'd4e5', 'd6e5', 'f3e5'],
    solution: ['d7e5', 'f4e5', 'e8e5'],
    ask: { de: 'Weiß hat mit dem Springer auf e5 geschlagen – er glaubt, der Bauer sei nur einmal gedeckt gewesen. Wie widerlegst du das?', en: 'White has captured on e5 with the knight – he thinks the pawn was defended only once. How do you refute that?' },
    hint: { de: 'Deine Dame e8 schaut die e-Linie entlang bis nach e5.', en: 'Your queen on e8 looks down the e-file all the way to e5.' },
    sign: { de: 'Der weiße Springer e5 ist nur vom Läufer f4 gedeckt, aber zweimal angegriffen: von deinem Springer d7 und von deiner Dame e8 auf der e-Linie.', en: "White's knight on e5 is defended only by the bishop on f4 but attacked twice: by your knight on d7 and by your queen on e8 along the e-file." },
    rule: { de: 'Hat der Gegner sich verzählt, schlage mit der wertloseren Figur zuerst und mit der Dame zuletzt.', en: 'When your opponent has miscounted, capture with the less valuable piece first and with the queen last.' },
    explain: { de: 'Sxe5 schlägt den Springer, und nach Lxe5 nimmt Dxe5 auch den Läufer: Deine Dame hat e5 von e8 aus mitgedeckt. Du hast eine Figur für einen Bauern gewonnen. Genau dafür steht die Dame in diesem Aufbau auf e8 – sie stützt den Vorstoß e5.', en: 'Nxe5 takes the knight, and after Bxe5, Qxe5 takes the bishop too: your queen was also defending e5 from e8. You have won a piece for a pawn. That is exactly why the queen stands on e8 in this setup – it supports the advance e5.' }
  });

  // 1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. Be3 Ng4 8. Bd2
  // Lösung: 8... exd4 9. Nxd4 Bxd4 10. Bxg4 Qh4
  // Natürliche Verteidigung: Sxd4 ist das naheliegende Zurückschlagen; am zähesten gibt Weiß den Bauern mit Sd5 verloren.
  T.push({
    id: 'koenigsindisch-ld2', openingId: 'koenigsindisch', side: 'b', type: 'punish', level: 2,
    name: { de: 'Klassisches System: Läuferrückzug nach d2', en: 'Classical System: bishop retreat to d2' },
    line: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'g1f3', 'e8g8', 'f1e2', 'e7e5', 'c1e3', 'f6g4', 'e3d2'],
    solution: ['e5d4', 'f3d4', 'g7d4', 'e2g4', 'd8h4'],
    ask: { de: 'Dein Springer hat den Läufer e3 angegriffen, und Weiß hat ihn nach d2 zurückgezogen. Warum war das ein Fehler?', en: 'Your knight attacked the bishop on e3, and White retreated it to d2. Why was that a mistake?' },
    hint: { de: 'Auf d2 verstellt der Läufer seiner Dame den Blick auf d4.', en: "On d2 the bishop blocks its queen's view of d4." },
    sign: { de: 'Der Läufer d2 steht zwischen der Dame d1 und dem Bauern d4: Den Bauern deckt nur noch der Springer f3, und hinter deinem Bauern e5 zielt dein Läufer g7 mit auf d4.', en: 'The bishop on d2 stands between the queen on d1 and the d4 pawn: only the knight on f3 still defends it, and behind your pawn on e5 your bishop on g7 also aims at d4.' },
    rule: { de: 'Sieh nach jedem gegnerischen Rückzug nach, welche Linie er sich selbst verstellt hat und was dadurch schwächer gedeckt ist.', en: 'After every enemy retreat, see which line he has blocked for himself and what is less well defended as a result.' },
    explain: { de: 'exd4 gewinnt einen Bauern: Die Dame d1 deckt d4 nicht mehr. Schlägt Weiß mit Sxd4 zurück, folgt Lxd4, und nach Lxg4 greift Dh4 den Läufer g4 an und droht Matt auf f2 – eine Figur geht verloren. Richtig war Lg5 mit Angriff auf deine Dame.', en: 'exd4 wins a pawn: the queen on d1 no longer defends d4. If White recaptures with Nxd4, Bxd4 follows, and after Bxg4, Qh4 attacks the bishop on g4 and threatens mate on f2 – a piece is lost. The right move was Bg5, attacking your queen.' }
  });

  // 1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. dxe5 dxe5 8. Qxd8 Rxd8 9. Bg5 Re8 10. Nd5
  // Verlockend: 10... Nbd7 11. Nxc7 Rb8 12. Nxe8   Richtig: Nxd5
  T.push({
    id: 'koenigsindisch-springer-d5', openingId: 'koenigsindisch', side: 'b', type: 'avoid', level: 2,
    name: { de: 'Abtauschvariante: Springer auf d5', en: 'Exchange Variation: knight on d5' },
    line: ['d2d4', 'g8f6', 'c2c4', 'g7g6', 'b1c3', 'f8g7', 'e2e4', 'd7d6', 'g1f3', 'e8g8', 'f1e2', 'e7e5', 'd4e5', 'd6e5', 'd1d8', 'f8d8', 'c1g5', 'd8e8', 'c3d5'],
    tempting: 'b8d7',
    refute: ['d5c7', 'a8b8', 'c7e8'],
    safe: ['f6d5'],
    ask: { de: 'Der Springer d5 greift deinen Springer f6 ein zweites Mal an und schielt auf c7. Wie löst du beide Probleme?', en: 'The knight on d5 attacks your knight on f6 a second time and is eyeing c7. How do you solve both problems?' },
    hint: { de: 'Ein Zug, der f6 deckt, lässt c7 im Stich – und umgekehrt. Beseitige den Angreifer.', en: 'A move that defends f6 abandons c7 – and vice versa. Get rid of the attacker.' },
    sign: { de: 'Der weiße Springer d5 greift mit dem Läufer g5 deinen Springer f6 an und zugleich den ungedeckten Bauern c7 – von c7 aus würde er deine Türme a8 und e8 gabeln.', en: "White's knight on d5 attacks your knight on f6 together with the bishop on g5 and also the undefended c7 pawn – from c7 it would fork your rooks on a8 and e8." },
    rule: { de: 'Greift eine Figur zwei Punkte an, die du nicht beide decken kannst, tausche sie ab oder vertreibe sie.', en: 'When one piece attacks two points you cannot both defend, trade it off or drive it away.' },
    explain: { de: 'Sbd7 deckt den Springer f6, aber Sxc7 gabelt beide Türme und gewinnt die Qualität. Richtig ist Sxd5: Nach cxd5 greifst du mit c6 das Zentrum an und stehst gut. Merke dir für diese Variante: Auf Sd5 wird der Springer sofort abgetauscht.', en: 'Nbd7 defends the knight on f6, but Nxc7 forks both rooks and wins the exchange. The right move is Nxd5: after cxd5 you attack the center with c6 and stand well. Remember for this variation: on Nd5 the knight is traded off at once.' }
  });

  // ───── nimzoindisch ─────

  // 1. d4 Nf6 2. c4 e6 3. Nf3 b6 4. g3 Bb7 5. Bg2 Be7 6. O-O O-O 7. Nc3 Ne4 8. Qc2 Nxc3 9. Ng5
  // Lösung: 9... Nxe2+ 10. Qxe2 Bxg2 11. Qh5 h6
  T.push({
    id: 'nimzoindisch-sxe2', openingId: 'nimzoindisch', side: 'b', type: 'punish', level: 3,
    name: { de: 'Damenindisch: Der Trick mit Sg5 scheitert', en: "Queen's Indian Defense: the Ng5 trick fails" },
    line: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g1f3', 'b7b6', 'g2g3', 'c8b7', 'f1g2', 'f8e7', 'e1g1', 'e8g8', 'b1c3', 'f6e4', 'd1c2', 'e4c3', 'f3g5'],
    solution: ['c3e2', 'c2e2', 'b7g2', 'e2h5', 'h7h6'],
    ask: { de: 'Weiß droht Matt auf h7 und greift zugleich deinen Läufer b7 an. Dein Springer c3 hängt auch. Wie kommst du mit Vorteil heraus?', en: 'White threatens mate on h7 and attacks your bishop on b7 at the same time. Your knight on c3 is hanging too. How do you come out ahead?' },
    hint: { de: 'Dein Springer kann sich mit Schach verabschieden. Danach schlägt dein Läufer zuerst.', en: 'Your knight can leave with a check. After that your bishop captures first.' },
    sign: { de: 'Die weiße Dame c2 und der Springer g5 drohen Matt auf h7 – aber dein Springer c3 kann auf e2 mit Schach schlagen, und zurückschlagen kann dort nur die Dame.', en: "White's queen on c2 and the knight on g5 threaten mate on h7 – but your knight on c3 can capture on e2 with check, and only the queen can recapture there." },
    rule: { de: 'Drohen dir mehrere Dinge zugleich, such zuerst ein eigenes Schach: Es kann einen Angreifer von seiner Linie weglocken.', en: 'When several things are threatened at once, look for a check of your own first: it can lure an attacker off its line.' },
    explain: { de: 'Sxe2+ schlägt mit Schach, und die Dame muss von der Diagonale nach h7 weg, um zurückzuschlagen. Dann nimmt Lxg2 den Läufer; auf Dh5 deckt h6 das Matt, und du behältst eine Figur mehr. In dieser Stellung ist der bekannte Trick mit Sg5 deshalb ein Fehler.', en: 'Nxe2+ captures with check, and the queen has to leave the diagonal to h7 in order to recapture. Then Bxg2 takes the bishop; on Qh5, h6 covers the mate, and you stay a piece up. That is why the well-known trick with Ng5 is a mistake in this position.' }
  });

  // 1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. Qc2 O-O 5. a3 Bxc3+ 6. Qxc3 b6 7. Bg5
  // Verlockend: 7... Ne4 8. Bxd8 Nxc3 9. Bxc7   Richtig: Bb7, h6, c5
  T.push({
    id: 'nimzoindisch-fesselung-g5', openingId: 'nimzoindisch', side: 'b', type: 'avoid', level: 2,
    name: { de: 'Nimzoindisch mit Dc2: Fesselung auf g5', en: 'Nimzo-Indian with Qc2: the pin on g5' },
    line: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'd1c2', 'e8g8', 'a2a3', 'b4c3', 'c2c3', 'b7b6', 'c1g5'],
    tempting: 'f6e4',
    refute: ['g5d8', 'e4c3', 'd8c7'],
    safe: ['c8b7', 'h7h6', 'c7c5'],
    ask: { de: 'Der Läufer g5 fesselt deinen Springer f6 an die Dame. Die weiße Dame steht auf c3 in Reichweite deines Springers. Welchen Zug spielst du?', en: "The bishop on g5 pins your knight on f6 to the queen. White's queen stands on c3, within reach of your knight. Which move do you play?" },
    hint: { de: 'Wenn dein Springer die Dame c3 angreift, hängt deine eigene Dame – und der Läufer schlägt danach noch einmal.', en: 'If your knight attacks the queen on c3, your own queen is hanging – and the bishop then captures once more.' },
    sign: { de: 'Der Läufer g5 fesselt deinen Springer f6 an die Dame d8, und die weiße Dame c3 lockt als Ziel – doch neben deiner Dame steht der Bauer c7, den nur sie deckt.', en: "The bishop on g5 pins your knight on f6 to the queen on d8, and White's queen on c3 looks tempting – but next to your queen stands the c7 pawn, which only it defends." },
    rule: { de: 'Bevor du aus einer Fesselung heraus einen Damentausch erzwingst, rechne nach, was der schlagende Läufer danach noch mitnimmt.', en: 'Before you force a queen trade out of a pin, work out what the capturing bishop can still pick up afterwards.' },
    explain: { de: 'Se4 greift Dame und Läufer an, aber nach Lxd8 Sxc3 schlägt der Läufer mit Lxc7 weiter: Du hast einen Bauern weniger, und der Läufer dringt in deine Stellung ein. Entwickle mit Lb7 oder befrage den Läufer mit h6; der Springer f6 bleibt, wo er ist.', en: 'Ne4 attacks queen and bishop, but after Bxd8 Nxc3 the bishop keeps capturing with Bxc7: you are a pawn down, and the bishop invades your position. Develop with Bb7 or question the bishop with h6; the knight on f6 stays where it is.' }
  });

  // 1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 4. a3 Bxc3+ 5. bxc3 c5 6. f3 d5 7. cxd5 Nxd5 8. e4
  // Lösung: 8... Nxc3 9. Qd2 cxd4
  T.push({
    id: 'nimzoindisch-saemisch-c3', openingId: 'nimzoindisch', side: 'b', type: 'punish', level: 2,
    name: { de: 'Sämisch-Variante: Springer schlägt auf c3', en: 'Sämisch Variation: knight takes on c3' },
    line: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'b1c3', 'f8b4', 'a2a3', 'b4c3', 'b2c3', 'c7c5', 'f2f3', 'd7d5', 'c4d5', 'f6d5', 'e2e4'],
    solution: ['d5c3', 'd1d2', 'c5d4'],
    ask: { de: 'Weiß greift deinen Springer d5 mit e4 an. Musst du ihn wirklich zurückziehen?', en: 'White attacks your knight on d5 with e4. Do you really have to retreat it?' },
    hint: { de: 'Der Bauer c3 ist ungedeckt, und dein c-Bauer kann den Springer dort sofort stützen.', en: 'The c3 pawn is undefended, and your c-pawn can support the knight there right away.' },
    sign: { de: 'Dein Springer d5 ist vom Bauern e4 angegriffen, aber der Bauer c3 ist ungedeckt – und dein Bauer c5 kann auf d4 schlagen und den Springer dann auf c3 decken.', en: 'Your knight on d5 is attacked by the e4 pawn, but the c3 pawn is undefended – and your pawn on c5 can capture on d4 and then protect the knight once it lands on c3.' },
    rule: { de: 'Wird deine Figur angegriffen, such vor dem Rückzug einen Zug nach vorn, der selbst etwas schlägt und angreift.', en: 'When your piece is attacked, before retreating look for a forward move that captures and attacks something itself.' },
    explain: { de: 'Sxc3 schlägt einen Bauern und greift die Dame an. Der Springer sieht verloren aus, aber nach Dd2 deckt ihn cxd4 – du hast zwei Bauern mehr. Weiß hätte vor dem Vorstoß e4 erst auf c5 schlagen müssen.', en: 'Nxc3 takes a pawn and attacks the queen. The knight looks lost, but after Qd2, cxd4 defends it – you are two pawns up. White should have captured on c5 before pushing e4.' }
  });

  // 1. d4 Nf6 2. c4 e6 3. Nf3 Bb4+ 4. Bd2 Bxd2+ 5. Qxd2 O-O 6. Nc3 d5 7. e3 Qe7 8. cxd5 exd5 9. Bd3
  // Verlockend: 9... Ne4 10. Nxd5 Qe6 11. Bxe4 Qxe4 12. Nxc7   Richtig: b6, Rd8, Nbd7
  T.push({
    id: 'nimzoindisch-bogo-se4', openingId: 'nimzoindisch', side: 'b', type: 'avoid', level: 2,
    name: { de: 'Bogo-Indisch: Springerausfall nach e4', en: 'Bogo-Indian Defense: knight sortie to e4' },
    line: ['d2d4', 'g8f6', 'c2c4', 'e7e6', 'g1f3', 'f8b4', 'c1d2', 'b4d2', 'd1d2', 'e8g8', 'b1c3', 'd7d5', 'e2e3', 'd8e7', 'c4d5', 'e6d5', 'f1d3'],
    tempting: 'f6e4',
    refute: ['c3d5', 'e7e6', 'd3e4', 'e6e4', 'd5c7'],
    safe: ['b7b6', 'f8d8', 'b8d7'],
    ask: { de: 'Dein Springer f6 hat ein schönes Feld auf e4, von dem er die Dame d2 angreifen würde. Welchen Zug spielst du?', en: 'Your knight on f6 has a fine square on e4, from which it would attack the queen on d2. Which move do you play?' },
    hint: { de: 'Dein Bauer d5 wird nur vom Springer f6 gedeckt, und ein weißer Springer auf d5 würde deine Dame e7 angreifen.', en: 'Your d5 pawn is defended only by the knight on f6, and a white knight on d5 would attack your queen on e7.' },
    sign: { de: 'Dein Bauer d5 wird vom Springer c3 angegriffen und nur vom Springer f6 gedeckt – und ein weißer Springer, der auf d5 schlägt, greift deine Dame e7 an.', en: 'Your d5 pawn is attacked by the knight on c3 and defended only by the knight on f6 – and a white knight capturing on d5 attacks your queen on e7.' },
    rule: { de: 'Bevor eine Figur zum Angriff losspringt, mach dir klar, was sie gerade deckt – und was dort passiert, wenn sie weg ist.', en: 'Before a piece jumps forward to attack, be clear about what it is defending right now – and what happens there once it is gone.' },
    explain: { de: 'Se4 greift die Dame an, gibt aber die Deckung von d5 auf: Sxd5 schlägt den Bauern und greift deine Dame an. Nimmst du die Dame d2, schlägt der Springer deine Dame mit Schach, und Weiß behält eine Figur mehr. Nach De6 Lxe4 Dxe4 schlägt Sxc7 noch einen Bauern und greift den Turm a8 an. Spiele erst b6.', en: 'Ne4 attacks the queen but gives up the defense of d5: Nxd5 takes the pawn and attacks your queen. If you take the queen on d2, the knight takes your queen with check, and White stays a piece up. After Qe6 Bxe4 Qxe4, Nxc7 takes another pawn and attacks the rook on a8. Play b6 first.' }
  });
})(typeof self !== 'undefined' ? self : globalThis);
