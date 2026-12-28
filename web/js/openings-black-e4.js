/* Schachcoach – Eröffnungen für Schwarz gegen 1.e4.
 * Format: PGN mit Kommentaren {…} und Varianten (…); [Name] am Kommentaranfang benennt eine Variante. */
(function (root) {
  'use strict';
  const O = root.SC_OPENINGS = root.SC_OPENINGS || [];

  // ------------------------------------------------------------------
  O.push({
    id: 'offenes-spiel',
    name: 'Offenes Spiel mit 1…e5',
    side: 'b',
    eco: 'C20–C99',
    level: 1,
    tags: ['Offenes Spiel', 'Klassische Entwicklung', 'Für Einsteiger'],
    summary: 'Du antwortest symmetrisch im Zentrum und lernst die klassischen Antworten auf Spanisch, Italienisch und Schottisch.',
    idea: 'Mit 1…e5 beanspruchst du sofort deinen Anteil am Zentrum und öffnest Läufer und Dame. Danach gilt die Grundregel: Springer vor Läufern, schnell rochieren, den Bauern e5 halten. Gegen Spanisch baust du die geschlossene Verteidigung auf, gegen Italienisch stellst du den Läufer nach c5, gegen Schottisch und Gambits tauschst du im Zentrum und entwickelst mit Tempo.',
    plans: [
      'Gegen Spanisch: mit a6 und b5 den Läufer zurückdrängen, kurz rochieren und dann am Damenflügel mit Sa5 und c5 Raum gewinnen.',
      'Gegen Italienisch: Läufer nach c5, Springer nach f6, d6 und kurze Rochade. Später den Läufer mit a6 und La7 vor Abtausch schützen und mit Le6 oder Se7–g6 umgruppieren.',
      'Gegen Gambits und Schottisch: das Zentrum mit d5 öffnen, sobald deine Entwicklung es erlaubt. Der Gegenstoß d5 ist in fast allen offenen Spielen dein Befreiungszug.',
      'Den Bauern e5 als Stützpunkt behalten. Solange er steht, hat Weiß kein freies Spiel im Zentrum.',
      'Im Mittelspiel einen Turm auf die e-Linie stellen und schlechte Figuren verbessern, bevor du Bauern vorrückst.',
    ],
    watch: [
      'Der Punkt f7 ist nur vom König gedeckt. Gegen Läufer c4 plus Springer g5 oder Dame h5 musst du rechtzeitig rochieren oder mit d5 dazwischengehen.',
      'Im Spanier hängt e5 nicht sofort: Nach Lxc6 dxc6 und Sxe5 gewinnst du den Bauern mit Dd4 zurück. Sobald Weiß e4 gedeckt hat, wird die Drohung aber echt.',
      'Nimm im Italiener nach d4 nicht planlos Bauern. Erst entwickeln, dann rochieren, dann schlagen.',
      'Lass dich im Königsgambit nicht darauf ein, den Mehrbauern f4 um jeden Preis zu halten. Entwicklung und Königssicherheit sind wichtiger.',
    ],
    pgn: `
1. e4 {Weiß besetzt das Zentrum und öffnet Linien für Dame und Königsläufer. Jetzt entscheidest du, wie du im Zentrum dagegenhältst.}
e5 {Du stellst dich im Zentrum gleichberechtigt auf, kontrollierst d4 und f4 und öffnest deinem Läufer und deiner Dame die Bahn.}
2. Nf3 {Der Springer entwickelt sich und greift sofort deinen Bauern e5 an. Du musst ihn decken, am besten mit einem Entwicklungszug.}
  (2. f4 {[Königsgambit] Weiß bietet einen Bauern, um deinen e-Bauern aus dem Zentrum zu locken und die f-Linie zu öffnen. Du darfst zugreifen, musst danach aber zügig entwickeln.}
    exf4 {Du nimmst den Bauern. Der weiße König hat nun weniger Schutz, und Weiß muss erst beweisen, dass der Bauer das wert war.}
    3. Nf3 {Weiß verhindert das Damenschach auf h4 und will mit d4 und Lxf4 den Bauern zurückholen. Am besten gibst du den Bauern für schnelle Entwicklung zurück.}
      (3. Bc4 {[Läufergambit] Weiß entwickelt zuerst den Läufer und zielt auf f7. Der König muss dafür später vielleicht nach f1. Entwickle dich mit Tempo.}
        Nf6 {Du entwickelst dich und greifst e4 an. Als Nächstes willst du mit c6 und d5 den Läufer c4 entschärfen.}
        4. Nc3 {Weiß deckt e4 und entwickelt eine weitere Figur. Dein Gegenstoß im Zentrum braucht jetzt etwas Vorbereitung.}
        c6 {Bereitet d5 vor. Mit Bauernrückhalt trifft dieser Vorstoß den Läufer c4 und das weiße Zentrum gleichzeitig.}
        5. Bb3 {Der Läufer weicht dem drohenden d5 schon aus und bleibt auf der Diagonale nach f7. Das Zentrum gehört trotzdem dir.}
        d5 {Du öffnest das Zentrum, solange der weiße König noch in der Mitte steht, und befreist deinen Läufer c8.}
        6. exd5 {Weiß tauscht im Zentrum. Du nimmst so zurück, dass ein Bauer auf d5 den Läufer b3 dauerhaft einschränkt.}
        cxd5 {Dein Bauer d5 versperrt dem Läufer b3 die Diagonale. Den Mehrbauern auf f4 hast du immer noch.}
        7. d4 {Weiß sichert sich Raum und will mit dem Läufer c1 den Bauern f4 zurückgewinnen. Decke ihn mit einem Entwicklungszug.}
        Bd6 {Der Läufer deckt f4 und macht die kurze Rochade frei. Du stehst sicher und hast einen Bauern mehr.})
    d5 {Der moderne Weg: Du gibst den Bauern zurück, öffnest dafür Linien für deine Figuren und entwickelst dich schneller als Weiß.}
    4. exd5 {Weiß nimmt an. Schlage nicht mit der Dame zurück, sie würde mit Sc3 Tempo verlieren.}
    Nf6 {Du entwickelst den Springer und holst dir den Bauern d5 im nächsten Zug mit einer Figur zurück.}
    5. Bc4 {Weiß deckt d5 und zielt auf f7. Du kannst trotzdem auf d5 schlagen, weil der Springer dort gut gedeckt ist.}
      (5. Bb5+ {Weiß gibt Schach, um den Bauern d5 zu behalten. Du blockst mit dem c-Bauern und bekommst für den Bauern rasche Entwicklung.}
        c6 {Du bietest einen Bauern an. Wenn Weiß schlägt, entwickelt sich dein Springer mit Tempo nach c6.}
        6. dxc6 {Weiß nimmt. Du schlägst mit dem Springer zurück und hast dann schon zwei Figuren draußen, dazu den Bauern f4.}
        Nxc6 {Dein Springer steht aktiv, das Material ist ausgeglichen, und dein Bauer f4 stört die weiße Entwicklung.}
        7. d4 {Weiß baut das Zentrum auf und will Lxf4 spielen. Decke f4 und bereite die Rochade vor.}
        Bd6 {Deckt f4 und räumt die Grundreihe für die kurze Rochade. Du bist gut entwickelt.})
    Nxd5 {Du hast den Bauern zurück und einen starken Springer im Zentrum, der auch f4 deckt.}
    6. O-O {Weiß bringt den König in Sicherheit und will die f-Linie nutzen. Entwickle den Königsflügel, damit auch du rochieren kannst.}
    Be7 {Der Läufer schließt die e-Linie und bereitet die Rochade vor. Auf e7 schützt er auch vor einem Schach auf der e-Linie.}
    7. d4 {Weiß nimmt das Zentrum ein und greift f4 mit dem Läufer c1 an. Bring erst deinen König in Sicherheit.}
    O-O {Dein König steht sicher. Der Bauer f4 darf notfalls verloren gehen, du stehst trotzdem gleichwertig.})
  (2. Nc3 {[Wiener Partie] Weiß entwickelt den Damenspringer zuerst und hält sich f4 offen. e5 ist noch nicht angegriffen, du kannst frei entwickeln.}
    Nf6 {Der beste Entwicklungszug: Du greifst e4 an und bereitest den Gegenstoß d5 vor.}
    3. f4 {Weiß greift e5 an wie im Königsgambit. Hier solltest du nicht auf f4 nehmen, sondern im Zentrum zurückschlagen.}
      (3. Bc4 {Weiß entwickelt den Läufer auf die Diagonale nach f7. Entwickle ruhig weiter, es droht nichts Konkretes.}
        Nc6 {Du deckst e5 und entwickelst den zweiten Springer. Die Stellung ähnelt dem Italiener.}
        4. d3 {Weiß sichert e4 und öffnet den Läufer c1. Die Stellung bleibt ruhig, du kannst deinen Läufer aktiv aufstellen.}
        Bc5 {Der Läufer zielt auf f2 und macht die Rochade frei. Du stehst harmonisch.}
        5. Nf3 {Weiß entwickelt den Königsspringer und will rochieren. Stütze jetzt e5 und öffne deinen Läufer c8.}
        d6 {Sichert e5 und gibt dem Läufer c8 freie Bahn. Als Nächstes rochierst du.})
      (3. g3 {Weiß will den Läufer nach g2 stellen und das Feld d5 kontrollieren. Dafür hast du Zeit, das Zentrum sofort zu öffnen.}
        d5 {Du nutzt den ruhigen Aufbau für den Befreiungsstoß im Zentrum.}
        4. exd5 {Weiß tauscht. Dein Springer kommt mit Tempo ins Zentrum.}
        Nxd5 {Der Springer steht zentral. Wenn Weiß ihn angreift, kannst du auf c3 tauschen.}
        5. Bg2 {Der Läufer greift deinen Springer d5 an, der nur von der Dame gedeckt ist. Löse die Spannung auf.}
        Nxc3 {Du tauschst den angegriffenen Springer ab und verschlechterst dabei die weiße Bauernstruktur.}
        6. bxc3 {Weiß hat jetzt einen Doppelbauern, dafür die halboffene b-Linie und das Läuferpaar. Entwickle dich weiter.}
        Bd6 {Der Läufer deckt e5 und macht die Rochade frei. Deine Bauernstruktur ist die gesündere.})
    d5 {Der Gegenschlag im Zentrum. Auf fxe5 nimmst du mit dem Springer auf e4 und stehst aktiv.}
    4. fxe5 {Weiß schlägt deinen Zentrumsbauern und greift den Springer f6 an. Der Springer hat ein starkes Feld im Zentrum.}
    Nxe4 {Du stellst das Material wieder her. Der Springer auf e4 ist lästig, und Dh4+ kann zur Drohung werden.}
    5. Nf3 {Weiß entwickelt sich und nimmt dir das Schach auf h4. Entwickle ruhig den Königsflügel.}
    Be7 {Bereitet die Rochade vor. Der Läufer steht bescheiden, aber sicher.}
    6. d4 {Weiß stützt den Vorposten e5. Dein Springer e4 bleibt stark, bring jetzt den König in Sicherheit.}
    O-O {König in Sicherheit. Danach greifst du die Bauernkette mit f6 oder c5 an.}
    7. Bd3 {Der Läufer greift deinen Springer e4 an. Du kannst ihn stützen, statt ihn zurückzuziehen.}
    f5 {Der Bauer stützt den Springer. Schlägt Weiß en passant, nimmst du mit dem Läufer zurück und stehst aktiv.})
  (2. Bc4 {[Läuferspiel] Weiß entwickelt den Läufer vor dem Springer und zielt auf f7. Meist geht das in italienische Stellungen über.}
    Nf6 {Du entwickelst dich mit Angriff auf e4 und nimmst der Dame das Feld h5.}
    3. d3 {Weiß deckt e4 solide. Entwickle weiter wie im Italiener: Springer nach c6, Läufer nach c5.}
      (3. Nc3 {Weiß deckt e4 mit dem Springer. Das führt in die Wiener Partie mit Lc4.}
        Nc6 {Du entwickelst den zweiten Springer und deckst e5. Die Stellung ist ausgeglichen.})
      (3. d4 {Weiß opfert einen Bauern für schnelle Entwicklung. Nimm ihn und entwickle dich dann normal weiter.}
        exd4 {Du nimmst den Zentrumsbauern. Weiß muss jetzt Zeit aufwenden, um ihn zurückzugewinnen.}
        4. Nf3 {Weiß entwickelt lieber, als sofort zurückzunehmen. Halte den Bauern nicht fest, sondern entwickle ebenfalls.}
        Nc6 {Deckt d4 und entwickelt. Damit bist du in einer bekannten Stellung des Schottischen Gambits.})
    Nc6 {Du deckst e5 und entwickelst den zweiten Springer.}
    4. Nf3 {Nun ist die ruhige italienische Stellung entstanden. Stell deinen Läufer auf die aktive Diagonale.}
    Bc5 {Der Läufer zielt auf f2 und macht den Weg für die Rochade frei.})
Nc6 {Der natürlichste Zug: Du deckst e5, entwickelst eine Figur und behältst das Feld d4 im Blick.}
3. Bb5 {[Spanische Partie] Der Läufer greift den Verteidiger von e5 an. Noch droht nichts: Nach Lxc6 und Sxe5 holst du den Bauern mit Dd4 zurück. Du hast Zeit, den Läufer zu befragen.}
  (3. Bc4 {[Italienische Partie] Der Läufer zielt auf f7, den schwächsten Punkt in deinem Lager. Entwickle den Königsflügel, damit du bald rochieren kannst.}
    Bc5 {Dein Läufer besetzt die gleiche aktive Diagonale und zielt auf f2. Als Nächstes folgen Sf6 und d6.}
      (3... Nf6 {[Zweispringerspiel] Die aktivere Alternative: Du greifst sofort e4 an. Dafür musst du nach Sg5 genau wissen, wie du f7 verteidigst.}
        4. Ng5 {Weiß greift f7 doppelt an, mit Läufer und Springer. Decken kannst du f7 nicht, also unterbrichst du die Läuferdiagonale.}
          (4. d3 {Weiß deckt e4 ruhig und verzichtet auf Sg5. Du kannst dich normal weiterentwickeln.}
            Bc5 {Der Läufer kommt auf die aktive Diagonale. Du bist in der ruhigen italienischen Stellung gelandet.})
        d5 {Der einzige gute Zug: Du sperrst die Diagonale des Läufers c4 und öffnest deine eigenen Linien.}
        5. exd5 {Weiß gewinnt einen Bauern. Schlage nicht mit dem Springer zurück, dann würde ein Opfer auf f7 gefährlich. Jage lieber den Läufer.}
        Na5 {Du greifst den Läufer c4 an und gewinnst Zeit. Den Bauern gibst du für Entwicklungsvorsprung her.}
        6. Bb5+ {Der Läufer rettet sich mit Schach. Blocke mit einem Bauern, das bringt dir ein weiteres Tempo.}
        c6 {Du blockst das Schach und greifst den Läufer erneut an. Linien öffnen sich für deine Figuren.}
        7. dxc6 {Weiß nimmt den zweiten Bauern. Du schlägst zurück und greifst wieder den Läufer an.}
        bxc6 {Der Läufer b5 muss wieder ziehen. Dein Entwicklungsvorsprung wiegt den Bauern auf.}
        8. Be2 {Der Läufer zieht sich zurück. Der Springer g5 steht ohne Deckung da – vertreibe ihn mit dem h-Bauern.}
        h6 {Der Springer g5 muss zurück. So gewinnst du noch ein Tempo für deinen Angriff.}
        9. Nf3 {Der Springer steht wieder auf f3. Dort kannst du ihn sofort erneut angreifen.}
        e4 {Der Bauer vertreibt den Springer ein weiteres Mal und gewinnt Raum im Zentrum.}
        10. Ne5 {Der Springer besetzt e5 und zielt auf c6 und f7. Entwickle dich mit Angriff auf ihn.}
        Bd6 {Du greifst den Springer an und stehst vor der Rochade. Für den Bauern hast du aktive Figuren und Raum.})
    4. c3 {Weiß bereitet d4 vor, um ein Bauernzentrum zu bauen und deinen Läufer c5 zu vertreiben. Greife e4 an, bevor das Zentrum steht.}
      (4. d3 {[Giuoco Pianissimo] Weiß spielt ruhig und sichert e4. Es droht nichts, entwickle dich weiter.}
        Nf6 {Springer vor der Rochade entwickeln. Er kontrolliert d5 und g4.}
        5. Nc3 {Weiß entwickelt den Damenspringer und hat das Feld d5 im Auge. Sichere deinen Bauern e5.}
        d6 {Stützt e5 und öffnet den Läufer c8. Nun wäre Lg5 eine lästige Fesselung, behalte das im Blick.}
        6. Bg5 {Weiß fesselt deinen Springer f6 an die Dame und plant Sd5. Frage den Läufer sofort.}
        h6 {Der Läufer muss sich entscheiden: abtauschen oder zurückweichen. So nimmst du der Fesselung die Kraft.}
        7. Bxf6 {Weiß tauscht den Läufer gegen deinen Springer. Nimm mit der Dame zurück, damit deine Bauern heil bleiben.}
        Qxf6 {Die Dame steht aktiv und deine Bauernstruktur bleibt intakt. Du hast das Läuferpaar.}
        8. Nd5 {Der Springer greift deine Dame an und droht Sxc7+ mit Gabel. Die Dame muss so zurück, dass c7 gedeckt ist.}
        Qd8 {Die Dame deckt c7. Der Springer d5 sieht stark aus, du kannst ihn später mit Se7 oder Le6 herausfordern.}
        9. c3 {Weiß bereitet d4 oder b4 vor. Gib deinem Läufer c5 ein Rückzugsfeld.}
        a6 {Der Läufer kann nach a7 ausweichen, wenn Weiß b4 oder d4 spielt. Danach rochierst du.})
      (4. b4 {[Evans-Gambit] Weiß opfert einen Bauern, um mit c3 und d4 schnell das Zentrum zu erobern. Annehmen ist gut, wenn du danach genau spielst.}
        Bxb4 {Du nimmst den Bauern. Weiß gewinnt dafür mit c3 ein Tempo gegen deinen Läufer.}
        5. c3 {Weiß greift den Läufer an und bereitet d4 vor. Der Läufer sollte auf der Diagonale bleiben, die c3 und e1 im Auge behält.}
        Ba5 {Von a5 aus fesselt der Läufer später den Bauern c3, sobald Weiß d4 gespielt hat.}
        6. d4 {Weiß öffnet das Zentrum. Nimm den Bauern, aber sei danach nicht gierig.}
        exd4 {Du schlägst im Zentrum. Den Bauern c3 solltest du nicht auch noch nehmen, Entwicklung geht vor.}
        7. O-O {Weiß bietet weitere Bauern für schnellen Angriff an. Bringe jetzt deinen König in Sicherheit.}
        Nge7 {Der Springer bereitet die Rochade und den Befreiungszug d5 vor. Auf e7 kann er nicht durch e5 vertrieben werden.}
        8. cxd4 {Weiß hat ein breites Bauernzentrum. Greife es sofort an, bevor es vorrückt.}
        d5 {Der wichtige Gegenstoß: Du sprengst das Zentrum und öffnest deinen Läufer c8.}
        9. exd5 {Weiß tauscht. Du nimmst mit dem Springer zurück und stehst fest.}
        Nxd5 {Dein Springer blockiert das Zentrum. Du hast einen Bauern mehr und rochierst als Nächstes.})
      (4. O-O {Weiß rochiert zuerst. Entwickle dich einfach weiter, die Pläne bleiben dieselben.}
        Nf6 {Du entwickelst den Springer und greifst e4 an.}
        5. d3 {Weiß deckt e4 und spielt den ruhigen Aufbau. Stütze dein Zentrum.}
        d6 {Sichert e5 und öffnet den Läufer c8.}
        6. c3 {Weiß bereitet d4 oder b4 vor. Die Stellung ist die gleiche wie in der Hauptvariante, bring deinen König in Sicherheit.}
        O-O {König in Sicherheit. Als Nächstes folgen a6 und La7.})
    Nf6 {Du greifst e4 an und zwingst Weiß, sich zwischen dem ruhigen d3 und dem scharfen d4 zu entscheiden.}
    5. d3 {Weiß deckt e4 und verschiebt d4 auf später. Es folgt ein ruhiges Manövrierspiel, sichere dein Zentrum.}
      (5. d4 {Weiß greift sofort im Zentrum an und trifft deinen Läufer c5. Du musst schlagen, dann kommt ein wichtiges Zwischenschach.}
        exd4 {Du schlägst zuerst im Zentrum. Zieht der Läufer stattdessen zurück, bekommt Weiß ein mächtiges Zentrum.}
        6. cxd4 {Weiß hat das Idealzentrum und greift deinen Läufer an. Weiche mit Tempo aus.}
          (6. e5 {Weiß greift deinen Springer an, statt zurückzuschlagen. Ziehe ihn nicht weg, sondern antworte mit einem Gegenangriff im Zentrum.}
            d5 {Der Gegenstoß trifft den Läufer c4. So behältst du das Gleichgewicht.}
            7. Bb5 {Der Läufer weicht aus und fesselt deinen Springer c6. Dein Springer f6 hängt weiterhin, er hat aber ein gutes Feld.}
            Ne4 {Der Springer steht stark im Zentrum, gestützt von d5.}
            8. cxd4 {Weiß nimmt den Bauern zurück und greift deinen Läufer an. Zieh ihn auf der Diagonale zurück.}
            Bb6 {Der Läufer drückt weiter auf d4. Nach der Rochade stehst du gut.})
        Bb4+ {Das Schach gewinnt Zeit: Weiß muss dazwischenziehen, und sein Zentrum gerät unter Druck.}
        7. Bd2 {Weiß stellt den Läufer dazwischen. Tausche ihn ab und greife danach das Zentrum an.}
          (7. Nc3 {Weiß opfert den Bauern e4 für Entwicklung. Du kannst ihn nehmen, musst dann aber genau weiterspielen.}
            Nxe4 {Du nimmst den Zentrumsbauern. Der Springer c3 ist gefesselt und kann nicht zurückschlagen.}
            8. O-O {Weiß entfesselt sich und droht, auf e4 zu schlagen. Beseitige den Springer c3.}
            Bxc3 {Du tauschst den Verteidiger ab. Jetzt hast du vorübergehend eine Figur mehr.}
            9. d5 {Weiß greift deinen Springer c6 an, statt den Läufer zu schlagen. Dein Läufer zieht mit Tempo ab.}
              (9. bxc3 {Weiß nimmt einfach zurück. Mit einem Gegenstoß im Zentrum sicherst du dir Vorteil.}
                d5 {Der Bauer greift den Läufer c4 an und stützt deinen Springer e4. Du hast einen gesunden Bauern mehr.})
            Bf6 {Der Läufer bringt sich in Sicherheit und deckt g7 und e7. Der Springer c6 kann gleich ausweichen.}
            10. Re1 {Weiß fesselt den Springer e4 an deinen König. Du gibst eine Figur zurück und bringst dich in Sicherheit.}
            Ne7 {Der Springer c6 weicht aus und schließt die e-Linie. Den Springer e4 gibst du zurück.}
            11. Rxe4 {Weiß holt die Figur zurück und fesselt den Springer e7. Löse die Fesselung in Ruhe auf.}
            d6 {Öffnet den Läufer c8 und bereitet die Rochade vor. Du hast einen Bauern mehr, musst aber noch genau spielen.})
        Bxd2+ {Du tauschst die Läufer und lenkst eine weiße Figur von der Deckung von d5 ab.}
        8. Nbxd2 {Weiß hat ein schönes Zentrum, aber es ist angreifbar. Jetzt kommt dein Befreiungsschlag.}
        d5 {Der Schlüsselzug: Du sprengst das weiße Zentrum und greifst den Läufer c4 an.}
        9. exd5 {Weiß schlägt. Nach deinem Zurückschlagen hat Weiß einen isolierten Bauern auf d4.}
        Nxd5 {Dein Springer blockiert den Isolani von d5 aus. Ein ideales Feld.}
        10. Qb3 {Die Dame greift zusammen mit dem Läufer c4 deinen Springer d5 an. Stütze ihn mit dem anderen Springer.}
        Nce7 {Der Springer deckt d5 zum zweiten Mal. Der Bauer b7 ist vom Läufer c8 gedeckt.}
        11. O-O {Weiß rochiert. Bring auch deinen König in Sicherheit.}
        O-O {Die Stellung ist ausgeglichen. Dein Plan: c6, Druck auf d4 und Figurentausch.})
    d6 {Stützt e5 und öffnet den Läufer c8. Gegen d4 bist du jetzt gewappnet.}
    6. O-O {Weiß rochiert und kann jetzt Te1 und Sbd2 spielen. Bring auch deinen König in Sicherheit.}
    O-O {Beide Könige stehen sicher. Jetzt beginnt das Manövrieren.}
    7. Re1 {Der Turm stützt e4 und bereitet d4 vor. Sorge dafür, dass dein Läufer c5 ein Rückzugsfeld hat.}
    a6 {Schafft dem Läufer das Rückzugsfeld a7. Dort bleibt er auf seiner Diagonale, wenn Weiß ihn mit b4 oder d4 angreift.}
    8. a4 {Weiß verhindert b5 und gewinnt Raum am Damenflügel. Dein Läufer geht vorsorglich auf Abstand.}
    Ba7 {Der Läufer steht sicher und wirkt weiter auf d4 und f2.}
    9. h3 {Weiß nimmt deinen Figuren das Feld g4. Du kannst dasselbe tun.}
    h6 {Verhindert Lg5 und Sg5. Danach kannst du mit Te8, Le6 oder Se7–g6 umgruppieren.})
  (3. d4 {[Schottische Partie] Weiß öffnet sofort das Zentrum und greift e5 ein zweites Mal an. Du schlägst und entwickelst dich mit Tempo.}
    exd4 {Du tauschst im Zentrum. Weiß muss Zeit aufwenden, um den Bauern zurückzuholen.}
    4. Nxd4 {Der Springer steht zentral, kann aber angegriffen werden. Entwickle dich mit Angriff auf e4.}
      (4. Bc4 {[Schottisches Gambit] Weiß entwickelt, statt zurückzuschlagen, und zielt auf f7. Entwickle den Springer mit Angriff auf e4.}
        Nf6 {Du greifst e4 an und bereitest gegen e5 den Gegenstoß d5 vor.}
        5. e5 {Weiß vertreibt deinen Springer. Antworte nicht mit einem Rückzug, sondern mit einem Gegenangriff.}
          (5. O-O {Weiß opfert den Bauern e4 für Entwicklung. Du kannst ihn nehmen.}
            Nxe4 {Du nimmst den Bauern. Gleich wird Weiß den Springer auf der e-Linie fesseln.}
            6. Re1 {Der Turm fesselt deinen Springer an den König. Stütze ihn mit dem d-Bauern.}
            d5 {Der Bauer stützt den Springer und greift den Läufer c4 an.}
            7. Bxd5 {Weiß opfert den Läufer, weil deine Dame nach dem Zurückschlagen angegriffen werden kann. Nimm ihn.}
            Qxd5 {Du schlägst den Läufer. Die Dame steht zentral und deckt den Springer e4.}
            8. Nc3 {Der Springer greift deine Dame an. Du kannst ihn nicht schlagen, weil dann deine Dame auf der d-Linie verloren ginge.}
            Qa5 {Die Dame weicht aus und behält den Springer c3 im Auge. Weiß gewinnt nun die Figur zurück.}
            9. Nxe4 {Weiß hat die Figur zurück. Schließe die e-Linie, bevor ein Abzugsschach gefährlich wird.}
            Be6 {Der Läufer schließt die e-Linie. Als Nächstes rochierst du lang, und du hast einen Bauern mehr.})
        d5 {Du greifst den Läufer c4 an, bevor du den Springer ziehst. So behältst du das Zentrum.}
        6. Bb5 {Der Läufer weicht aus und fesselt den Springer c6. Dein Springer f6 hat jetzt ein starkes Feld.}
        Ne4 {Der Springer steht zentral und ist von d5 gestützt.}
        7. Nxd4 {Weiß holt den Bauern zurück und greift c6 doppelt an. Decke den Springer.}
        Bd7 {Deckt c6 und hebt die Fesselung auf.}
        8. Bxc6 {Weiß tauscht auf c6. Nimm mit dem Bauern zurück, das stärkt dein Zentrum.}
        bxc6 {Dein Zentrum ist fest, und du hast das Läuferpaar.}
        9. O-O {Weiß rochiert. Entwickle den letzten Läufer mit Tempo.}
        Bc5 {Der Läufer greift den Springer d4 an. Du rochierst im nächsten Zug und stehst angenehm.})
      (4. c3 {[Göring-Gambit] Weiß bietet einen Bauern für schnelle Entwicklung an. Am sichersten lehnst du mit einem Gegenstoß im Zentrum ab.}
        d5 {Du gibst den Bauern zurück und öffnest dafür das Zentrum zu deinen Gunsten.}
        5. exd5 {Weiß schlägt. Deine Dame kann zurücknehmen: Auf c3 steht noch ein weißer Bauer, also kann kein Springer sie von dort vertreiben.}
        Qxd5 {Die Dame steht zentral und sicher, solange der Bauer c3 dem Springer das Feld nimmt.}
        6. cxd4 {Weiß hat einen isolierten Bauern auf d4. Erhöhe den Druck darauf.}
        Bg4 {Der Läufer fesselt den Springer f3, den Verteidiger von d4.}
        7. Be2 {Weiß hebt die Fesselung auf. Entwickle den zweiten Läufer mit Schach.}
        Bb4+ {Das Schach zwingt den Springer nach c3, wo er gefesselt ist.}
        8. Nc3 {Der Springer greift deine Dame an, ist aber gefesselt. Tausche zuerst auf f3.}
        Bxf3 {Du beseitigst den Verteidiger von d4. Weiß muss mit dem Läufer zurücknehmen.}
        9. Bxf3 {Der Läufer greift deine Dame an. Sie hat ein starkes Feld, das die weiße Rochade verhindert.}
        Qc4 {Die Dame hält den weißen König in der Mitte fest und drückt auf c3 und d4. Du stehst mindestens gleich.})
    Nf6 {Du entwickelst dich und greifst e4 an. Weiß muss reagieren.}
    5. Nxc6 {Weiß tauscht die Springer, um danach mit e5 deinen Springer f6 anzugreifen. Schlage zum Zentrum hin zurück.}
      (5. Nc3 {Weiß deckt e4 mit dem Springer. Fessele ihn, um den Druck auf e4 zu erneuern.}
        Bb4 {Der Läufer fesselt den Springer c3. e4 ist wieder bedroht.}
        6. Nxc6 {Weiß tauscht, um die Drohung gegen e4 mit Ld3 abzufangen. Nimm mit dem b-Bauern zurück.}
        bxc6 {Der Bauer stützt gleich den Vorstoß d5. Die halboffene b-Linie gehört dir.}
        7. Bd3 {Weiß deckt e4. Jetzt kannst du das Zentrum herausfordern.}
        d5 {Du befreist deine Stellung und öffnest den Läufer c8.}
        8. exd5 {Weiß tauscht im Zentrum. Nimm mit dem Bauern zurück.}
        cxd5 {Du hast einen starken Zentrumsbauern und offene Linien für die Läufer.}
        9. O-O {Weiß rochiert. Bring auch deinen König in Sicherheit.}
        O-O {Der König ist sicher. Der Läufer b4 kann später nach d6 oder e7 zurück.}
        10. Bg5 {Weiß fesselt den Springer f6 und drückt damit auf d5. Stütze dein Zentrum.}
        c6 {Der Bauer deckt d5 zuverlässig. Die Stellung ist ausgeglichen.})
    bxc6 {Du schlägst zum Zentrum hin. Der Bauer c6 kontrolliert d5, und die b-Linie öffnet sich für deinen Turm.}
    6. e5 {Der Bauer greift deinen Springer an. Fessele den Bauern, bevor du den Springer ziehst.}
    Qe7 {Die Dame fesselt den Bauern e5 an den weißen König. Weiß muss ihn erst decken.}
    7. Qe2 {Weiß deckt e5 und hebt die Fesselung auf. Nun muss dein Springer ziehen.}
    Nd5 {Der Springer geht ins Zentrum. Beide Damen stehen ihren Läufern im Weg, das gleicht sich aus.}
    8. c4 {Weiß vertreibt den Springer. Zieh ihn auf ein sicheres Feld.}
    Nb6 {Der Springer greift c4 an und macht den Weg für d6 oder d5 frei.}
    9. Nc3 {Weiß entwickelt sich. Verbessere deine Dame und befreie den Läufer f8.}
    Qe6 {Die Dame drückt auf c4 und e5 und gibt dem Läufer f8 den Weg frei.})
  (3. Nc3 {[Dreispringerspiel] Weiß entwickelt ruhig den zweiten Springer. Du kannst spiegeln.}
    Nf6 {[Vierspringerspiel] Alle vier Springer sind entwickelt. Die Stellung ist symmetrisch und ausgeglichen.}
    4. Bb5 {Der Läufer greift den Verteidiger von e5 an. Antworte mit demselben Gedanken gegen e4.}
      (4. d4 {Weiß öffnet das Zentrum wie im Schottischen. Schlage und entwickle dich.}
        exd4 {Du tauschst im Zentrum.}
        5. Nxd4 {Der Springer steht zentral. Erhöhe jetzt mit einer Fesselung den Druck auf e4.}
        Bb4 {Der Läufer fesselt den Springer c3 und droht, auf e4 zu schlagen.})
    Bb4 {Du spiegelst: Auch dein Läufer drückt auf den Verteidiger des e-Bauern.}
    5. O-O {Weiß rochiert. Tu das Gleiche.}
    O-O {Beide Könige stehen sicher.}
    6. d3 {Weiß deckt e4 und öffnet den Läufer c1. Sichere auch deinen e-Bauern.}
    d6 {Stützt e5 und öffnet den Läufer c8.}
    7. Bg5 {Weiß fesselt deinen Springer f6 und droht Sd5. Nimm dem Springer c3 diese Möglichkeit.}
    Bxc3 {Du tauschst den Springer ab, bevor er nach d5 springt.}
    8. bxc3 {Weiß hat das Läuferpaar, aber einen Doppelbauern. Löse nun die Fesselung auf.}
    Qe7 {Die Dame hebt die Fesselung auf und bereitet Sd8–e6 vor, um den Läufer g5 zu vertreiben.})
a6 {Du fragst den Läufer: tauschen oder zurückziehen? Der Zug kostet nichts, weil Weiß e5 noch nicht gewinnen kann.}
4. Ba4 {Der Läufer hält den Druck auf c6 aufrecht. Du kannst ihn später mit b5 abdrängen. Entwickle jetzt den Königsflügel.}
  (4. Bxc6 {[Abtauschvariante] Weiß gibt das Läuferpaar, um deine Bauern zu verdoppeln. Nimm mit dem d-Bauern zurück.}
    dxc6 {Du öffnest Dame und Läufer. Auf Sxe5 folgt Dd4 mit Rückgewinn des Bauern.}
    5. O-O {Jetzt ist e5 wirklich bedroht, denn Dd4 würde nach Sxe5 nicht mehr genügen. Decke den Bauern.}
    f6 {Der Bauer deckt e5 solide. Dein König bleibt sicher, weil Weiß keinen weißfeldrigen Läufer mehr hat.}
    6. d4 {Weiß öffnet das Zentrum. Tausche, damit dein Läuferpaar offene Linien bekommt.}
    exd4 {Du öffnest die Stellung für deine Läufer.}
    7. Nxd4 {Der Springer steht zentral. Vertreibe ihn und biete den Damentausch an.}
    c5 {Der Bauer vertreibt den Springer und öffnet die d-Linie.}
    8. Nb3 {Der Springer weicht aus. Der Damentausch hilft dir, weil dein Läuferpaar im Endspiel stark ist.}
    Qxd1 {Du tauschst die Damen. Ohne Damen fällt dein Doppelbauer kaum ins Gewicht.}
    9. Rxd1 {Weiß hat die d-Linie, du hast das Läuferpaar. Entwickle mit Tempo.}
    Bg4 {Der Läufer greift den Turm d1 an und provoziert eine Schwächung.}
    10. f3 {Weiß blockt mit dem Bauern. Zieh den Läufer auf ein gutes Feld zurück.}
    Be6 {Der Läufer steht gut und zielt auf den Damenflügel. Danach folgt die lange Rochade oder b6.})
Nf6 {Du entwickelst dich mit Angriff auf e4. Weiß kann den Bauern zunächst stehen lassen.}
5. O-O {Weiß rochiert und lässt e4 scheinbar hängen. Nimmst du ihn, bekommt Weiß ihn mit Te1 oder d4 zurück. Entwickle lieber weiter.}
  (5. d3 {Weiß deckt e4 solide. Nun droht Lxc6 nebst Sxe5 wirklich, also stütze deinen Bauern.}
    d6 {Deckt e5 und öffnet den Läufer c8.}
    6. c3 {Weiß sichert dem Läufer das Rückzugsfeld c2 und bereitet d4 vor. Entwickle weiter.}
    Be7 {Der Läufer macht die Rochade frei.}
    7. O-O {Weiß rochiert. Tu das Gleiche.}
    O-O {König in Sicherheit.}
    8. Nbd2 {Der Springer will über f1 nach g3 oder e3. Du gewinnst nun Raum am Damenflügel.}
    b5 {Der Bauer drängt den Läufer zurück und gewinnt Raum.}
    9. Bc2 {Der Läufer stützt e4 und wartet auf d4. Stell deinen Turm auf die e-Linie.}
    Re8 {Der Turm stützt e5. Danach kann der Läufer nach f8 zurück.})
Be7 {Der Läufer schließt die e-Linie und macht die Rochade frei. Die geschlossene Verteidigung ist der solideste Aufbau.}
6. Re1 {Der Turm deckt e4. Jetzt droht Lxc6 nebst Sxe5 wirklich. Vertreibe den Läufer.}
  (6. d3 {Weiß deckt e4 mit dem Bauern. Auch jetzt droht Lxc6, also dränge den Läufer ab.}
    b5 {Der Läufer muss zurück, e5 ist nicht mehr bedroht.}
    7. Bb3 {Der Läufer zielt auf f7. Stütze dein Zentrum.}
    d6 {Sichert e5 und öffnet den Läufer c8.}
    8. a4 {Weiß greift den Bauern b5 an. Decke ihn mit einem Entwicklungszug.}
    Bd7 {Der Läufer deckt b5 und entwickelt sich.}
    9. c3 {Weiß sichert dem Läufer b3 ein Rückzugsfeld und bereitet d4 vor. Zeit für die Rochade.}
    O-O {Dein König steht sicher, die Entwicklung ist fast abgeschlossen.})
b5 {Der Bauer vertreibt den Läufer von der Diagonale nach c6. Damit ist e5 wieder sicher.}
7. Bb3 {Der Läufer steht jetzt auf der Diagonale nach f7. Stütze dein Zentrum.}
d6 {Der Bauer deckt e5 und öffnet den Läufer c8.}
8. c3 {Weiß bereitet d4 vor und gibt dem Läufer b3 das Fluchtfeld c2. Bring deinen König in Sicherheit.}
O-O {König in Sicherheit, die Türme sind verbunden. Die spanische Grundstellung ist erreicht.}
9. h3 {Weiß verhindert die Fesselung Lg4, bevor d4 folgt. Du hast Zeit, deinen Damenflügel in Gang zu bringen.}
  (9. d4 {Weiß spielt d4 ohne Vorbereitung. Das erlaubt dir eine unangenehme Fesselung.}
    Bg4 {Der Läufer fesselt den Springer f3, der d4 deckt.}
    10. Be3 {Weiß deckt d4 mit dem Läufer. Du kannst das Zentrum nun auflösen.}
    exd4 {Du tauschst im Zentrum und machst den Weg für Sa5 und c5 frei.}
    11. cxd4 {Weiß hat zwei Zentrumsbauern. Greife sie von der Flanke an.}
    Na5 {Der Springer greift den Läufer b3 an und macht dem c-Bauern den Weg frei.}
    12. Bc2 {Der Läufer weicht aus. Jetzt kommt dein Flankenstoß.}
    c5 {Der Bauer greift d4 an. Du hast aktives Gegenspiel.})
Na5 {Der Springer greift den Läufer b3 an und macht dem c-Bauern den Weg frei. Das ist das Tschigorin-System.}
  (9... Nb8 {[Breyer-Variante] Die Alternative: Der Springer geht zurück, um über d7 besser zu stehen. Er deckt dann e5 und lässt die Diagonale für den Läufer frei, der nach b7 kommt.}
    10. d4 {Weiß nimmt das Zentrum ein. Dein Springer kommt wie geplant nach d7.}
    Nbd7 {Der Springer stützt e5 und versperrt keine eigenen Figuren mehr.}
    11. Nbd2 {Weiß entwickelt den Springer, der über f1 nach g3 will. Stell deinen Läufer auf die lange Diagonale.}
    Bb7 {Der Läufer drückt auf e4.}
    12. Bc2 {Weiß deckt e4 zusätzlich. Bring den Turm auf die e-Linie.}
    Re8 {Der Turm stützt e5 und macht f8 für den Läufer frei. Die Stellung ist solide und elastisch.})
10. Bc2 {Der Läufer behält sein Leben und deckt e4. Nun kannst du am Damenflügel Raum gewinnen.}
c5 {Der Bauer kontrolliert d4 und gewinnt Raum. Der Springer a5 hat dafür den Weg freigemacht.}
11. d4 {Weiß baut das Zentrum auf und greift e5 und c5 an. Decke e5 mit einer Figur.}
Qc7 {Die Dame deckt e5 und stellt sich auf die c-Linie, die bald aufgehen kann.}
12. Nbd2 {Der Springer will über f1 nach g3 oder e3. Du kannst die c-Linie öffnen.}
cxd4 {Du öffnest die c-Linie für Dame und Turm.}
13. cxd4 {Weiß hat ein Bauernzentrum, du hast die offene c-Linie. Hol den Randspringer zurück ins Spiel.}
Nc6 {Der Springer kehrt ins Zentrum zurück und greift d4 an. Du hast volles Gegenspiel.}
`,
  });

  // ------------------------------------------------------------------
  O.push({
    id: 'sizilianisch',
    name: 'Sizilianische Verteidigung',
    side: 'b',
    eco: 'B20–B99',
    level: 3,
    tags: ['Halboffen', 'Gegenangriff', 'Najdorf-Aufbau'],
    summary: 'Du kämpfst mit 1…c5 unsymmetrisch um d4 und spielst am Damenflügel auf Gewinn. Scharf und lehrreich.',
    idea: 'Mit 1…c5 hinderst du Weiß am Idealzentrum, ohne die Stellung zu spiegeln. Nach dem Tausch auf d4 hast du zwei Zentrumsbauern gegen einen und die halboffene c-Linie. Im Najdorf-Aufbau nimmt a6 den weißen Figuren das Feld b5 und bereitet e5 und b5 vor. Weiß bekommt dafür Entwicklungsvorsprung und greift oft am Königsflügel an.',
    plans: [
      'Die halboffene c-Linie nutzen: Turm nach c8, Dame nach c7, Druck auf c2 und den Springer c3.',
      'Am Damenflügel mit b5 und b4 vorrücken, um den Springer c3 zu vertreiben und so e4 zu schwächen.',
      'Das Feld d5 kontrollieren: Nach e5 ist d5 ein Loch, das du mit Le6, Sbd7–b6 und Sf6 überwachst. Gelingt dir der Vorstoß d5, stehst du meist gut.',
      'Bei entgegengesetzten Rochaden zählt Tempo: Dein Angriff mit b5–b4 muss so schnell laufen wie der weiße mit g4–g5.',
      'Im Endspiel hilft dir die bessere Bauernstruktur mit dem zusätzlichen Zentrumsbauern.',
    ],
    watch: [
      'Im Morra-Gambit nach 6.Lc4 nicht sofort Sf6 spielen: Es folgt e5, und der naheliegende Zug Sxe5 kostet nach Sxe5 dxe5 Lxf7+ die Dame. Erst e6, dann Sf6.',
      'Nach 2.Sf3 d6 3.c3 Sf6 4.Le2 nicht auf e4 schlagen: Da4+ gewinnt den Springer.',
      'Der Bauer d6 und das Feld d5 sind nach e5 deine empfindlichen Punkte. Tausche nicht leichtfertig die Figuren, die d5 decken.',
      'Rochiere nicht automatisch kurz, wenn Weiß lang rochiert und g4 gespielt hat, ohne dass dein Gegenspiel am Damenflügel läuft.',
    ],
    pgn: `
1. e4 {Weiß besetzt das Zentrum und möchte als Nächstes d4 spielen. Du kannst das Zentrum auch von der Seite bekämpfen.}
c5 {Der Bauer kontrolliert d4 von der Flanke. Spielt Weiß d4, tauschst du einen Flügelbauern gegen einen Zentrumsbauern.}
2. Nf3 {Weiß entwickelt sich und bereitet d4 vor. Bereite dich darauf vor, auf d4 zu tauschen.}
  (2. c3 {[Alapin-Variante] Weiß will mit d4 ein Bauernzentrum bauen und mit dem c-Bauern zurückschlagen. Der Nachteil: Der Springer b1 verliert sein Feld c3, und e4 ist ungedeckt.}
    Nf6 {Du greifst e4 an, das nicht bequem zu decken ist. Weiß muss vorrücken.}
      (2... d5 {Die Alternative: sofort im Zentrum zuschlagen. Deine Dame kann auf d5 nicht mit Sc3 vertrieben werden, weil der Bauer auf c3 steht.}
        3. exd5 {Weiß tauscht. Die Dame nimmt zurück und steht im Zentrum sicher.}
        Qxd5 {Die Dame steht zentral. Kein weißer Springer kann sie von c3 aus angreifen.}
        4. d4 {Weiß besetzt das Zentrum. Entwickle dich ruhig weiter.}
        Nf6 {Springer raus, die kurze Rochade rückt näher.}
        5. Nf3 {Weiß entwickelt sich. Öffne deinem Läufer f8 den Weg.}
        e6 {Solide: Der Läufer f8 kann heraus, und d5 bleibt unter Kontrolle.}
        6. Be2 {Weiß bereitet die Rochade vor. Entwickle den Damenspringer.}
        Nc6 {Der Springer drückt auf d4.}
        7. O-O {Weiß hat rochiert. Kläre jetzt das Zentrum.}
        cxd4 {Nach dem Tausch bekommt Weiß einen isolierten Bauern auf d4.}
        8. cxd4 {Der Isolani gibt Weiß Raum, bleibt aber eine dauerhafte Schwäche. Entwickle zu Ende.}
        Be7 {Der Läufer macht die Rochade frei. Später blockierst du den Bauern d4 auf d5.})
    3. e5 {Der Bauer vertreibt deinen Springer und gewinnt Raum. Der Springer hat aber ein schönes Feld im Zentrum.}
    Nd5 {Der Springer steht zentral und kann von keinem Bauern bequem vertrieben werden, ohne dass Weiß sich schwächt.}
    4. d4 {Weiß baut sein Zentrum. Tausche auf d4, damit das Zentrum angreifbar wird.}
    cxd4 {Du tauschst und nimmst dem Zentrum einen Stützbauern.}
    5. Nf3 {Weiß entwickelt erst und nimmt den Bauern später zurück. Entwickle ebenfalls.}
      (5. cxd4 {Weiß nimmt sofort zurück. Greife jetzt den vorgerückten Bauern e5 an.}
        d6 {Der Bauer fordert e5 heraus und öffnet den Läufer c8.}
        6. Nf3 {Weiß deckt e5. Erhöhe den Druck mit dem Springer.}
        Nc6 {Der Springer greift e5 und d4 an.})
    Nc6 {Der Springer entwickelt sich und deckt den Bauern d4.}
    6. cxd4 {Weiß hat ein Bauernzentrum auf d4 und e5. Greife die Spitze sofort an.}
    d6 {Der Bauer fordert e5 heraus und öffnet den Läufer c8.}
    7. Bc4 {Der Läufer greift deinen Springer d5 an. Zieh ihn mit Tempo weg.}
    Nb6 {Der Springer weicht aus und greift selbst den Läufer an.}
    8. Bb5 {Der Läufer fesselt den Springer c6 und nimmt Druck von e5. Du kannst den Bauern jetzt schlagen.}
    dxe5 {Du nimmst den Bauern. Weiß holt ihn mit dem Springer zurück.}
    9. Nxe5 {Der Springer greift c6 zum zweiten Mal an. Decke ihn.}
    Bd7 {Der Läufer deckt c6 und hebt die Fesselung auf. Die Stellung ist ausgeglichen.})
  (2. Nc3 {[Geschlossene Variante] Weiß verzichtet auf d4 und hält die Stellung geschlossen. Oft folgt g3 und ein langsamer Angriff am Königsflügel.}
    d6 {Flexibel: Du hältst dir alles offen. Spielt Weiß doch noch Sf3 und d4, landest du wieder im Najdorf-Aufbau.}
    3. g3 {Weiß stellt den Läufer nach g2, wo er d5 überwacht. Baue dich spiegelbildlich auf.}
      (3. f4 {[Grand-Prix-Angriff] Weiß will schnell am Königsflügel angreifen, oft mit f5. Ein Läufer auf g7 und der Bauer e6 bremsen das.}
        Nc6 {Der Springer kontrolliert d4 und e5.}
        4. Nf3 {Weiß entwickelt sich. Bring deinen Läufer auf die lange Diagonale.}
        g6 {Bereitet Lg7 vor. Der Läufer wird dort sehr stark.}
        5. Bc4 {Der Läufer zielt auf f7. Mit e6 kannst du seine Diagonale gleich verstellen.}
          (5. Bb5 {Weiß will auf c6 tauschen und dir einen Doppelbauern geben. Decke den Springer mit dem Läufer.}
            Bd7 {Nach einem Tausch auf c6 schlägst du mit dem Läufer zurück und behältst gesunde Bauern.}
            6. O-O {Weiß rochiert. Entwickle den Königsläufer.}
            Bg7 {Der Läufer beherrscht die lange Diagonale.}
            7. d3 {Weiß öffnet den Läufer c1. Frage jetzt den Läufer b5.}
            a6 {Der Läufer muss tauschen oder zurück.}
            8. Bxc6 {Weiß tauscht. Du nimmst mit dem Läufer zurück.}
            Bxc6 {Du hast das Läuferpaar und eine gesunde Struktur.})
        Bg7 {Der Läufer kontrolliert d4 und e5.}
        6. O-O {Weiß rochiert und plant f5. Stell dem Läufer c4 einen Bauern in den Weg.}
        e6 {Der Bauer nimmt dem Läufer c4 die Sicht auf f7 und bremst f5.}
        7. d3 {Weiß öffnet den Läufer c1. Entwickle den Königsspringer so, dass er f5 kontrolliert.}
        Nge7 {Der Springer deckt f5 und verstellt den Läufer g7 nicht.}
        8. Qe1 {Die Dame will nach h4 zum Angriff. Bring den König in Sicherheit, deine Figuren decken ihn gut.}
        O-O {Der König steht sicher. Im Zentrum kannst du mit d5 oder Sd4 gegenhalten.})
      (3. Nf3 {Weiß wechselt doch zum offenen Sizilianer und will d4 spielen. Entwickle den Springer.}
        Nf6 {Der Springer greift e4 an.}
        4. d4 {Weiß öffnet das Zentrum. Tausche.}
        cxd4 {Flügelbauer gegen Zentrumsbauer.}
        5. Nxd4 {Dieselbe Stellung wie im offenen Sizilianer. Jetzt kommt dein Najdorf-Zug.}
        a6 {Nimmt den weißen Figuren das Feld b5 und bereitet e5 und b5 vor.})
    Nc6 {Der Springer kontrolliert d4, das wichtigste Feld in geschlossenen Stellungen.}
    4. Bg2 {Der Läufer überwacht d5 und e4. Stell deinen Läufer auf die Gegendiagonale.}
    g6 {Bereitet Lg7 vor.}
    5. d3 {Weiß sichert e4 und öffnet den Läufer c1. Entwickle weiter.}
    Bg7 {Der Läufer beherrscht die lange Diagonale und verstärkt deinen Zugriff auf d4.}
    6. f4 {Weiß gewinnt Raum am Königsflügel und will später f5 spielen. Baue dich dagegen kompakt auf.}
      (6. Be3 {Weiß plant Dd2 und Lh6, um deinen starken Läufer abzutauschen. Nimm das Feld d4 fest in die Hand.}
        e5 {Der Bauer sichert d4 für deinen Springer.}
        7. Qd2 {Dame und Läufer zielen auf h6. Entwickle den Königsspringer.}
        Nge7 {Der Springer verstellt weder den Läufer g7 noch den f-Bauern.}
        8. Bh6 {Weiß will die Läufer tauschen. Du kannst einfach rochieren.}
        O-O {Schlägt Weiß auf g7, nimmt dein König zurück und steht dort sicher.})
    e6 {Der Bauer bremst f5 und macht e7 für den Springer frei.}
    7. Nf3 {Weiß entwickelt den Königsspringer. Entwickle deinen nach e7.}
    Nge7 {Auf e7 kontrolliert der Springer f5 und d5.}
    8. O-O {Weiß rochiert. Tu das Gleiche.}
    O-O {Beide Seiten sind fertig entwickelt.}
    9. Be3 {Der Läufer zielt auf c5 und bereitet d4 vor. Besetze den Vorposten.}
    Nd4 {Der Springer steht auf d4 sehr stark. Als Nächstes spielst du am Damenflügel mit Tb8 und b5.})
  (2. d4 {[Morra-Gambit] Weiß opfert einen Bauern für schnelle Entwicklung. Du kannst annehmen, musst dann aber die richtige Zugfolge kennen.}
    cxd4 {Du nimmst den Zentrumsbauern.}
    3. c3 {Weiß bietet den Bauern endgültig an. Nimm ihn und baue dich solide auf.}
      (3. Nf3 {Weiß will den Bauern mit dem Springer zurücknehmen. Das führt in den offenen Sizilianer.}
        d6 {Du bist wieder in der Hauptvariante.})
    dxc3 {Ein Bauer mehr. Weiß bekommt dafür offene Linien und schnelle Entwicklung.}
    4. Nxc3 {Weiß hat Entwicklungsvorsprung. Entwickle dich sorgfältig und achte auf e5-Vorstöße.}
    Nc6 {Der Springer kontrolliert e5 und d4.}
    5. Nf3 {Weiß entwickelt sich weiter. Sichere das Feld e5.}
    d6 {Der Bauer verhindert e5 und öffnet den Läufer c8.}
    6. Bc4 {Der Läufer zielt auf f7. Spiel jetzt noch nicht Sf6, sonst kommt e5 und du musst sehr genau spielen.}
    e6 {Der Bauer nimmt dem Läufer c4 die Sicht auf f7. Erst danach entwickelst du den Springer.}
    7. O-O {Weiß rochiert und will De2 und Td1 spielen. Jetzt ist Zeit für den Springer.}
    Nf6 {Der Springer kann nun gefahrlos nach f6.}
    8. Qe2 {Die Dame macht d1 für den Turm frei und stützt e5. Bereite deine Rochade vor.}
    Be7 {Der Läufer deckt d6 mit und macht die Rochade frei.}
    9. Rd1 {Der Turm steht deiner Dame gegenüber, und e5 droht. Nimm diesem Vorstoß das Feld.}
    e5 {Du verhinderst e5 endgültig und gibst dem Läufer c8 Luft. Mit dem Mehrbauern stehst du gut.})
d6 {Der Bauer kontrolliert e5, sodass ein Springer auf f6 nicht mit e5 vertrieben werden kann, und öffnet den Läufer c8.}
3. d4 {Weiß öffnet das Zentrum, um seine Figuren schnell ins Spiel zu bringen. Diesen Tausch wolltest du.}
  (3. Bb5+ {[Moskauer Variante] Weiß entwickelt mit Schach und vermeidet die scharfen Hauptlinien. Blocke mit dem Läufer.}
    Bd7 {Du bietest den Läufertausch an. Das ist der einfachste Weg.}
    4. Bxd7+ {Weiß tauscht die Läufer. Nimm mit der Dame zurück, dann bleibt c6 für den Springer frei.}
    Qxd7 {Die Dame steht auf d7 gut, und der Springer kann nach c6.}
    5. c4 {Weiß baut mit c4 und e4 eine Klammer um d5. Entwickle dich und kontrolliere die schwarzen Felder.}
      (5. O-O {Weiß rochiert und will mit c3 und d4 ein Zentrum bauen. Entwickle den Springer.}
        Nc6 {Der Springer kontrolliert d4.}
        6. c3 {Weiß bereitet d4 vor. Greife e4 an.}
        Nf6 {Der Springer greift e4 an und zwingt Weiß zur Deckung.}
        7. Re1 {Weiß deckt e4. Bereite den Gegenstoß im Zentrum vor.}
        e6 {Der Bauer bereitet d5 vor und öffnet den Läufer f8.}
        8. d4 {Weiß hat sein Zentrum. Tausche und stoße dann selbst vor.}
        cxd4 {Du öffnest die c-Linie.}
        9. cxd4 {Weiß hat zwei Zentrumsbauern. Lege einen davon fest.}
        d5 {Der Bauer greift e4 an. Schiebt Weiß vorbei, entsteht eine französische Struktur ohne deinen schlechten Läufer.}
        10. e5 {Der Bauer greift deinen Springer an. Er hat ein starkes Feld.}
        Ne4 {Der Springer steht zentral. Du stehst mindestens gleich.})
    Nc6 {Der Springer kontrolliert d4 und e5.}
    6. Nc3 {Weiß verstärkt den Zugriff auf d5. Bring deinen Läufer auf die lange Diagonale.}
    g6 {Bereitet Lg7 vor. Die schwarzen Felder gehören dir, weil Weiß seinen weißfeldrigen Läufer getauscht und die Bauern auf Weiß gestellt hat.}
    7. d4 {Weiß öffnet das Zentrum. Tausche.}
    cxd4 {Du öffnest die c-Linie und die lange Diagonale.}
    8. Nxd4 {Der Springer steht zentral. Greife ihn mit dem Läufer an.}
    Bg7 {Der Läufer drückt auf d4 und b2.}
    9. Be3 {Weiß deckt den Springer d4. Entwickle deinen letzten Springer.}
    Nf6 {Der Springer greift e4 an.}
    10. f3 {Weiß sichert e4. Bring den König in Sicherheit.}
    O-O {Du bist fertig entwickelt. Später spielst du mit Tc8 und a6–b5 gegen den Bauern c4.})
  (3. c3 {Weiß bereitet d4 vor und will mit dem Bauern zurückschlagen. Greife e4 an, aber schlage dort nicht voreilig.}
    Nf6 {Der Springer greift e4 an.}
    4. Be2 {Weiß lässt e4 scheinbar hängen. Vorsicht: Nimmst du den Bauern, gewinnt Da4+ deinen Springer.}
    g6 {Du entwickelst ruhig weiter und stellst den Läufer auf die lange Diagonale.}
    5. O-O {Weiß rochiert. Der Bauer e4 ist weiterhin vergiftet.}
    Bg7 {Der Läufer steht bereit. Als Nächstes rochierst du.}
    6. Re1 {Jetzt ist e4 wirklich gedeckt. Bring deinen König in Sicherheit.}
    O-O {Fertig entwickelt. Danach folgen Sc6 und e5.})
cxd4 {Du tauschst den Flügelbauern gegen den Zentrumsbauern. Jetzt hast du zwei Zentrumsbauern gegen einen und die halboffene c-Linie.}
4. Nxd4 {Der Springer steht stark im Zentrum. Greife e4 an, damit Weiß nicht c4 spielen kann.}
  (4. Qxd4 {Weiß nimmt mit der Dame zurück. Du kannst sie mit Tempo angreifen.}
    Nc6 {Der Springer greift die Dame an.}
    5. Bb5 {Weiß fesselt den Springer, damit die Dame im Zentrum bleiben kann. Hebe die Fesselung auf.}
    Bd7 {Jetzt ist der Springer frei, und die Dame wird wieder bedroht.}
    6. Bxc6 {Weiß tauscht, um die Dame auf d4 zu halten. Nimm mit dem Läufer zurück.}
    Bxc6 {Du hast das Läuferpaar. Der Läufer c6 drückt auf e4.}
    7. Nc3 {Weiß deckt e4. Entwickle den Springer.}
    Nf6 {Noch ein Angreifer gegen e4.}
    8. Bg5 {Weiß greift den Springer f6 an und droht, mit Lxf6 deine Bauern zu verdoppeln. Entwickle den Königsflügel.}
    e6 {Der Bauer öffnet den Läufer f8.}
    9. O-O-O {Weiß rochiert lang und drückt auf d6. Löse die Fesselung auf und decke d6.}
    Be7 {Der Läufer deckt d6 und hebt die Fesselung auf. Danach rochierst du kurz.})
Nf6 {Der Springer greift e4 an. Deckt Weiß mit Sc3, kann der c-Bauer nicht mehr nach c4.}
5. Nc3 {Weiß deckt e4 und entwickelt sich. Jetzt wählst du deinen Aufbau.}
  (5. f3 {Weiß deckt e4 mit dem Bauern und will c4 spielen. Stoße sofort im Zentrum vor.}
    e5 {Der Bauer vertreibt den Springer und nutzt, dass f3 die weiße Entwicklung verzögert.}
    6. Nb3 {Der Springer zieht sich zurück. Entwickle den Läufer.}
    Be6 {Der Läufer überwacht d5 und c4.}
    7. c4 {Weiß klammert d5. Entwickle dich weiter.}
    Nbd7 {Der Springer kann nach b6 oder c5 weiterziehen.}
    8. Be3 {Weiß entwickelt sich. Bereite die Rochade vor.}
    Be7 {Der Läufer macht die Rochade frei. Später spielst du mit a5–a4 gegen den Springer b3.})
a6 {[Najdorf-Variante] Der Bauer nimmt Springern und Läufer das Feld b5. So kannst du e5 spielen, ohne dass ein Springer nach b5 springt, und später b5 folgen lassen.}
6. Be2 {Weiß entwickelt sich ruhig und will kurz rochieren. Jetzt kannst du im Zentrum Raum gewinnen.}
  (6. Be3 {[Englischer Angriff] Weiß plant f3, Dd2, lange Rochade und einen Bauernsturm mit g4. Du brauchst schnelles Gegenspiel am Damenflügel.}
    e5 {Der Bauer vertreibt den Springer und gewinnt Raum im Zentrum.}
    7. Nb3 {Der Springer zieht sich zurück. Entwickle den Läufer auf sein bestes Feld.}
      (7. Nf3 {Der Springer geht nach f3 und Weiß spielt ruhiger. Entwickle den Königsflügel.}
        Be7 {Der Läufer macht die Rochade frei.}
        8. Bc4 {Der Läufer kontrolliert d5 und zielt auf f7. Rochiere.}
        O-O {König in Sicherheit.}
        9. O-O {Auch Weiß rochiert kurz. Fordere den Läufer c4 heraus.}
        Be6 {Du bietest den Läufertausch an und kämpfst um d5.})
    Be6 {Der Läufer überwacht d5 und stützt später den Vorstoß d5.}
    8. f3 {Weiß sichert e4 und bereitet g4 vor. Entwickle weiter.}
    Be7 {Der Läufer macht die Rochade frei.}
    9. Qd2 {Weiß bereitet die lange Rochade vor. Bring deinen König in Sicherheit.}
    O-O {Dein König steht kurz, der weiße bald lang. Jetzt zählt jedes Tempo.}
    10. O-O-O {Entgegengesetzte Rochaden: Weiß stürmt am Königsflügel, du am Damenflügel. Entwickle den letzten Springer.}
    Nbd7 {Der Springer deckt f6 und kann nach b6 gehen.}
    11. g4 {Weiß beginnt den Bauernsturm und will mit g5 deinen Springer vertreiben. Starte sofort deinen eigenen Angriff.}
    b5 {Dein Bauer rückt vor und droht b4 gegen den Springer c3.}
    12. g5 {Der Bauer greift deinen Springer f6 an. Greife zuerst selbst eine Figur an.}
    b4 {Dein Bauer greift den Springer c3 an. Schlägt Weiß auf f6, schlägst du auf c3.}
    13. Ne2 {Der Springer weicht aus. Jetzt muss dein Springer f6 ziehen.}
    Ne8 {Der Springer steht sicher und kann später über c7 wieder ins Spiel kommen. Dein Angriff läuft mit a5–a4 weiter.})
  (6. Bg5 {Die schärfste Antwort: Weiß fesselt deinen Springer und plant f4, Df3 und die lange Rochade. Spiele jetzt nicht e5, weil d5 danach zu schwach wäre.}
    e6 {Der Bauer kontrolliert d5 und macht dem Läufer f8 den Weg nach e7 frei.}
    7. f4 {Weiß droht e5 mit Angriff auf den gefesselten Springer. Hebe die Fesselung auf.}
    Be7 {Der Läufer hebt die Fesselung auf. e5 ist nun nicht mehr gefährlich.}
    8. Qf3 {Die Dame stützt e5 und macht die lange Rochade frei. Stell deine Dame auf die c-Linie.}
    Qc7 {Die Dame kontrolliert e5 und steht auf der halboffenen c-Linie.}
    9. O-O-O {Weiß hat lang rochiert und wird am Königsflügel angreifen. Entwickle den Springer.}
    Nbd7 {Der Springer deckt f6 zusätzlich und stützt e5.}
    10. g4 {Weiß will mit g5 deinen Springer vertreiben. Gehe am Damenflügel vor.}
    b5 {Du gewinnst Raum, bereitest Lb7 vor und drohst b4.}
    11. Bxf6 {Weiß tauscht auf f6, um g5 mit Tempo zu spielen. Nimm mit dem Springer zurück.}
    Nxf6 {Der Springer steht wieder auf f6, und deine Bauernstruktur bleibt heil.}
    12. g5 {Der Bauer vertreibt deinen Springer. Zieh ihn zurück.}
    Nd7 {Von d7 aus kann der Springer nach c5 oder e5 gehen. Die Stellung ist sehr scharf, aber im Gleichgewicht.})
  (6. Bc4 {[Fischer-Sosin-Angriff] Der Läufer zielt auf f7 und e6. Stell ihm einen Bauern in den Weg.}
    e6 {Der Bauer verstellt dem Läufer die Diagonale.}
    7. Bb3 {Der Läufer zieht vorsorglich zurück, damit er nicht von b5 oder d5 mit Tempo getroffen wird. Gewinne Raum.}
    b5 {Der Bauer bereitet Lb7 vor und droht b4 gegen den Springer c3.}
    8. O-O {Weiß rochiert. Entwickle den Königsflügel.}
    Be7 {Der Läufer macht die Rochade frei.}
    9. Qf3 {Die Dame droht e5 mit Angriff auf Springer und Turm a8. Decke die lange Diagonale.}
    Qc7 {Die Dame nimmt e5 die Kraft, weil du darauf Lb7 antworten kannst.}
    10. Qg3 {Die Dame zielt auf g7. Rochiere trotzdem, g7 ist gedeckt.}
    O-O {Der König deckt g7.}
    11. Bh6 {Weiß droht Matt auf g7. Decke das Feld mit dem Springer.}
    Ne8 {Der Springer deckt g7. Danach spielst du Ld7 und Sc6 und stehst fest.})
  (6. f4 {Weiß gewinnt Raum und droht e5. Stelle selbst einen Bauern nach e5.}
    e5 {Der Bauer vertreibt den Springer und stoppt e5.}
    7. Nf3 {Der Springer greift e5 an. Decke den Bauern.}
    Nbd7 {Der Springer deckt e5 und hält dem Läufer c8 die Diagonale noch offen.}
    8. a4 {Weiß verhindert b5. Entwickle dich weiter.}
    Be7 {Der Läufer macht die Rochade frei.}
    9. Bd3 {Der Läufer deckt e4. Rochiere.}
    O-O {König in Sicherheit. Später kommt der Springer nach c5.})
  (6. h3 {Weiß bereitet g4 vor, um am Königsflügel Raum zu gewinnen. Spiele im Zentrum.}
    e5 {Der Bauer vertreibt den Springer.}
    7. Nde2 {Der Springer will über g3 nach f5 oder h5. Bremse zuerst g4.}
    h5 {Der Bauer verhindert g4 und nimmt dem Springer das Feld g3 fast ganz weg, weil h4 folgen kann.}
    8. g3 {Weiß entwickelt den Läufer nach g2. Entwickle deinen Läufer.}
    Be6 {Der Läufer überwacht d5.}
    9. Bg2 {Der Läufer verstärkt den Zugriff auf d5. Entwickle den Springer.}
    Nbd7 {Der Springer kann nach b6 gehen und um d5 mitkämpfen.})
  (6. g3 {Weiß stellt den Läufer nach g2 und spielt positionell um d5. Gewinne Raum.}
    e5 {Der Bauer vertreibt den Springer.}
    7. Nde2 {Der Springer zieht sich zurück und deckt c3. Entwickle den Königsflügel.}
    Be7 {Der Läufer macht die Rochade frei.}
    8. Bg2 {Der Läufer überwacht d5. Rochiere.}
    O-O {König in Sicherheit.}
    9. O-O {Auch Weiß hat rochiert. Gewinne Raum am Damenflügel.}
    b5 {Der Bauer bereitet Lb7 vor, und b4 kann den Springer c3 vertreiben.})
e5 {Der typische Najdorf-Zug: Du vertreibst den Springer und gewinnst Raum. Das Loch auf d5 deckst du mit Figuren.}
  (6... e6 {[Scheveninger Aufbau] Die Alternative: Der Bauer bleibt auf e6 und kontrolliert d5 und f5. Die Stellung ist enger, hat aber kein Loch auf d5.}
    7. O-O {Weiß rochiert. Entwickle den Königsflügel.}
    Be7 {Der Läufer macht die Rochade frei.}
    8. f4 {Weiß gewinnt Raum und denkt an e5 oder f5. Bring den König in Sicherheit.}
    O-O {König in Sicherheit.}
    9. Be3 {Weiß entwickelt seine letzte Leichtfigur, den Läufer. Entwickle deinen Damenspringer.}
    Nc6 {Der Springer drückt auf d4. Danach folgen Dc7 und Ld7.})
7. Nb3 {Der Springer weicht aus und lässt f3 für den Läufer frei. Entwickle deinen Königsflügel.}
Be7 {Der Läufer deckt d6 und macht die Rochade frei.}
8. O-O {Weiß rochiert kurz, die Partie wird positionell. Rochiere ebenfalls.}
O-O {Beide Könige stehen sicher. Jetzt geht es um das Feld d5.}
9. Be3 {Der Läufer entwickelt sich und zielt auf b6. Entwickle deinen Läufer zum Kampf um d5.}
Be6 {Der Läufer überwacht d5 und c4.}
10. Qd2 {Die Dame verbindet die Türme. Entwickle den letzten Springer.}
  (10. Nd5 {Der Springer besetzt das Loch auf d5. Entwickle dich und tausche ihn dann ab.}
    Nbd7 {Der Springer deckt f6 und b6.}
    11. Qd3 {Die Dame stützt den Springer d5. Beseitige ihn jetzt.}
    Bxd5 {Du tauschst den starken Springer ab. Das Loch auf d5 wird von einem Bauern verstopft.}
    12. exd5 {Weiß hat einen Bauern auf d5 und Bauernmehrheit am Damenflügel. Du bekommst dafür freie Bahn für e- und f-Bauer.}
    Rc8 {Der Turm besetzt die halboffene c-Linie. Die Stellung ist ausgeglichen.})
Nbd7 {Der Springer lässt die c-Linie frei und kann nach b6 gehen.}
11. a4 {Weiß verhindert b5 und will mit a5 Raum gewinnen. Besetze die c-Linie.}
Rc8 {Der Turm steht auf der halboffenen Linie und drückt auf c2.}
12. a5 {Der Bauer nimmt deinem Springer das Feld b6 und legt deinen Damenflügel fest. Verstärke die c-Linie.}
Qc7 {Dame und Turm stehen auf der c-Linie. Als Nächstes kommt Tfd8, und irgendwann der Befreiungszug d5.}
`,
  });

  // ------------------------------------------------------------------
  O.push({
    id: 'franzoesisch',
    name: 'Französische Verteidigung',
    side: 'b',
    eco: 'C00–C19',
    level: 2,
    tags: ['Halboffen', 'Bauernketten', 'Gegenstoß c5'],
    summary: 'Du baust mit e6 und d5 eine feste Bauernkette und greifst das weiße Zentrum mit c5 und f6 an.',
    idea: 'Mit 1…e6 bereitest du d5 vor und forderst den Bauern e4 heraus. Schiebt Weiß nach e5 vorbei, entsteht eine Bauernkette. Du greifst ihre Basis d4 mit c5, Sc6 und Db6 an und später die Spitze mit f6. Der Preis ist der Läufer c8, der hinter den eigenen Bauern steht. Geduld und genaues Spiel gegen das Zentrum zahlen sich aus.',
    plans: [
      'Die Basis der Bauernkette angreifen: c5, Sc6, Db6 und Sh6–f5 oder Sge7–f5 gegen den Bauern d4.',
      'Die Spitze der Kette mit f6 untergraben, sobald der König sicher steht. Nach exf6 werden f-Linie und Zentrum zu deinem Spielfeld.',
      'Den schlechten Läufer c8 aktivieren oder tauschen: über d7 nach b5, oder nach b6 und La6.',
      'Am Damenflügel Raum nehmen mit a6 und b5, vor allem wenn Weiß lang rochiert hat.',
      'In der Abtauschvariante schnell entwickeln und die Symmetrie brechen, zum Beispiel mit entgegengesetzter Läuferaufstellung.',
    ],
    watch: [
      'In der Vorstoßvariante nach 6.Ld3 cxd4 7.cxd4 nicht sofort auf d4 schlagen: Nach Sxd4 Sxd4 Dxd4 gewinnt Lb5+ die Dame. Erst Ld7.',
      'Der Punkt h7 ist nach der kurzen Rochade oft nur vom König gedeckt, weil der Springer von f6 vertrieben wurde. Achte auf das Läuferopfer Lxh7+.',
      'Mit der Dame auf b6 nicht leichtfertig den Bauern b2 nehmen, wenn deine Entwicklung zurückliegt.',
    ],
    pgn: `
1. e4 {Weiß besetzt das Zentrum. Du bereitest diesmal erst einen Gegenstoß vor, statt sofort einen Bauern entgegenzustellen.}
e6 {Der Bauer bereitet d5 vor. Der Nachteil: Der Läufer c8 ist erst einmal eingesperrt.}
2. d4 {Weiß nimmt sich das Idealzentrum. Greife es sofort an.}
  (2. d3 {[Königsindischer Angriff] Weiß baut sich zurückhaltend mit Sd2, Sgf3, g3 und Lg2 auf und greift später am Königsflügel an. Nimm dir das Zentrum.}
    d5 {Du besetzt das Zentrum.}
    3. Nd2 {Der Springer deckt e4, ohne dass nach einem Tausch auf e4 die Damen getauscht werden. Entwickle dich.}
    Nf6 {Der Springer greift e4 an.}
    4. Ngf3 {Weiß entwickelt sich. Gewinne Raum am Damenflügel.}
    c5 {Der Bauer kontrolliert d4.}
    5. g3 {Weiß stellt den Läufer nach g2. Entwickle den Damenspringer.}
    Nc6 {Der Springer verstärkt deinen Zugriff auf d4 und e5.}
    6. Bg2 {Der Läufer steht auf der langen Diagonale. Entwickle den Königsflügel.}
    Be7 {Der Läufer macht die Rochade frei.}
    7. O-O {Weiß rochiert. Tu das Gleiche.}
    O-O {König in Sicherheit.}
    8. Re1 {Der Turm bereitet e5 vor. Dein Spiel liegt am Damenflügel.}
    b5 {Du gewinnst Raum am Damenflügel und spielst dort mit a5 und b4 weiter.}
    9. e5 {Der Bauer vertreibt deinen Springer und gewinnt Raum am Königsflügel. Zieh den Springer zurück.}
    Nd7 {Der Springer drückt von d7 auf e5. Du spielst am Damenflügel, Weiß am Königsflügel.})
d5 {Du greifst e4 an. Weiß muss sich entscheiden: vorrücken, tauschen oder decken.}
3. Nc3 {Weiß deckt e4 mit einer Entwicklungsfigur. Die Spannung im Zentrum bleibt, erhöhe den Druck auf e4.}
  (3. e5 {[Vorstoßvariante] Weiß gewinnt Raum und schließt das Zentrum. Die Bauernkette d4–e5 greifst du an ihrer Basis an.}
    c5 {Der Bauer greift d4 an. Das ist dein wichtigster Hebel im Franzosen.}
    4. c3 {Weiß stützt d4. Erhöhe den Druck mit Figuren.}
    Nc6 {Der Springer greift d4 an.}
    5. Nf3 {Weiß deckt d4 ein weiteres Mal. Bring auch die Dame in Stellung.}
    Qb6 {Die Dame drückt auf d4 und b2. Der Läufer c1 ist dadurch an b2 gebunden.}
    6. a3 {Weiß bereitet b4 vor, um am Damenflügel Raum zu gewinnen und c5 zu vertreiben. Bring den Königsspringer in Richtung f5.}
      (6. Be2 {Weiß entwickelt sich ruhig und will rochieren. Tausche auf d4 und führe den Springer nach f5.}
        cxd4 {Du öffnest die c-Linie und legst d4 als Ziel fest.}
        7. cxd4 {Der Bauer d4 hat jetzt keinen Bauernschutz mehr. Führe den dritten Angreifer heran.}
        Nh6 {Der Springer geht über h6 nach f5. Der Bauer b2 hängt, falls Weiß auf h6 schlägt.}
        8. Nc3 {Weiß entwickelt sich und überlässt dir f5. Setz den Springer dorthin.}
        Nf5 {Drei Figuren greifen d4 an.}
        9. Na4 {Der Springer greift deine Dame an. Weiche mit Schach aus.}
        Qa5+ {Das Schach bringt die weißen Figuren durcheinander.}
        10. Bd2 {Weiß blockt mit dem Läufer und greift deine Dame an. Stell deinen Läufer dazwischen.}
        Bb4 {Der Läufer deckt die Dame und bietet den Tausch der schwarzfeldrigen Läufer an.}
        11. Bc3 {Weiß deckt d4 und hält die Spannung. Greife den Springer a4 an.}
        b5 {Der Bauer greift den Springer a4 an, der am Rand wenig gute Felder hat.}
        12. a3 {Weiß greift deinen Läufer an, statt den Springer zu ziehen. Tausche auf c3.}
        Bxc3+ {Du tauschst mit Schach.}
        13. Nxc3 {Der Springer ist gerettet. Stoße weiter vor.}
        b4 {Der Bauer greift den Springer erneut an.}
        14. axb4 {Weiß tauscht und öffnet die a-Linie gegen deine Dame. Nimm den Bauern zurück.}
        Qxb4 {Die Dame drückt auf b2 und d4. Du hast aktives Spiel.})
      (6. Bd3 {Weiß entwickelt den Läufer aktiv und ist bereit, den Bauern d4 zu opfern. Tausche erst und nimm den Bauern nicht sofort.}
        cxd4 {Du öffnest die c-Linie.}
        7. cxd4 {Der Bauer d4 sieht ungedeckt aus. Vorsicht: Schlägst du jetzt, gewinnt Lb5+ nach dem Tausch deine Dame.}
        Bd7 {Der Läufer nimmt Lb5+ die Kraft. Jetzt droht Sxd4 wirklich.}
        8. O-O {Weiß opfert den Bauern für Entwicklung. Du kannst ihn nehmen.}
        Nxd4 {Du nimmst den Bauern.}
        9. Nxd4 {Weiß tauscht die Springer. Nimm mit der Dame zurück.}
        Qxd4 {Ein Bauer mehr. Weiß bekommt Entwicklungsvorsprung, spiele jetzt vorsichtig.}
        10. Nc3 {Der Springer droht nach b5 zu gehen. Nimm ihm dieses Feld.}
        a6 {Der Bauer verhindert Sb5. Den zweiten Bauern auf e5 solltest du nicht auch noch nehmen.})
    Nh6 {Der Springer geht über h6 nach f5, von wo er d4 angreift.}
    7. b4 {Weiß gewinnt Raum und greift c5 an. Tausche auf d4.}
    cxd4 {Du öffnest die c-Linie.}
    8. cxd4 {Der Bauer d4 hat nun keinen Bauernschutz mehr. Führe den Springer heran.}
    Nf5 {Der Springer greift d4 zum dritten Mal an. Weiß muss decken.}
    9. Bb2 {Der Läufer deckt d4, steht dort aber passiv. Entwickle deinen Läufer.}
    Bd7 {Der Läufer macht c8 für den Turm frei. Danach folgen Le7 und die Rochade.})
  (3. exd5 {[Abtauschvariante] Weiß löst die Spannung auf. Die Stellung wird symmetrisch, und dein Läufer c8 ist frei.}
    exd5 {Der Läufer c8 hat jetzt freie Bahn. Die Stellung ist ausgeglichen.}
    4. Nf3 {Weiß entwickelt sich. Tu das Gleiche.}
      (4. Bd3 {Der Läufer nimmt deinem Läufer das Feld f5. Entwickle den Damenspringer aktiv.}
        Nc6 {Der Springer greift d4 an und kann nach b4 springen.}
        5. c3 {Weiß deckt d4 und nimmt dir b4. Entwickle den Läufer.}
        Bd6 {Der Läufer steht aktiv.}
        6. Nf3 {Weiß entwickelt sich. Stell deinen Springer nach e7, um die Symmetrie zu brechen.}
        Nge7 {Von e7 aus stützt der Springer Lf5 und kann nach g6 gehen.}
        7. O-O {Weiß rochiert. Fessele den Springer f3.}
        Bg4 {Der Läufer fesselt den Springer. Du kannst später lang rochieren und am Königsflügel angreifen.})
      (4. c4 {Weiß greift d5 an und nimmt einen isolierten Bauern in Kauf. Entwickle dich.}
        Nf6 {Der Springer deckt d5.}
        5. Nc3 {Weiß erhöht den Druck auf d5. Fessele den Springer.}
        Bb4 {Der Läufer fesselt den Springer c3 und nimmt Druck von d5.}
        6. Nf3 {Weiß entwickelt sich. Rochiere.}
        O-O {König in Sicherheit. Auf der e-Linie kann dein Turm bald unangenehm werden.})
    Nf6 {Der Springer entwickelt sich.}
    5. Bd3 {Der Läufer steht aktiv. Stell deinen ebenso auf.}
    Bd6 {Der Läufer steht aktiv und macht die Rochade frei.}
    6. O-O {Weiß rochiert. Tu das Gleiche.}
    O-O {König in Sicherheit.}
    7. Bg5 {Weiß fesselt deinen Springer f6. Du kannst genauso antworten.}
    Bg4 {Du fesselst den Springer f3. Die Stellung bleibt im Gleichgewicht.}
    8. Nbd2 {Der Springer deckt f3. Entwickle auch deinen.}
    Nbd7 {Der Springer deckt f6.}
    9. c3 {Weiß sichert d4. Sichere d5.}
    c6 {Der Bauer deckt d5 und gibt der Dame das Feld c7. Die Stellung ist ausgeglichen.})
  (3. Nd2 {[Tarrasch-Variante] Der Springer deckt e4, ohne sich einer Fesselung durch Lb4 auszusetzen. Dafür steht er dem Läufer c1 im Weg, und d4 ist weniger gedeckt.}
    c5 {Du greifst d4 sofort an. Das ist die beste Antwort, weil der Springer auf d2 d4 nicht stützt.}
    4. exd5 {Weiß tauscht im Zentrum. Du kannst mit der Dame zurücknehmen, weil kein Springer nach c3 kann.}
      (4. Ngf3 {Weiß entwickelt sich und hält die Spannung. Tausche auf d4.}
        cxd4 {Du nimmst den Zentrumsbauern.}
        5. exd5 {Weiß tauscht im Zentrum. Nimm mit der Dame zurück.}
        Qxd5 {Die Dame steht zentral und deckt d4.}
        6. Bc4 {Der Läufer greift deine Dame an. Zieh sie auf ein sicheres Feld.}
        Qd6 {Die Dame deckt d4 weiter und steht sicher.})
    Qxd5 {Die Dame steht zentral. Du vermeidest so einen isolierten Bauern.}
    5. Ngf3 {Weiß entwickelt sich und will den Bauern d4 später zurückholen. Tausche auf d4.}
    cxd4 {Du nimmst den Bauern. Weiß braucht einige Züge, um ihn zurückzugewinnen.}
    6. Bc4 {Der Läufer greift deine Dame an. Zieh sie zurück.}
    Qd6 {Von d6 aus deckt die Dame d4 und behindert deine Entwicklung nicht.}
    7. O-O {Weiß rochiert. Entwickle den Königsflügel.}
    Nf6 {Der Springer entwickelt sich.}
    8. Nb3 {Der Springer greift d4 an. Entwickle weiter, den Bauern kannst du nicht halten.}
    Nc6 {Der Springer deckt d4 noch einmal.}
    9. Nbxd4 {Weiß holt den Bauern zurück. Tausche die Springer.}
    Nxd4 {Der Tausch erleichtert deine Stellung.}
    10. Nxd4 {Der Springer steht zentral und zielt auf b5. Nimm ihm dieses Feld.}
    a6 {Der Bauer verhindert Sb5. Danach folgen Dc7, Ld6 und die Rochade.})
Nf6 {Der Springer greift e4 ein zweites Mal an. Weiß muss vorrücken, fesseln oder tauschen.}
  (3... dxe4 {[Rubinstein-Variante] Die einfachste Alternative: Du gibst das Zentrum auf und bekommst eine solide Stellung ohne Schwächen. Den Punkt d4 greifst du später mit c5 an.}
    4. Nxe4 {Der Springer steht zentral. Bereite Sgf6 vor, ohne einen Doppelbauern zu riskieren.}
    Nd7 {Der Springer stützt Sgf6. Nach einem Tausch auf f6 nimmst du mit dem Springer zurück.}
    5. Nf3 {Weiß entwickelt sich. Fordere den Springer e4 heraus.}
    Ngf6 {Du bietest den Springertausch an.}
    6. Nxf6+ {Weiß tauscht. Nimm mit dem Springer zurück.}
    Nxf6 {Deine Struktur bleibt heil.}
    7. Bd3 {Der Läufer zielt auf h7. Greife jetzt das Zentrum an.}
    c5 {Der Befreiungszug: Du tauschst den Bauern d4 ab.}
    8. dxc5 {Weiß tauscht. Du nimmst mit dem Läufer zurück und entwickelst dich dabei.}
    Bxc5 {Der Läufer steht aktiv.}
    9. O-O {Weiß rochiert. Tu das Gleiche.}
    O-O {Die Stellung ist solide. Der Läufer c8 kommt über b6 und Lb7 ins Spiel.})
4. e5 {[Steinitz-Variante] Der Bauer vertreibt deinen Springer und gewinnt Raum. Dafür steht das Zentrum fest und lässt sich angreifen.}
  (4. Bg5 {Weiß fesselt den Springer und droht e5. Hebe die Fesselung auf.}
    Be7 {[Klassische Variante] Der Läufer hebt die Fesselung auf.}
    5. e5 {Der Bauer vertreibt deinen Springer. Er geht nach d7 und unterstützt c5.}
    Nfd7 {Der Springer stützt c5 und f6. Die Läufer stehen sich gegenüber.}
    6. Bxe7 {Weiß tauscht die schwarzfeldrigen Läufer. Nimm mit der Dame zurück.}
    Qxe7 {Die Dame ist entwickelt. Der Tausch entlastet deine enge Stellung.}
    7. f4 {Weiß stützt e5 und baut eine breite Bauernfront. Bring den König in Sicherheit.}
    O-O {König in Sicherheit. Danach greifst du mit c5 an.}
    8. Nf3 {Weiß entwickelt sich und deckt d4. Greife das Zentrum an.}
    c5 {Der Bauer greift d4 an.}
    9. Qd2 {Weiß bereitet die lange Rochade vor. Entwickle den Springer.}
    Nc6 {Der Springer verstärkt den Druck auf d4. Später folgen a6 und b5 oder f6.})
  (4. exd5 {Weiß tauscht im Zentrum. Dein Läufer c8 wird frei.}
    exd5 {Symmetrische Struktur, freier Läufer.}
    5. Bg5 {Weiß fesselt deinen Springer. Hebe die Fesselung auf.}
    Be7 {Der Läufer hebt die Fesselung auf und macht die Rochade frei.}
    6. Bd3 {Der Läufer steht aktiv. Rochiere.}
    O-O {König in Sicherheit.}
    7. Nge2 {Der Springer will nach g3 oder f4. Besetze die offene Linie.}
    Re8 {Der Turm steht auf der offenen e-Linie. Die Stellung ist ausgeglichen.})
Nfd7 {Der Springer weicht nach d7 aus. Von dort stützt er c5 und später f6.}
5. f4 {Weiß stützt die Spitze e5 mit einem Bauern und gewinnt Raum am Königsflügel. Greife die Basis d4 an.}
  (5. Nf3 {Weiß deckt e5 mit dem Springer statt mit dem f-Bauern. Greife das Zentrum an.}
    c5 {Der Bauer greift d4 an.}
    6. dxc5 {Weiß gibt das Zentrum auf und will e5 mit Figuren halten. Entwickle dich, den Bauern holst du zurück.}
    Nc6 {Der Springer greift e5 an.}
    7. Bf4 {Weiß deckt e5. Nimm den Bauern c5 zurück.}
    Bxc5 {Der Läufer steht aktiv.}
    8. Bd3 {Der Läufer zielt auf h7. Greife die Spitze e5 an, bevor du rochierst.}
    f6 {Der Bauer beseitigt e5 und öffnet die f-Linie.}
    9. exf6 {Weiß tauscht. Nimm mit dem Springer zurück.}
    Nxf6 {Der Springer steht wieder auf f6 und deckt h7. Du hast freies Spiel und kannst rochieren.})
  (5. Nce2 {Der Springer macht c3 für den Bauern frei, damit d4 fest gestützt wird. Greife sofort an.}
    c5 {Der Bauer greift d4 an.}
    6. c3 {Weiß stützt d4. Erhöhe den Druck.}
    Nc6 {Der Springer greift d4 an.}
    7. f4 {Weiß stützt auch e5. Bring die Dame in Stellung.}
    Qb6 {Die Dame drückt auf d4 und b2.}
    8. Nf3 {Weiß deckt d4. Greife nun die Spitze der Kette an.}
    f6 {Der Bauer greift e5 an. Das Zentrum steht von zwei Seiten unter Druck.})
c5 {Der wichtigste Hebel: Du greifst d4 an.}
6. Nf3 {Weiß deckt d4. Bring weitere Figuren gegen d4 heran.}
Nc6 {Der Springer greift d4 an.}
7. Be3 {Der Läufer deckt d4 ein weiteres Mal. Kläre das Zentrum.}
cxd4 {Du öffnest die c-Linie und machst c5 für deinen Läufer frei.}
8. Nxd4 {Der Springer steht zentral. Entwickle deinen Läufer mit Druck auf ihn.}
Bc5 {Der Läufer drückt auf d4. Dein schwarzfeldriger Läufer ist deine beste Leichtfigur.}
9. Qd2 {Weiß deckt den Läufer e3 und bereitet die lange Rochade vor. Bring deinen König in Sicherheit.}
O-O {König in Sicherheit. Weiß rochiert wahrscheinlich auf die andere Seite.}
10. O-O-O {Entgegengesetzte Rochaden. Weiß greift am Königsflügel an, du am Damenflügel.}
a6 {Der Bauer bereitet b5 vor.}
11. h4 {Weiß beginnt den Bauernsturm. Vereinfache im Zentrum und stoße dann am Damenflügel vor.}
Nxd4 {Du tauschst den starken Springer ab.}
12. Bxd4 {Der Läufer steht jetzt deinem Läufer c5 gegenüber. Setze deinen Bauernsturm fort.}
b5 {Dein Angriff rollt. Als Nächstes kommt b4 gegen den Springer c3, oder du tauschst zuerst auf d4.}
`,
  });

  // ------------------------------------------------------------------
  O.push({
    id: 'caro-kann',
    name: 'Caro-Kann-Verteidigung',
    side: 'b',
    eco: 'B10–B19',
    level: 2,
    tags: ['Halboffen', 'Solide', 'Gute Bauernstruktur'],
    summary: 'Du stützt d5 mit c6 und bringst den Läufer vor e6 heraus. Solide, mit gesunder Bauernstruktur.',
    idea: 'Mit 1…c6 bereitest du d5 vor, ohne den Läufer c8 einzusperren. Der Läufer kommt nach f5 oder g4, erst danach spielst du e6. So entsteht eine feste Stellung ohne Schwächen. Du entwickelst dich etwas langsamer, hast dafür im Mittel- und Endspiel oft die bessere Struktur.',
    plans: [
      'Den Läufer c8 vor e6 nach f5 oder g4 entwickeln. Danach e6, Sd7 und Sgf6.',
      'In der klassischen Variante das Zentrum später mit c5 angreifen und über die d-Linie Figuren tauschen.',
      'In der Vorstoßvariante die Kette mit c5 an der Basis angreifen und den Springer über e7 nach f5 führen.',
      'In der Abtauschstruktur den Minoritätsangriff spielen: b5 und b4 gegen den Bauern c3.',
      'Gegen den Panow-Angriff den isolierten Bauern d4 blockieren und Leichtfiguren tauschen.',
    ],
    watch: [
      'In der Vorstoßvariante nach 4.h4 nicht e6 spielen: Mit g4, f3 und h5 wird dein Läufer gefangen. Antworte mit h5.',
      'In der klassischen Variante gehört der Läufer nach h4 mit h6 auf h7 gesichert. Sonst sperrt ihn h5 ein.',
      'Nimm im Panow-Angriff nicht voreilig auf c4. Das hilft der weißen Entwicklung.',
      'In der Fantasie-Variante nach 3.f3 dxe4 4.fxe4 e5 schlägt Weiß besser nicht auf e5: Dh4+ bringt dir Vorteil. Schlage aber selbst nicht auf d4, sondern entwickle mit Lg4.',
    ],
    pgn: `
1. e4 {Weiß besetzt das Zentrum. Du bereitest den Gegenstoß d5 vor, diesmal mit dem c-Bauern.}
c6 {Der Bauer stützt d5. Anders als bei e6 bleibt die Diagonale deines Läufers c8 offen.}
2. d4 {Weiß nimmt das Idealzentrum ein. Fordere e4 heraus.}
  (2. Nc3 {Weiß entwickelt zuerst die Springer und verzichtet vorerst auf d4. Dein Plan bleibt gleich.}
    d5 {Du besetzt das Zentrum.}
    3. Nf3 {[Zweispringervariante] Weiß hat beide Springer entwickelt. Dein Läufer kann nach g4.}
    Bg4 {Der Läufer fesselt den Springer f3.}
    4. h3 {Weiß fragt den Läufer. Tausche ihn ab. Auf h5 würde er nach exd5 und g4 in Schwierigkeiten kommen.}
    Bxf3 {Du gibst den Läufer und bekommst dafür eine feste Bauernstellung auf den weißen Feldern.}
    5. Qxf3 {Weiß hat das Läuferpaar. Stütze dein Zentrum.}
    e6 {Der Bauer stützt d5 und öffnet den Läufer f8. Deine Bauern stehen auf Weiß und ersetzen den getauschten Läufer.}
    6. d3 {Weiß hält die Stellung geschlossen. Entwickle dich.}
    Nf6 {Der Springer entwickelt sich.}
    7. Bd2 {Weiß bereitet die lange Rochade vor. Entwickle den zweiten Springer.}
    Nbd7 {Der Springer stützt e5 und c5. Die Stellung ist solide.})
  (2. c4 {Weiß greift d5 an, bevor du dort stehst. Spiel den Zug trotzdem.}
    d5 {Du besetzt das Zentrum.}
    3. exd5 {Weiß tauscht. Nimm mit dem c-Bauern zurück.}
    cxd5 {Dein Bauer steht im Zentrum.}
    4. cxd5 {Weiß gewinnt vorübergehend einen Bauern. Schlage nicht mit der Dame, sondern hol ihn mit dem Springer.}
      (4. d4 {Weiß geht in den Panow-Angriff über. Entwickle den Springer.}
        Nf6 {Der Springer deckt d5.})
    Nf6 {Der Springer greift d5 an. Die Dame würde auf d5 mit Sc3 Tempo verlieren.}
    5. Nc3 {Weiß deckt d5 und entwickelt sich. Nimm den Bauern zurück.}
    Nxd5 {Das Material ist ausgeglichen. Der Springer steht zentral.}
    6. Nf3 {Weiß entwickelt sich. Tu das Gleiche.}
    Nc6 {Der Springer kontrolliert d4 und e5.}
    7. Bb5 {Der Läufer fesselt den Springer c6. Stütze dein Zentrum.}
    e6 {Der Bauer stützt d5 und öffnet den Läufer f8.}
    8. O-O {Weiß rochiert. Bereite deine Rochade vor.}
    Be7 {Der Läufer macht die Rochade frei.})
d5 {Du greifst e4 an. Weiß muss decken, tauschen oder vorrücken.}
3. Nc3 {Weiß deckt e4 mit dem Springer. Jetzt tauschst du im Zentrum und entwickelst den Läufer mit Tempo.}
  (3. Nd2 {Weiß deckt e4 mit dem anderen Springer. Für dich ändert sich nichts.}
    dxe4 {Du tauschst im Zentrum.}
    4. Nxe4 {Der Springer steht zentral. Entwickle den Läufer mit Angriff auf ihn.}
    Bf5 {Der Läufer greift den Springer an. Dieselbe Stellung wie in der Hauptvariante.})
  (3. e5 {[Vorstoßvariante] Weiß gewinnt Raum und schließt das Zentrum. Dein Läufer muss jetzt heraus, bevor du e6 spielst.}
    Bf5 {Der Läufer steht außerhalb der Bauernkette. Danach folgt e6.}
    4. Nf3 {Weiß entwickelt sich ruhig. Stütze dein Zentrum.}
      (4. Nc3 {Weiß plant g4, um deinen Läufer zu jagen. Öffne ihm einen Rückzug.}
        e6 {Der Bauer stützt d5 und öffnet den Läufer f8.}
        5. g4 {Der Bauer greift den Läufer an. Zieh ihn zurück.}
        Bg6 {Der Läufer bleibt auf der Diagonale.}
        6. Nge2 {Der Springer will nach f4, um den Läufer zu bedrängen. Greife im Zentrum an.}
        c5 {Der Bauer greift d4 an. Gegen einen Flügelangriff hilft Gegenspiel im Zentrum.}
        7. h4 {Weiß droht h5 mit Läuferfang. Halte den Bauern auf.}
        h5 {Der Bauer stoppt h5 und greift g4 an.}
        8. Nf4 {Der Springer greift Läufer und h5 an. Rette den Läufer.}
        Bh7 {Der Läufer steht sicher. Den Bauern h5 gibst du für Entwicklung her.}
        9. Nxh5 {Weiß hat einen Bauern gewonnen, aber seine Stellung ist zerrissen. Erhöhe den Druck im Zentrum.}
        Nc6 {Der Springer greift d4 an. Der weiße König findet schwer einen sicheren Platz.})
      (4. h4 {Weiß droht g4 und h5, um den Läufer zu fangen. Spiel jetzt nicht e6, sondern gib dem Läufer Luft.}
        h5 {Der Bauer stoppt g4 und sichert dem Läufer das Feld g4 oder h7.}
        5. c4 {Weiß greift d5 an. Stütze den Bauern.}
        e6 {Der Bauer stützt d5. Der Läufer ist jetzt nicht mehr in Gefahr.}
        6. Nc3 {Weiß erhöht den Druck auf d5. Entwickle dich.}
        Nd7 {Der Springer kann nach b6 weitergehen; der andere Springer kommt über e7 ins Spiel.})
      (4. Bd3 {Weiß bietet den Läufertausch an. Nimm an: Du tauschst deinen schlechteren Läufer gegen den guten weißen.}
        Bxd3 {Die weißen Felder im weißen Lager werden schwächer.}
        5. Qxd3 {Die Dame steht aktiv. Stütze dein Zentrum.}
        e6 {Der Bauer stützt d5 und öffnet den Läufer f8.}
        6. Nf3 {Weiß entwickelt sich. Mit einem Damenmanöver kannst du den Damentausch anbieten.}
        Qa5+ {Das Schach bereitet Da6 vor.}
        7. c3 {Weiß blockt. Biete jetzt den Tausch an.}
        Qa6 {Tauscht Weiß die Damen, hast du ein angenehmes Endspiel. Weicht die Dame aus, beherrschst du die Diagonale.})
    e6 {Der Bauer stützt d5 und öffnet den Läufer f8. Dein Läufer f5 steht außerhalb der Kette.}
    5. Be2 {Weiß entwickelt sich bescheiden und will rochieren. Entwickle den Springer.}
    Nd7 {Der Springer stützt c5 und macht e7 für den anderen Springer frei.}
    6. O-O {Weiß hat rochiert. Sichere deinem Läufer ein Rückzugsfeld.}
    h6 {Der Bauer gibt dem Läufer das Feld h7, falls Weiß ihn mit Sh4 angreift.}
    7. Nbd2 {Der Springer will nach b3. Entwickle deinen Königsspringer.}
    Ne7 {Der Springer will nach f5 oder g6.}
    8. Nb3 {Der Springer kontrolliert c5. Mach f5 für deinen Springer frei.}
    Bh7 {Der Läufer bleibt auf der Diagonale und räumt f5.}
    9. Bd2 {Weiß entwickelt den Läufer. Setz den Springer auf sein Feld.}
    Nf5 {Der Springer steht aktiv. Danach folgen Le7, die Rochade und später c5.})
  (3. exd5 {[Abtauschvariante] Weiß löst die Spannung auf. Es entsteht eine feste Struktur mit halboffener c-Linie für dich.}
    cxd5 {Du schlägst zum Zentrum hin.}
    4. Bd3 {Der Läufer nimmt deinem Läufer das Feld f5. Entwickle den Springer.}
      (4. c4 {[Panow-Angriff] Weiß greift d5 an und nimmt einen isolierten Bauern auf d4 in Kauf. Dafür bekommt er aktives Figurenspiel.}
        Nf6 {Der Springer deckt d5.}
        5. Nc3 {Weiß erhöht den Druck auf d5. Stütze den Bauern.}
        e6 {Der Bauer stützt d5 fest und öffnet den Läufer f8.}
        6. Nf3 {Weiß entwickelt sich. Bereite die Rochade vor.}
        Be7 {Der Läufer macht die Rochade frei.}
        7. cxd5 {Weiß tauscht und bekommt einen isolierten Bauern. Nimm mit dem Springer zurück.}
          (7. c5 {Weiß schließt das Zentrum und will am Damenflügel mit b4 vorrücken. Greife die Kette an.}
            O-O {Erst der König in Sicherheit.}
            8. Bd3 {Der Läufer zielt auf deinen König. Greife die Bauernkette an.}
            b6 {Der Bauer greift c5 an.}
            9. b4 {Weiß stützt c5. Greife auch diesen Bauern an.}
            a5 {Die weiße Bauernkette steht von zwei Seiten unter Druck. Du hast gutes Gegenspiel.})
        Nxd5 {Der Springer blockiert den Bauern d4 und steht ideal.}
        8. Bd3 {Der Läufer zielt auf h7. Entwickle den Springer.}
        Nc6 {Der Springer greift d4 an.}
        9. O-O {Weiß rochiert. Tu das Gleiche.}
        O-O {König in Sicherheit.}
        10. Re1 {Der Turm steht auf der e-Linie und unterstützt Angriffsideen. Erhöhe den Druck auf d4.}
        Bf6 {Der Läufer greift d4 an und deckt den Königsflügel.})
    Nc6 {Der Springer greift d4 an.}
    5. c3 {Weiß stützt d4. Entwickle dich.}
    Nf6 {Der Springer entwickelt sich.}
    6. Bf4 {Der Läufer besetzt die beste Diagonale. Bring deinen Läufer heraus, bevor du e6 spielst.}
    Bg4 {Der Läufer steht außerhalb der Bauernkette und greift die Dame an.}
    7. Qb3 {Die Dame weicht aus und greift b7 an. Decke den Bauern mit der Dame.}
    Qd7 {Die Dame deckt b7 und verbindet bald die Türme.}
    8. Nd2 {Weiß entwickelt den Springer. Stütze dein Zentrum.}
    e6 {Der Bauer stützt d5 und öffnet den Läufer f8.}
    9. Ngf3 {Der Springer will nach e5. Tausche ihn vorher ab.}
    Bxf3 {Du nimmst den Springer, bevor er e5 erreicht.}
    10. Nxf3 {Wieder zielt ein Springer auf e5. Biete den Läufertausch an.}
    Bd6 {Du bietest den Tausch des starken Läufers f4 an.}
    11. Bxd6 {Weiß tauscht. Nimm mit der Dame zurück.}
    Qxd6 {Die Dame steht zentral.}
    12. O-O {Weiß rochiert. Tu das Gleiche.}
    O-O {Die Stellung ist ausgeglichen. Dein Plan ist der Minoritätsangriff mit Tab8 und b5–b4.})
  (3. f3 {[Fantasie-Variante] Weiß stützt e4 mit dem f-Bauern und will das Zentrum halten. Das schwächt aber den Königsflügel.}
    dxe4 {Du tauschst im Zentrum.}
    4. fxe4 {Weiß hat zwei Zentrumsbauern, aber der König steht luftig. Schlage sofort zurück.}
    e5 {Der Gegenstoß. Schlägt Weiß auf e5, folgt Dh4+ mit Vorteil für dich.}
    5. Nf3 {Weiß entwickelt sich und greift e5 an. Fessele den Springer, statt auf d4 zu schlagen.}
    Bg4 {Der Läufer fesselt den Springer und erhöht den Druck auf d4.}
    6. Bc4 {Der Läufer zielt auf f7. Entwickle den Springer zur Deckung.}
    Nd7 {Der Springer deckt e5 und f6.}
    7. O-O {Weiß rochiert. Entwickle den Königsflügel.}
    Ngf6 {Der Springer greift e4 an.}
    8. c3 {Weiß stützt d4. Bereite deine Rochade vor.}
    Bd6 {Der Läufer deckt e5 und macht die Rochade frei.})
dxe4 {Du gibst das Zentrum auf, um deinen Läufer mit Tempo zu entwickeln.}
4. Nxe4 {Der Springer steht zentral. Greife ihn an.}
Bf5 {[Klassische Variante] Der Läufer entwickelt sich mit Angriff auf den Springer. Damit steht er außerhalb der Bauernkette.}
  (4... Nf6 {Die moderne Alternative: Du bietest den Springertausch an und nimmst einen Doppelbauern in Kauf. Dafür entwickelst du dich schnell, und dein König bekommt zusätzliche Deckung.}
    5. Nxf6+ {Weiß tauscht. Nimm mit dem e-Bauern zurück.}
    exf6 {Der Läufer f8 und die e-Linie sind offen. Der Doppelbauer schützt deinen König.}
    6. c3 {Weiß stützt d4. Entwickle den Läufer.}
    Bd6 {Der Läufer steht aktiv und zielt auf h2.}
    7. Bd3 {Der Läufer zielt auf h7. Rochiere.}
    O-O {König in Sicherheit.}
    8. Qc2 {Dame und Läufer greifen h7 an. Antworte mit einem Zwischenschach.}
    Re8+ {Das Schach stört die weiße Entwicklung.}
    9. Ne2 {Weiß blockt mit dem Springer. Decke jetzt h7.}
    g6 {Der Bauer verstellt die Diagonale. h7 ist sicher.})
5. Ng3 {Der Springer greift deinen Läufer an. Zieh ihn zurück.}
Bg6 {Der Läufer bleibt auf der Diagonale b1–h7.}
6. h4 {Weiß droht h5 mit Läuferfang. Schaffe dem Läufer ein Fluchtfeld.}
  (6. Nf3 {Weiß entwickelt sich ohne h4. Entwickle den Springer.}
    Nd7 {Der Springer verhindert Se5.}
    7. Bd3 {Weiß bietet den Läufertausch an. Nimm an.}
    Bxd3 {Du tauschst die Läufer.}
    8. Qxd3 {Die Dame ist entwickelt. Stütze dein Zentrum.}
    e6 {Der Bauer öffnet den Läufer f8.}
    9. O-O {Weiß rochiert. Entwickle den Königsflügel.}
    Ngf6 {Der Springer entwickelt sich.}
    10. Re1 {Der Turm steht auf der e-Linie. Bereite die Rochade vor.}
    Be7 {Der Läufer macht die Rochade frei. Die Stellung ist solide.})
  (6. Bc4 {Weiß entwickelt den Läufer aktiv und will den Springer über e2 nach f4 führen. Stütze dein Zentrum.}
    e6 {Der Bauer verstellt die Diagonale des Läufers c4.}
    7. N1e2 {Der Springer will nach f4, um deinen Läufer g6 zu bedrängen. Entwickle dich.}
    Nf6 {Der Springer entwickelt sich.}
    8. Nf4 {Der Springer greift den Läufer g6 an. Entwickle den Läufer f8 aktiv.}
    Bd6 {Der Läufer greift den Springer f4 an. Schlägt Weiß auf g6, nimmst du mit dem h-Bauern zurück.}
    9. c3 {Weiß stützt d4. Verstärke den Druck auf f4.}
    Qc7 {Dame und Läufer zielen auf f4.})
h6 {Der Bauer gibt dem Läufer das Feld h7.}
7. Nf3 {Der Springer will nach e5. Verhindere das.}
Nd7 {Der Springer nimmt e5 unter Kontrolle.}
8. h5 {Der Bauer vertreibt deinen Läufer und legt deinen Königsflügel fest. Zieh den Läufer zurück.}
Bh7 {Der Läufer steht sicher.}
9. Bd3 {Weiß bietet den Tausch deines aktiven Läufers an. Du kannst nicht sinnvoll ausweichen.}
Bxd3 {Du tauschst die Läufer.}
10. Qxd3 {Die Dame ist entwickelt. Stütze dein Zentrum.}
e6 {Der Bauer öffnet den Läufer f8. Deine Stellung ist fest und ohne Schwächen.}
11. Bd2 {Weiß bereitet die lange Rochade vor. Entwickle den Königsflügel.}
Ngf6 {Der Springer entwickelt sich.}
12. O-O-O {Weiß hat lang rochiert. Bereite deine Rochade vor.}
Be7 {Der Läufer macht die Rochade frei.}
13. Kb1 {Der König geht auf ein sichereres Feld. Bring deinen König in Sicherheit.}
O-O {Dein König steht sicher. Der Plan ist c5, um das Zentrum zu öffnen.}
`,
  });

  // ------------------------------------------------------------------
  O.push({
    id: 'skandinavisch',
    name: 'Skandinavische Verteidigung',
    side: 'b',
    eco: 'B01',
    level: 1,
    tags: ['Halboffen', 'Einfacher Aufbau', 'Für Einsteiger'],
    summary: 'Du greifst e4 sofort mit d5 an und baust immer dieselbe feste Stellung mit Da5, c6 und Lf5 auf.',
    idea: 'Mit 1…d5 tauschst du sofort den weißen e-Bauern. Deine Dame kommt früh heraus und verliert nach Sc3 ein Tempo, steht auf a5 aber sicher und aktiv. Danach baust du immer gleich auf: Sf6, c6, Lf5, e6, Sbd7. Es entsteht eine Struktur wie im Caro-Kann, mit wenig Theorie und klaren Plänen.',
    plans: [
      'Der feste Aufbau: Sf6, c6, Lf5, e6, Sbd7, Le7 oder Lb4 und Rochade. Erst der Läufer nach f5, dann e6.',
      'Der Bauer c6 gibt der Dame den Rückweg über c7 oder d8. Nutze ihn, sobald Weiß Ld2 spielt.',
      'Den Springer c3 mit Lb4 fesseln oder tauschen und dann das Feld d5 mit einem Springer besetzen.',
      'Später das Zentrum mit c5 oder e5 angreifen, wenn deine Figuren entwickelt sind.',
    ],
    watch: [
      'Nach Ld2 droht ein Abzug des Springers c3 mit Angriff auf deine Dame. Halte c7 oder d8 als Rückzugsfeld frei.',
      'Bewege die Dame in der Eröffnung nicht öfter als nötig. Jeder weitere Damenzug schenkt Weiß Entwicklung.',
      'Spiel c6, bevor Weiß mit Sb5 oder Sd5 gegen c7 und die Dame vorgehen kann.',
      'Nimm nicht mit der Dame auf b2 oder g2, solange deine Figuren noch auf der Grundreihe stehen.',
      'Schachprogramme sehen Weiß in dieser Eröffnung leicht im Vorteil: Er hat mehr Raum und gewinnt ein Tempo gegen deine Dame. Dafür sind deine Pläne einfach und fast immer dieselben.',
    ],
    pgn: `
1. e4 {Weiß besetzt das Zentrum. Du greifst den Bauern sofort an.}
d5 {Der Bauer greift e4 an. Weiß tauscht meist, und deine Dame kommt früh ins Spiel.}
2. exd5 {Weiß nimmt den Bauern. Hol ihn mit der Dame zurück.}
  (2. e5 {[Vorstoß 2.e5] Weiß schiebt vorbei, statt zu tauschen. Das gibt dir eine französische Struktur, bei der dein Läufer c8 noch herauskommt.}
    Bf5 {Der Läufer steht außerhalb der Bauernkette, bevor du e6 spielst.}
    3. d4 {Weiß stützt e5. Stütze dein Zentrum.}
    e6 {Der Bauer stützt d5 und öffnet den Läufer f8.}
    4. Nf3 {Weiß entwickelt sich. Greife die Bauernkette an.}
    c5 {Der Bauer greift d4 an, die Basis der Kette.}
    5. c3 {Weiß stützt d4. Erhöhe den Druck.}
    Nc6 {Der Springer greift d4 an.}
    6. Be2 {Weiß bereitet die Rochade vor. Bring die Dame in Stellung.}
    Qb6 {Die Dame drückt auf d4 und b2. Du stehst sehr bequem.})
  (2. Nc3 {Weiß deckt e4 mit dem Springer. Du kannst tauschen und in deinen gewohnten Aufbau kommen.}
    dxe4 {Du nimmst den Bauern.}
    3. Nxe4 {Der Springer steht zentral. Greife ihn mit der Dame an.}
    Qd5 {Die Dame greift den Springer an und zwingt ihn zu einer Entscheidung.}
    4. Nc3 {Der Springer greift deine Dame an. Jetzt gehst du auf dein Stammfeld.}
    Qa5 {Dieselbe Stellung wie in der Hauptvariante.})
Qxd5 {Die Dame steht zentral. Weiß wird sie mit Sc3 angreifen, darauf hast du ein gutes Feld.}
3. Nc3 {Der Springer entwickelt sich mit Angriff auf deine Dame. Zieh sie auf ein sicheres, aktives Feld.}
  (3. Nf3 {Weiß entwickelt den Königsspringer und spart sich Sc3 auf. Solange kein Springer deine Dame angreift, darf sie im Zentrum bleiben. Entwickle den Läufer mit einer Fesselung.}
    Bg4 {Der Läufer fesselt den Springer f3. Dahinter kommen Sc6 und die lange Rochade.}
    4. Be2 {Weiß hebt die Fesselung auf. Entwickle den Springer mit Druck auf d4.}
      (4. Nc3 {Jetzt greift der Springer deine Dame an. Hier ist ein Schach der beste Ausweg.}
        Qe6+ {Die Dame weicht mit Schach aus. Weiß muss eine Figur dazwischenstellen, und du entwickelst dich mit Sc6 weiter.})
    Nc6 {Der Springer zielt auf d4. In dieser Variante geht dein König an den Damenflügel.}
    5. d4 {Weiß besetzt das Zentrum. Rochiere lang: Dein Turm steht dann sofort dem Bauern d4 gegenüber.}
      (5. Nc3 {Der Springer greift deine Dame an. Zieh sie ein Feld zurück.}
        Qd7 {Die Dame bleibt in der Nähe und deckt den Läufer g4. Es folgen die lange Rochade und e6.})
      (5. O-O {Weiß rochiert zuerst. Rochiere auf die andere Seite.}
        O-O-O {Dein Turm steht auf der d-Linie. Spielt Weiß jetzt d4, gewinnst du nach dem Tausch auf f3 den Bauern.})
    O-O-O {Turm und Springer drücken gemeinsam auf d4.}
    6. c4 {Der Bauer greift deine Dame an. Sie hat ein aktives Feld.}
      (6. Be3 {Weiß deckt d4. Öffne das Zentrum, solange der weiße König noch in der Mitte steht.}
        e5 {Der Bauer greift d4 an. Dein Entwicklungsvorsprung macht sich bemerkbar.})
    Qf5 {Die Dame bleibt aktiv und deckt den Läufer g4.}
    7. Be3 {Weiß deckt d4 noch einmal. Trotzdem kannst du den Bauern gewinnen: Tausche zuerst den Verteidiger f3.}
    Bxf3 {Du tauschst den Springer, der d4 deckt.}
    8. Bxf3 {Weiß nimmt zurück. Jetzt ist d4 reif.}
    Nxd4 {Der Springer nimmt den Bauern. Schlägt der Läufer zurück, gewinnst du die Figur mit De6+ und De4 wieder: Die Dame greift dann d4 und g2 zugleich an.})
  (3. d4 {Weiß besetzt das Zentrum, bevor er die Dame angreift. Entwickle dich.}
    Nf6 {Der Springer entwickelt sich.}
    4. Nf3 {Weiß entwickelt sich. Entwickle den Läufer.}
      (4. Nc3 {Der Springer greift deine Dame an. Geh auf dein Stammfeld.}
        Qa5 {Die Dame steht sicher. Dieselbe Stellung wie in der Hauptvariante.})
    Bg4 {Der Läufer fesselt den Springer f3.})
Qa5 {[Hauptvariante mit Da5] Die Dame steht sicher und fesselt den Springer c3, sobald Weiß d4 spielt.}
  (3... Qd6 {[Variante mit Dd6] Die Alternative: Die Dame bleibt im Zentrum und überwacht d4. Auch hier baust du dich mit Sf6 und c6 auf.}
    4. d4 {Weiß besetzt das Zentrum. Entwickle dich.}
    Nf6 {Der Springer entwickelt sich.}
    5. Nf3 {Weiß entwickelt sich. Sichere deine Dame gegen Sb5.}
    c6 {Der Bauer nimmt dem Springer das Feld b5 und gibt der Dame das Feld c7.}
    6. Ne5 {Der Springer will über c4 deine Dame angreifen. Entwickle dich mit Angriff auf ihn.}
    Nbd7 {Der Springer fordert den Springer e5 heraus.}
    7. Nc4 {Der Springer greift deine Dame an. Zieh sie zurück.}
    Qc7 {Die Dame steht sicher. Als Nächstes kommt Sb6 oder e6.})
4. d4 {Weiß besetzt das Zentrum und öffnet den Läufer c1. Entwickle den Springer.}
  (4. Nf3 {Weiß entwickelt zuerst den Springer. Entwickle dich ebenfalls.}
    Nf6 {Der Springer entwickelt sich.}
    5. d4 {Weiß besetzt das Zentrum. Sichere deiner Dame den Rückweg.}
      (5. Be2 {Weiß entwickelt sich zurückhaltend. Dein Aufbau bleibt derselbe.}
        c6 {Der Bauer gibt der Dame einen Rückweg.}
        6. O-O {Weiß rochiert. Entwickle den Läufer.}
        Bf5 {Der Läufer steht aktiv.}
        7. d4 {Weiß besetzt das Zentrum. Stütze deine Stellung.}
        e6 {Der Bauer öffnet den Läufer f8.})
    c6 {Der Bauer gibt der Dame den Rückweg nach c7 und d8.})
  (4. Bc4 {Weiß entwickelt den Läufer zuerst und zielt auf f7. Entwickle dich.}
    Nf6 {Der Springer entwickelt sich.}
    5. d3 {Weiß spielt zurückhaltend und öffnet den Läufer c1. Sichere deine Dame.}
    c6 {Der Bauer gibt der Dame einen Rückweg.}
    6. Bd2 {Der Läufer steht deiner Dame gegenüber, ein Springerabzug droht. Zieh die Dame vorsorglich zurück.}
    Qc7 {Die Dame steht sicher.}
    7. Nf3 {Weiß entwickelt sich. Entwickle den Läufer.}
    Bf5 {Der Läufer steht aktiv. Danach folgt e6.})
  (4. g3 {Weiß stellt den Läufer nach g2. Entwickle dich wie gewohnt.}
    Nf6 {Der Springer entwickelt sich.}
    5. Bg2 {Der Läufer drückt auf b7. Stell ihm einen Bauern in den Weg.}
    c6 {Der Bauer verstellt die Diagonale und sichert der Dame den Rückweg.}
    6. Nf3 {Weiß entwickelt sich. Entwickle den Läufer.}
    Bf5 {Der Läufer steht aktiv.}
    7. O-O {Weiß rochiert. Stütze deine Stellung.}
    e6 {Der Bauer öffnet den Läufer f8.}
    8. d3 {Weiß hält das Zentrum klein. Bereite die Rochade vor.}
    Be7 {Der Läufer macht die Rochade frei.})
Nf6 {Der Springer entwickelt sich und überwacht d5 und e4.}
5. Nf3 {Weiß entwickelt sich. Sichere jetzt deiner Dame den Rückweg.}
  (5. Bd2 {Der Läufer steht deiner Dame gegenüber. Ein Abzug des Springers c3 droht, gib der Dame einen Rückweg.}
    c6 {Der Bauer öffnet der Dame den Weg nach c7 und d8.}
    6. Bc4 {Der Läufer zielt auf f7 und stützt Sd5. Entwickle deinen Läufer.}
      (6. Nf3 {Weiß entwickelt sich. Entwickle den Läufer.}
        Bf5 {Der Läufer steht aktiv.})
    Bf5 {Der Läufer steht außerhalb der Bauernkette.}
    7. Nd5 {Der Springer zieht ab, und der Läufer d2 greift deine Dame an. Den Springer darfst du nicht schlagen. Zieh die Dame zurück.}
    Qd8 {Die Dame steht sicher. Weiß muss den Springer nun tauschen.}
    8. Nxf6+ {Weiß tauscht. Nimm mit dem e-Bauern zurück.}
    exf6 {Der Läufer f8 und die e-Linie werden frei, und dein Königsflügel bleibt geschlossen. Weiß steht etwas bequemer, aber deine Stellung ist fest.})
  (5. Bc4 {Der Läufer zielt auf f7. Sichere deine Dame.}
    c6 {Der Bauer gibt der Dame einen Rückweg.}
    6. Nf3 {Weiß entwickelt sich. Entwickle den Läufer.}
    Bf5 {Der Läufer steht aktiv. Du bist in der Hauptvariante.})
c6 {Der Bauer gibt der Dame den Rückweg nach c7 und d8 und nimmt den weißen Springern die Felder b5 und d5.}
6. Bc4 {Der Läufer zielt auf f7. Entwickle deinen Läufer, bevor du e6 spielst.}
  (6. Bd2 {Der Läufer steht deiner Dame gegenüber. Entwickle dich weiter, der Rückweg ist offen.}
    Bf5 {Der Läufer steht aktiv.}
    7. Bc4 {Der Läufer zielt auf f7. Stütze deine Stellung.}
    e6 {Der Bauer verstellt die Diagonale nach f7.})
  (6. Bd3 {Weiß nimmt deinem Läufer das Feld f5. Geh auf die andere Diagonale.}
    Bg4 {Der Läufer fesselt den Springer f3.}
    7. h3 {Weiß fragt den Läufer. Tausche ihn ab.}
    Bxf3 {Du gibst das Läuferpaar, bekommst dafür eine feste Stellung.}
    8. Qxf3 {Die Dame ist entwickelt. Stütze dein Zentrum.}
    e6 {Der Bauer öffnet den Läufer f8.}
    9. O-O {Weiß rochiert. Entwickle den Springer.}
    Nbd7 {Der Springer entwickelt sich. Danach folgen Le7 und die Rochade.})
Bf5 {Der Läufer steht außerhalb der Bauernkette. Erst danach spielst du e6.}
7. Bd2 {Der Läufer steht deiner Dame gegenüber. Es droht Sd5 mit Abzugsangriff auf die Dame.}
e6 {Der Bauer öffnet den Läufer f8. Auf Sd5 geht die Dame einfach nach d8 zurück.}
8. Qe2 {Weiß bereitet die lange Rochade vor und drückt auf der e-Linie. Entwickle den Läufer aktiv.}
  (8. Nd5 {Der Springer zieht ab, und der Läufer d2 greift deine Dame an. Zieh sie zurück.}
    Qd8 {Die Dame steht sicher, und der Springer d5 ist angegriffen.}
    9. Nxf6+ {Weiß tauscht. Nimm mit dem g-Bauern zurück.}
    gxf6 {Die g-Linie öffnet sich für deinen Turm, und du kontrollierst e5.}
    10. Bb3 {Der Läufer zieht sich zurück. Entwickle den Springer.}
    Nd7 {Der Springer entwickelt sich.}
    11. Qe2 {Weiß bereitet die lange Rochade vor. Stell die Dame auf ein gutes Feld.}
    Qc7 {Die Dame macht die lange Rochade frei. Dein König steht am Damenflügel sicherer.})
Bb4 {Der Läufer drückt auf den Springer c3 und nimmt den Vorstößen Sd5 und d5 die Kraft.}
9. O-O-O {Weiß hat lang rochiert. Entwickle den letzten Springer.}
Nbd7 {Der Springer entwickelt sich und stützt e5.}
10. a3 {Der Bauer greift deinen Läufer an. Tausche ihn ab.}
Bxc3 {Du tauschst den Springer, der um d5 kämpft.}
11. Bxc3 {Der Läufer greift deine Dame an. Zieh sie zurück.}
Qc7 {Die Dame steht sicher.}
12. Ne5 {Der Springer besetzt e5. Tausche ihn ab.}
Nxe5 {Du beseitigst den starken Springer.}
13. dxe5 {Der Bauer greift deinen Springer f6 an. Er hat ein ideales Feld.}
Nd5 {Der Springer steht auf d5 stark im Zentrum. Weiß hat das Läuferpaar, du hast die feste Stellung.}
`,
  });
})(typeof self !== 'undefined' ? self : globalThis);
