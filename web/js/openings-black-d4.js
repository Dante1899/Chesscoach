/* Schachcoach – Eröffnungen für Schwarz gegen 1.d4.
 * Format: kommentierte Zugbäume (PGN mit Varianten), siehe book.js. */
(function (root) {
  'use strict';
  const O = root.SC_OPENINGS = root.SC_OPENINGS || [];

  O.push({
    id: 'damengambit-abgelehnt', name: 'Abgelehntes Damengambit', side: 'b', eco: 'D30–D69', level: 1,
    tags: ['Geschlossen', 'Solide', 'Für Einsteiger'],
    summary: 'Du stützt d5 mit e6, entwickelst dich ruhig und befreist deine Stellung später mit c5 oder e5.',
    idea: 'Du hältst mit d5 und e6 einen festen Bauern im Zentrum und entwickelst dich dahinter: Sf6, Le7, kurze Rochade, Sbd7. Der Preis ist der eingesperrte Läufer c8. Fast alle deine Pläne drehen sich darum, ihn zu befreien: durch Figurentausch und den Vorstoß e5, durch den Hebel c5 oder über b6 und Lb7.',
    plans: [
      'Entlastung nach Capablanca: erst dxc4, wenn der Läufer f1 schon gezogen hat, dann Sd5. Das tauscht zwei Figurenpaare, danach folgt e5 und der Läufer c8 ist frei.',
      'Der Hebel c5 greift d4 an und öffnet die c-Linie für deine Türme. Er passt besonders gut, wenn Weiß den Läufer nach f4 stellt oder auf Tc1 verzichtet.',
      'Tartakower-Aufbau: h6, b6 und Lb7. Der Problemläufer kommt auf die lange Diagonale und stützt d5.',
      'In der Abtauschvariante stellst du den Turm nach e8 und den Springer nach f8. Dein Gegenspiel liegt auf der e-Linie und am Königsflügel, während Weiß am Damenflügel mit b4-b5 angreift.'
    ],
    watch: [
      'Schlage nicht zu früh auf c4. Solange der Läufer noch auf f1 steht, schenkst du Weiß ein Tempo, weil er in einem Zug nach c4 schlägt.',
      'Stehen Dame und Läufer auf c2 und d3, ist h7 doppelt angegriffen. Zieh den Springer f6 nur weg, wenn h7 anders gedeckt ist, etwa durch Sf8 oder g6.',
      'Nach einem Tausch auf d5 schlägst du in der Regel mit dem e-Bauern zurück. So wird der Läufer c8 frei.'
    ],
    pgn: `
1. d4 {Weiß besetzt das Zentrum mit dem Damenbauern. Der Bauer ist von der Dame gedeckt, deshalb verlaufen diese Partien oft ruhiger und strategischer als nach 1.e4.}
d5 {Du stellst dich im Zentrum gleichberechtigt entgegen und hinderst Weiß an e4.}
2. c4 {[Damengambit] Weiß greift d5 von der Seite an und will deinen Bauern aus dem Zentrum locken. Ein echtes Opfer ist das nicht: Nach dxc4 holt Weiß den Bauern meist bequem zurück.}
  (2. Bf4 {[Londoner System] Weiß verzichtet auf c4 und baut immer gleich auf: Lf4, e3, c3, Sf3. Das ist solide, übt aber wenig Druck auf dein Zentrum aus. Du kannst dich frei entwickeln.}
   Nf6 {Natürliche Entwicklung. Der Springer kontrolliert e4.}
   3. e3 {Weiß stützt d4 und öffnet dem Läufer f1 die Diagonale. Der Damenläufer hat c1 schon verlassen, deshalb ist der Bauer b2 jetzt ohne Deckung.}
   c5 {Du greifst d4 an und öffnest deiner Dame den Weg nach b6.}
   4. c3 {Weiß befestigt d4 mit der typischen Bauernkette c3, d4, e3.}
   Nc6 {Entwickelt eine Figur und erhöht den Druck auf d4.}
   5. Nd2 {Der Springer geht nach d2, weil c3 vom Bauern besetzt ist. Er deckt e4 und macht Platz für den anderen Springer auf f3.}
   e6 {Öffnet den Läufer f8. Der Läufer c8 bleibt vorerst hinter den Bauern, kommt aber später über b7 ins Spiel.}
   6. Ngf3 {Der Londoner Aufbau steht. Weiß möchte oft einen Springer nach e5 stellen.}
   Bd6 {Du bietest den Tausch der Läufer an. Der Läufer f4 ist die aktivste weiße Figur in diesem Aufbau.}
   7. Bg3 {Weiß weicht aus und hofft, dass du auf g3 schlägst und ihm die h-Linie öffnest. Du musst nicht schlagen.}
   O-O {König in Sicherheit. Solange du nicht auf g3 tauschst, bleibt die h-Linie geschlossen.}
   8. Bd3 {Der Läufer zielt auf h7. Weiß träumt von Se5 und f4 mit Angriff auf deinen König.}
   b6 {Der Läufer c8 kommt nach b7 und bewacht von dort das Feld e4.}
   9. Ne5 {Der Springer besetzt den Vorposten e5 und greift deinen Springer c6 an. Gleich soll f4 ihn verankern.}
   Bb7 {Entwicklung abgeschlossen. Der Springer c6 ist jetzt zweimal gedeckt.}
   10. f4 {Weiß verankert den Springer e5 und plant einen Angriff am Königsflügel.}
   Ne7 {Der Springer wandert nach f5. Dort greift er g3 und e3 an und schützt deinen Königsflügel.})
  (2. Nf3 {Weiß entwickelt erst den Springer und hält sich offen, ob c4 oder ein ruhiger Aufbau mit Lf4 folgt.}
   Nf6 {Du entwickelst ebenfalls und wartest ab, wofür Weiß sich entscheidet.}
   3. Bf4 {[Londoner System] Auch über Sf3 erreicht Weiß den Londoner Aufbau: Der Läufer steht außerhalb der Bauernkette, bevor e3 folgt.}
     (3. c4 {Weiß kommt doch noch zum Damengambit, nur in anderer Zugfolge.}
      e6 {Du stützt d5 und landest in deinem gewohnten Aufbau.})
   3... c5 {Sofortiger Druck auf d4, wie gegen jeden Londoner Aufbau.}
   4. e3 {Weiß stützt d4 und öffnet den Läufer f1.}
   Nc6 {Entwicklung mit Druck auf d4.}
   5. c3 {Die Londoner Bauernkette steht. Weiß will danach Sbd2 und Ld3 spielen.}
   e6 {Macht den Läufer f8 frei.}
   6. Nbd2 {Damit ist dieselbe Stellung erreicht wie nach 2.Lf4. Dein Plan bleibt derselbe.}
   Bd6 {Biete den Läufertausch an. Das nimmt Weiß seine aktivste Figur.})
2... e6 {[Abgelehntes Damengambit] Du stützt d5 mit einem Bauern und nimmst das Gambit nicht an. Dein Zentrum bleibt fest. Der Preis: Der Läufer c8 ist vorerst eingesperrt.}
3. Nc3 {Weiß entwickelt den Springer und erhöht den Druck auf d5. Zwei Angreifer, c4 und Sc3, stehen gegen zwei Verteidiger, e6 und die Dame.}
  (3. Nf3 {Weiß entwickelt zuerst den Königsspringer und hält sich offen, den Läufer nach g2 zu stellen.}
   Nf6 {Entwickelt und deckt d5 ein weiteres Mal.}
   4. g3 {[Katalanisch] Der Läufer kommt nach g2 und drückt über die lange Diagonale auf d5 und b7. Weiß spielt geduldig auf Druck am Damenflügel.}
     (4. Nc3 {Mit Sc3 ist Weiß zurück in den Hauptwegen des Damengambits.}
      Be7 {Der Läufer entwickelt sich bescheiden und bereitet die Rochade vor.})
   4... Be7 {Ruhige Entwicklung. Die Rochade ist vorbereitet.}
   5. Bg2 {Der katalanische Läufer steht. Er wird stark, sobald sich die Diagonale öffnet.}
   O-O {König in Sicherheit, bevor du im Zentrum etwas unternimmst.}
   6. O-O {Weiß hat c4 nicht gedeckt und lädt dich ein, den Bauern zu nehmen.}
   dxc4 {Hier lohnt sich das Schlagen: Weiß braucht Zeit, um den Bauern zurückzuholen, und du nutzt sie für a6 und b5.}
   7. Qc2 {Die Dame will sich den Bauern c4 zurückholen.}
   a6 {Bereitet b5 vor. Damit vertreibst du gleich die Dame und schaffst Platz für den Läufer auf b7.}
   8. Qxc4 {Weiß hat den Bauern zurück, aber die Dame steht exponiert.}
   b5 {Mit Tempo gegen die Dame gewinnst du Raum am Damenflügel.}
   9. Qc2 {Die Dame zieht sich zurück und behält c5 im Blick, damit du nicht leicht zu c5 kommst.}
   Bb7 {Dein Problemläufer steht jetzt ausgezeichnet und hält dem Läufer g2 die Waage. Als Nächstes strebst du c5 an.})
3... Nf6 {Du entwickelst den Springer und deckst d5 ein weiteres Mal.}
4. Bg5 {Weiß fesselt den Springer f6 an die Dame. Ein gefesselter Springer deckt d5 nur noch scheinbar.}
  (4. cxd5 {[Abtauschvariante] Weiß löst die Spannung im Zentrum sofort auf. Es entsteht eine feste Bauernstruktur, in der Weiß später am Damenflügel mit b4-b5 angreifen möchte.}
   exd5 {Mit dem e-Bauern zurückschlagen: So wird dein Läufer c8 frei und du behältst einen Bauern im Zentrum.}
   5. Bg5 {Die bekannte Fesselung des Springers f6.}
   c6 {Stützt d5 dauerhaft und gibt der Dame die Felder c7 und b6.}
   6. e3 {Weiß öffnet dem Läufer f1 den Weg nach d3.}
   Be7 {Hebt die Fesselung auf und bereitet die Rochade vor.}
   7. Bd3 {Der Läufer nimmt die Diagonale nach h7 und verhindert, dass dein Läufer bequem nach f5 kommt.}
   Nbd7 {Der Springer deckt f6 und kann später über f8 den Königsflügel verstärken.}
   8. Qc2 {Dame und Läufer zielen gemeinsam auf h7. Solange dein Springer auf f6 steht, ist der Punkt gedeckt.}
   O-O {König in Sicherheit. Der Turm kommt gleich auf die e-Linie.}
   9. Nf3 {Weiß entwickelt den letzten Springer und will kurz rochieren.}
   Re8 {Der Turm besetzt die halboffene e-Linie und räumt f8 für den Springer.}
   10. O-O {Beide Seiten sind entwickelt. Weiß wird nun den Minderheitsangriff mit Tab1 und b4-b5 vorbereiten.}
   Nf8 {Der Springer deckt h7 zusätzlich und kann über g6 oder e6 wieder aktiv werden.}
   11. Rab1 {Weiß bereitet b4-b5 vor, um deinen Bauern c6 anzugreifen und dort eine Schwäche zu erzeugen.}
   a5 {Erschwert b4. Weiß muss erst a3 spielen, und nach b4 kannst du die a-Linie für deinen Turm öffnen.}
   12. a3 {Weiß stützt den Vorstoß b4.}
   Ne4 {Du besetzt das Zentrumsfeld e4 und erzwingst Figurentausch. Das entlastet deine Stellung.}
   13. Bxe7 {Weiß tauscht die schwarzfeldrigen Läufer.}
   Qxe7 {Die Dame schlägt zurück und steht auf e7 gut. Dein Gegenspiel liegt auf der e-Linie und am Königsflügel.})
  (4. Nf3 {Weiß entwickelt den Springer und hält sich offen, ob der Läufer nach g5 oder f4 geht.}
   Be7 {Der Läufer entwickelt sich bescheiden und bereitet die Rochade vor.}
   5. Bf4 {[Lf4-System] Der Läufer fesselt nicht, sondern kontrolliert e5 und c7. Dein Springer f6 bleibt deshalb frei beweglich.}
     (5. Bg5 {Mit der Fesselung des Springers lenkt Weiß in die Hauptvariante ein.}
      O-O {Erst den König sichern.}
      6. e3 {Weiß stützt d4, deckt c4 und öffnet den Läufer f1.}
      Nbd7 {Der Springer deckt f6 und unterstützt später c5 oder e5.})
   5... O-O {König in Sicherheit. Danach kannst du im Zentrum aktiv werden.}
   6. e3 {Weiß vollendet den Aufbau. Weil dich hier nichts fesselt, darfst du sofort im Zentrum zuschlagen.}
   c5 {Der befreiende Hebel. Du greifst d4 an und öffnest Linien für deine Figuren.}
   7. dxc5 {Weiß schlägt, damit dein Läufer ein zweites Mal ziehen muss.}
   Bxc5 {Der Läufer steht auf c5 aktiv.}
   8. cxd5 {Weiß vereinfacht im Zentrum und möchte dir einen Einzelbauern auf d5 verschaffen.}
     (8. Qc2 {Weiß hält die Spannung und plant Td1 oder sogar die lange Rochade mit Druck auf d5.}
      Nc6 {Entwickelt die letzte Leichtfigur mit Blick auf d4 und b4.}
      9. a3 {Weiß nimmt dir das Feld b4 und droht b4 mit Tempo gegen deinen Läufer.}
      Qa5 {Die Dame fesselt den Springer c3 und macht b4 vorerst unmöglich.}
      10. Rd1 {Der Turm verstärkt den Druck auf d5.}
      Be7 {Der Läufer geht freiwillig zurück, damit b4 kein Tempo mehr gewinnt.})
   8... Nxd5 {Mit dem Springer schlagen und Figuren tauschen.}
   9. Nxd5 {Weiß tauscht die Springer.}
   exd5 {Du hast jetzt einen Einzelbauern auf d5. Dafür bekommen deine Figuren freie Linien.}
   10. a3 {Weiß verhindert Lb4+ und bereitet b4 vor.}
   Nc6 {Entwicklung. Der Springer unterstützt den Vorstoß d4.}
   11. Bd3 {Weiß entwickelt und stellt eine Falle: Es droht Lxh7+ nebst Dc2+ und Dxc5, weil dein Läufer c5 ungedeckt ist.}
   Bb6 {Der Läufer verlässt das ungedeckte Feld c5. Damit ist die Drohung Lxh7+ erledigt.}
   12. O-O {Weiß ist fertig entwickelt und will den Bauern d5 blockieren und belagern.}
   Bg4 {Du fesselst den Springer f3, der d4 bewacht. So bereitest du den Vorstoß d4 vor, mit dem du den Einzelbauern auflöst.})
4... Be7 {Du hebst die Fesselung auf: Der Springer f6 kann sich wieder bewegen, ohne dass die Dame hängt.}
5. e3 {Weiß stützt d4, deckt c4 und öffnet dem Läufer f1 die Diagonale.}
O-O {König in Sicherheit. Im Damengambit rochierst du fast immer kurz.}
6. Nf3 {Weiß entwickelt den Königsspringer.}
Nbd7 {[Orthodoxe Verteidigung] Der Springer deckt f6 ein zweites Mal und unterstützt später die Befreiungszüge c5 oder e5.}
  (6... h6 {Eine gute Alternative: Du befragst den Läufer und löst das Problem des Läufers c8 anschließend über b6 und Lb7.}
   7. Bh4 {Weiß hält die Fesselung aufrecht.}
   b6 {[Tartakower-Variante] Der Läufer c8 soll nach b7, wo er d5 stützt.}
   8. Bd3 {Weiß entwickelt und zielt auf deinen Königsflügel.}
   Bb7 {Der Läufer steht auf der langen Diagonale und deckt d5.}
   9. O-O {Weiß bringt den König in Sicherheit.}
   Nbd7 {Die letzte Leichtfigur kommt ins Spiel und unterstützt c5.}
   10. Qe2 {Die Dame verbindet die Türme und unterstützt e4.}
   c5 {Der typische Hebel gegen d4. Deine Figuren stehen bereit, falls sich das Zentrum öffnet.})
7. Rc1 {Der Turm stellt sich auf die c-Linie, die sich nach einem Tausch auf d5 oder c4 öffnen wird. Außerdem erschwert er dir den Vorstoß c5.}
  (7. Qc2 {Die Dame zielt auf h7 und Weiß behält sich die lange Rochade vor. Der Turm steht aber noch nicht auf c1.}
   c5 {Ohne Turm auf c1 kannst du sofort im Zentrum zuschlagen.}
   8. cxd5 {Weiß öffnet das Zentrum.}
   Nxd5 {Mit dem Springer schlagen: Das erzwingt den Tausch der Läufer und entlastet dich.}
   9. Bxe7 {Der Läufer g5 war angegriffen, Weiß tauscht.}
   Qxe7 {Die Dame steht auf e7 gut.}
   10. Nxd5 {Weiß tauscht auch die Springer. Schlägst du mit dem e-Bauern zurück, kann er später zum Einzelbauern werden.}
   exd5 {Dein Läufer c8 ist frei. Achte jetzt auf den Punkt h7.}
   11. Bd3 {Dame und Läufer greifen gemeinsam h7 an. Das ist eine echte Drohung.}
   g6 {Nimmt dem Läufer d3 die Diagonale nach h7.}
   12. dxc5 {Weiß lässt dir den Einzelbauern d5 als langfristiges Ziel.}
   Nxc5 {Der Springer schlägt mit Tempo gegen den Läufer d3 zurück und steht aktiv.})
  (7. Bd3 {Weiß entwickelt den Läufer sofort. Das gibt dir die Gelegenheit, mit Tempogewinn auf c4 zu schlagen.}
   dxc4 {Genau jetzt schlagen: Der Läufer hat gerade gezogen und muss noch einmal ziehen.}
   8. Bxc4 {Weiß hat den Bauern zurück, aber einen Zug verloren.}
   c5 {Du greifst das Zentrum an, bevor Weiß sich festigt.}
   9. O-O {Weiß rochiert und hält die Spannung auf d4.}
   a6 {Bereitet b5 vor, um Raum zu gewinnen und den Läufer nach b7 zu bringen.}
   10. a4 {Weiß verhindert b5.}
   cxd4 {Du tauschst im Zentrum und gibst Weiß einen Einzelbauern auf d4.}
   11. exd4 {Weiß hat nun einen Einzelbauern, dafür freies Figurenspiel.}
   Nb6 {Der Springer greift den Läufer c4 an und steuert das Blockadefeld d5 an.})
  (7. cxd5 {[Abtauschvariante] Auch jetzt kann Weiß noch auf d5 tauschen und die feste Struktur mit Minderheitsangriff anstreben.}
   exd5 {Mit dem e-Bauern zurück, der Läufer c8 wird frei.}
   8. Bd3 {Der Läufer zielt auf h7.}
   c6 {Stützt d5 dauerhaft.}
   9. Qc2 {Dame und Läufer schauen gemeinsam auf h7.}
   Re8 {Der Turm nimmt die halboffene e-Linie und macht f8 für den Springer frei.}
   10. O-O {Weiß rochiert kurz und plant Tab1 und b4.}
   Nf8 {Der Springer deckt h7 und bleibt flexibel.})
7... c6 {Stützt d5 und nimmt b5 unter Kontrolle. Dahinter steckt ein konkreter Plan: auf c4 schlagen und mit Sd5 Figuren tauschen.}
8. Bd3 {Weiß entwickelt den Läufer und will rochieren. Jetzt ist der Moment für dein Entlastungsmanöver gekommen.}
dxc4 {Erst jetzt schlagen, nachdem der Läufer gezogen hat. So verliert Weiß ein Tempo.}
9. Bxc4 {Weiß schlägt zurück und steht aktiv, hat aber einen Zug eingebüßt.}
Nd5 {Capablancas Entlastungsmanöver: Du bietest den Tausch der Läufer und danach der Springer an. Mit weniger Figuren drückt deine enge Stellung nicht mehr.}
10. Bxe7 {Der Läufer g5 war angegriffen, Weiß tauscht ab.}
Qxe7 {Die Dame schlägt zurück und steht auf e7 goldrichtig: Sie unterstützt den Vorstoß e5.}
11. O-O {Weiß rochiert und hat etwas Entwicklungsvorsprung. Du musst jetzt den Läufer c8 befreien.}
  (11. Ne4 {Weiß weicht dem Springertausch aus und hält mehr Figuren auf dem Brett.}
   N5f6 {Der Springer kehrt zurück und stellt den Springer e4 erneut zur Rede.}
   12. Ng3 {Weiß vermeidet wieder den Tausch. Der Springer steht auf g3 aber passiver.}
   e5 {Der Befreiungszug: Das Zentrum öffnet sich und dein Läufer c8 bekommt freie Bahn.})
11... Nxc3 {Du tauschst die Springer, bevor Weiß mit Se4 ausweichen kann.}
12. Rxc3 {Der Turm schlägt zurück und kann über die dritte Reihe an den Königsflügel schwenken.}
e5 {Der Befreiungszug, auf den alles hinauslief: Der Läufer c8 wird frei und das Zentrum löst sich auf.}
13. dxe5 {Weiß tauscht im Zentrum.}
Nxe5 {Der Springer schlägt zurück und bietet weiteren Tausch an.}
14. Nxe5 {Weiß vereinfacht.}
Qxe5 {Die Stellung ist ausgeglichen. Entwickle jetzt den Läufer c8 nach e6 oder f5 und stelle die Türme auf die offenen Linien.}
`
  });

  O.push({
    id: 'slawisch', name: 'Slawische Verteidigung', side: 'b', eco: 'D10–D19', level: 2,
    tags: ['Geschlossen', 'Solide', 'Aktiver Läufer'],
    summary: 'Du stützt d5 mit c6 und bringst den Läufer c8 nach f5, bevor du mit e6 die Bauernkette schließt.',
    idea: 'Mit c6 stützt du d5, ohne den Läufer c8 einzusperren. Das ist der große Unterschied zum Abgelehnten Damengambit. Du schlägst im richtigen Moment auf c4, entwickelst den Läufer nach f5 und spielst erst dann e6. Danach folgen Lb4, Sbd7 und die kurze Rochade.',
    plans: [
      'Kampf um das Feld e4: Läufer f5, Springer f6 und der Läufer auf b4, der den Springer c3 bindet, halten Weiß von e4 ab.',
      'Kommt Weiß doch zu e4, weicht der Läufer nach g6 oder h5 aus und du greifst das weiße Zentrum später mit c5 oder e5 an.',
      'Hat Weiß a4 gespielt, gehört dir das Feld b4. Dort steht ein Läufer oder Springer dauerhaft sicher.',
      'Im Halbslawischen Aufbau mit e6 schlägst du auf c4, gewinnst mit b5 Raum, stellst den Läufer nach b7 und befreist dich mit c5.'
    ],
    watch: [
      'Spielt Weiß früh e3 und Sc3, ohne den Springer auf f3 zu haben, ist Lf5 ungenau: Nach cxd5 und Db3 hängen d5 und b7. Wähle dann lieber e6.',
      'Halte den Bauern c4 nicht um jeden Preis fest. Meist gibst du ihn zurück und nutzt die Zeit für deine Entwicklung.',
      'Auf Sh4 muss dein Läufer f5 einen Rückzug haben. Mit Lg6 lässt du dich notfalls tauschen und bekommst dafür die halboffene h-Linie.'
    ],
    pgn: `
1. d4 {Weiß besetzt das Zentrum mit dem Damenbauern und strebt ein ruhiges, strategisches Spiel an.}
d5 {Du nimmst dir deinen Anteil am Zentrum und verhinderst e4.}
2. c4 {[Damengambit] Weiß greift d5 von der Seite an. Du musst entscheiden, wie du den Bauern stützt.}
c6 {[Slawische Verteidigung] Du stützt d5 mit dem c-Bauern. So bleibt die Diagonale des Läufers c8 offen, anders als nach e6.}
3. Nf3 {Weiß entwickelt den Springer und kontrolliert e5.}
  (3. Nc3 {Weiß entwickelt zuerst den Damenspringer und erhöht den Druck auf d5.}
   Nf6 {Entwickelt und deckt d5.}
   4. e3 {Weiß deckt c4 solide. Vorsicht: Hier wäre Lf5 ungenau, weil nach cxd5 und Db3 die Bauern d5 und b7 hängen.}
     (4. Nf3 {Mit Sf3 ist die Hauptstellung der Slawischen Verteidigung erreicht.}
      dxc4 {Du schlägst jetzt auf c4 und zwingst Weiß, sich um den Bauern zu kümmern.})
   4... e6 {[Halbslawisch] Du stützt d5 doppelt. Der Läufer c8 bleibt vorerst zu Hause und kommt später über b7 ins Spiel.}
   5. Nf3 {Weiß entwickelt den Königsspringer.}
   Nbd7 {Der Springer unterstützt später c5 oder e5 und hält sich flexibel.}
   6. Bd3 {Weiß entwickelt den Läufer. Das ist dein Signal: Jetzt kostet das Schlagen auf c4 den Läufer ein Tempo.}
     (6. Qc2 {Weiß wartet mit dem Läufer f1, damit du auf c4 kein Tempo gewinnst.}
      Bd6 {Der Läufer nimmt eine aktive Diagonale und unterstützt später e5.}
      7. Bd3 {Weiß entwickelt den Läufer nun doch.}
      O-O {Erst den König sichern.}
      8. O-O {Beide Seiten sind fast fertig entwickelt.}
      dxc4 {Jetzt schlagen, da der Läufer gezogen hat.}
      9. Bxc4 {Weiß holt den Bauern zurück.}
      b5 {Mit Tempo gegen den Läufer gewinnst du Raum und machst b7 für deinen Läufer frei.})
   6... dxc4 {Du schlägst, sobald der Läufer gezogen hat. Er muss nun ein zweites Mal ziehen.}
   7. Bxc4 {Weiß holt den Bauern zurück.}
   b5 {[Meraner Variante] Mit Tempo gegen den Läufer gewinnst du Raum am Damenflügel.}
   8. Bd3 {Der Läufer geht auf seine beste Diagonale zurück. Weiß will e4 spielen.}
   Bb7 {Der Läufer kommt auf die lange Diagonale. Noch steht c6 im Weg, deshalb ist c5 dein nächstes Ziel.}
   9. O-O {Weiß rochiert und bereitet e4 vor.}
   a6 {Deckt b5, damit c5 möglich wird, ohne dass der Bauer b5 hängt.}
   10. e4 {Weiß nimmt sich das Zentrum und droht e5 gegen deinen Springer.}
   c5 {Der Befreiungsschlag: Du greifst d4 an und öffnest die Diagonale deines Läufers b7.})
  (3. cxd5 {[Abtauschvariante] Weiß tauscht sofort. Die Bauernstruktur wird symmetrisch, es geht um die c-Linie und um schnelle Entwicklung.}
   cxd5 {Mit dem c-Bauern zurückschlagen. Das hält die Struktur symmetrisch und macht c6 für den Springer frei.}
   4. Nc3 {Weiß entwickelt und greift d5 an.}
   Nf6 {Deckt d5 und entwickelt.}
   5. Nf3 {Weiß entwickelt den zweiten Springer.}
   Nc6 {Der Springer steht auf c6 am besten, weil der c-Bauer schon getauscht ist.}
   6. Bf4 {Der Läufer kommt heraus, bevor e3 ihn einsperrt.}
   Bf5 {Du machst es genauso: erst der Läufer, dann e6.}
   7. e3 {Weiß öffnet den Läufer f1.}
   e6 {Öffnet deinen Läufer f8. Alle Leichtfiguren finden gute Felder.}
   8. Bd3 {Weiß bietet den Tausch der weißfeldrigen Läufer an.}
     (8. Bb5 {Weiß fesselt den Springer c6 und droht, mit Se5 und Da4 den Druck zu erhöhen.}
      Nd7 {Der Springer bewacht e5, damit Weiß den Druck auf c6 nicht mit Se5 verstärken kann.}
      9. Qa4 {Dame und Läufer greifen gemeinsam c6 an.}
      Rc8 {Der Turm deckt den Springer c6.}
      10. O-O {Weiß rochiert und will einen Turm nach c1 bringen.}
      a6 {Du befragst den Läufer b5: tauschen oder zurückziehen.}
      11. Bxc6 {Weiß tauscht den Läufer gegen den Springer.}
      Rxc6 {Mit dem Turm schlagen. So bleibt deine Bauernstruktur intakt und du hast das Läuferpaar.})
   8... Bxd3 {Du tauschst. Die Stellung bleibt symmetrisch und ausgeglichen.}
   9. Qxd3 {Die Dame schlägt zurück.}
   Bd6 {Du bietest auch den Tausch der zweiten Läufer an.}
   10. Bxd6 {Weiß tauscht.}
   Qxd6 {Die Dame steht auf d6 gut und kontrolliert e5.}
   11. O-O {Weiß rochiert.}
   O-O {Die Stellung ist völlig ausgeglichen. Stelle die Türme auf die c-Linie.})
3... Nf6 {Du entwickelst den Springer und kontrollierst e4.}
4. Nc3 {Weiß erhöht den Druck auf d5 und bereitet e4 vor. Der Bauer c4 ist dabei ungedeckt.}
  (4. e3 {Weiß deckt c4 solide, sperrt aber den eigenen Läufer c1 ein. Das gibt dir Zeit für deinen Läufer.}
   Bf5 {Der Läufer kommt heraus, bevor du e6 spielst. Genau das ist die Idee der Slawischen Verteidigung.}
   5. Nc3 {Weiß entwickelt und erhöht den Druck auf d5.}
     (5. cxd5 {Weiß tauscht und will sofort mit Db3 den Bauern b7 angreifen.}
      cxd5 {Mit dem c-Bauern zurückschlagen.}
      6. Qb3 {Die Dame greift b7 an, weil dein Läufer c8 gezogen hat.}
      Qc7 {Die Dame deckt b7 und nimmt die offene c-Linie.}
      7. Nc3 {Weiß entwickelt mit Druck auf d5.}
      e6 {Stützt d5 und öffnet den Läufer f8.}
      8. Bd2 {Weiß macht c1 für den Turm frei.}
      Nc6 {Entwicklung. Der Springer nimmt b4 unter Kontrolle.})
   5... e6 {Jetzt schließt du die Kette. Der Läufer steht bereits draußen.}
   6. Nh4 {Weiß jagt deinen Läufer, um ihn gegen den Springer zu tauschen und das Läuferpaar zu bekommen.}
     (6. Bd3 {Weiß bietet den Läufertausch an.}
      Bxd3 {Du tauschst. Dein Läufer hat seine Aufgabe erfüllt.}
      7. Qxd3 {Die Dame schlägt zurück.}
      Nbd7 {Entwicklung. Der Springer unterstützt später c5 oder e5.}
      8. O-O {Weiß rochiert.}
      Be7 {Bescheidene, sichere Entwicklung. Danach folgt die Rochade.})
   6... Bg6 {Der Läufer zieht sich zurück. Tauscht Weiß auf g6, bekommst du die halboffene h-Linie.}
   7. Nxg6 {Weiß nimmt sich das Läuferpaar.}
   hxg6 {Zur Mitte hin schlagen. Dein Turm h8 hat jetzt eine halboffene Linie.}
   8. Bd3 {Weiß entwickelt den Läufer.}
   Nbd7 {Der Springer kommt ins Spiel und unterstützt e5 oder c5.}
   9. O-O {Weiß rochiert kurz.}
   Bd6 {Der Läufer steht aktiv und zielt auf h2. Deine Stellung ist sehr solide.})
4... dxc4 {Du schlägst den ungedeckten Bauern. Weiß muss Zeit aufwenden, um ihn zurückzubekommen, und du nutzt sie für Lf5.}
  (4... e6 {[Halbslawisch] Eine gute Alternative: Du stützt d5 doppelt und lässt den Läufer c8 vorerst zu Hause. Später kommt er über b7 ins Spiel.}
   5. e3 {Weiß deckt c4 und öffnet den Läufer f1.}
   Nbd7 {Der Springer unterstützt später c5 oder e5 und hält sich flexibel.})
5. a4 {Weiß verhindert b5, womit du den Bauern c4 festhalten könntest. Dafür wird das Feld b4 dauerhaft schwach.}
  (5. e3 {Weiß will den Bauern sofort mit dem Läufer zurückholen und verzichtet auf a4.}
   b5 {Du deckst den Bauern c4 und zwingst Weiß, etwas dafür zu tun.}
   6. a4 {Weiß greift die Bauernkette sofort an.}
   b4 {Der Bauer zieht mit Tempo gegen den Springer c3 vorbei.}
   7. Na2 {Der Springer weicht aus und greift b4 an.}
   e6 {Deckt b4 mit dem Läufer f8 und öffnet den Königsflügel.}
   8. Bxc4 {Weiß hat den Bauern zurück, aber der Springer a2 steht abseits.}
   Bb7 {Der Läufer nimmt die lange Diagonale. Später befreist du ihn mit c5.}
   9. O-O {Weiß rochiert.}
   Be7 {Ruhige Entwicklung.}
   10. Qe2 {Weiß bereitet e4 und Td1 vor.}
   O-O {Dein König steht sicher. Als Nächstes folgen Sbd7 und c5.})
  (5. e4 {[Geller-Gambit] Weiß nimmt sich das ganze Zentrum und opfert den Bauern c4 für Angriff. Du darfst den Bauern behalten, musst aber genau spielen.}
   b5 {Du deckst den Bauern c4.}
   6. e5 {Weiß vertreibt deinen Springer.}
   Nd5 {Der Springer steht im Zentrum sehr gut.}
   7. a4 {Weiß greift deine Bauernkette an.}
   e6 {Stützt den Springer d5 und öffnet den Läufer f8.}
   8. axb5 {Weiß öffnet die a-Linie.}
   Nxc3 {Erst den Springer tauschen, damit du auf b5 mit dem c-Bauern zurückschlagen kannst.}
   9. bxc3 {Weiß schlägt zurück.}
   cxb5 {Du hast einen gesunden Mehrbauern am Damenflügel. Dafür ist dein Königsflügel noch nicht entwickelt.}
   10. Ng5 {Weiß geht zum Angriff über und droht Dh5 oder Df3 mit Druck auf f7.}
   Bb7 {Der Läufer deckt die lange Diagonale und nimmt Df3 die Wirkung.}
   11. Qh5 {Dame und Springer greifen gemeinsam f7 an.}
   g6 {Vertreibt die Dame. Danach hält der König f7 allein.}
   12. Qg4 {Die Dame bleibt am Königsflügel und schaut auf e6.}
   Be7 {Der Läufer befragt den Springer g5 und bereitet deine Entwicklung vor.})
5... Bf5 {Der Läufer kommt heraus und verhindert e4. Das ist der Kern der Slawischen Verteidigung.}
6. e3 {Weiß öffnet dem Läufer f1 den Weg, um c4 zurückzuholen.}
  (6. Ne5 {Weiß will den Bauern c4 mit dem Springer zurückholen und danach mit f3 und e4 das Zentrum besetzen.}
   Nbd7 {Du befragst sofort den starken Springer e5.}
   7. Nxc4 {Weiß hat den Bauern zurück. Der Springer zielt auf d6 und e5.}
   Qc7 {Die Dame bereitet den Befreiungszug e5 vor.}
   8. g3 {Weiß will die Läufer nach f4 und g2 entwickeln und deiner Dame auf der Diagonale gegenübertreten.}
   e5 {Der Befreiungszug. Du öffnest das Zentrum, solange Weiß noch nicht rochiert hat.}
   9. dxe5 {Weiß schlägt.}
   Nxe5 {Der Springer schlägt zurück.}
   10. Bf4 {Weiß fesselt den Springer e5 an deine Dame.}
   Nfd7 {Der zweite Springer deckt den ersten.}
   11. Bg2 {Weiß entwickelt und will rochieren.}
   f6 {Der Bauer stützt den Springer e5 dauerhaft, damit deine Figuren wieder frei werden.})
6... e6 {Du öffnest den Läufer f8. Der Läufer f5 steht bereits vor der Bauernkette.}
7. Bxc4 {Weiß hat den Bauern zurück und will mit De2 und e4 das Zentrum erobern.}
Bb4 {Der Läufer besetzt das Feld, das a4 geschwächt hat, und bindet den Springer c3. Das erschwert e4.}
8. O-O {Weiß rochiert und bereitet De2 und e4 vor.}
Nbd7 {Die letzte Leichtfigur kommt ins Spiel. Der Springer unterstützt c5 und e5.}
9. Qe2 {Die Dame unterstützt den Vorstoß e4, der mit Tempo deinen Läufer f5 angreifen würde.}
  (9. Nh4 {Weiß jagt deinen Läufer, um das Läuferpaar zu bekommen.}
   Bg6 {Der Läufer zieht sich zurück und lässt sich notfalls tauschen.}
   10. Nxg6 {Weiß tauscht den Springer gegen deinen Läufer.}
   hxg6 {Zur Mitte hin schlagen. Deine Stellung bleibt fest und der Punkt h7 ist kein Thema mehr.}
   11. Qc2 {Die Dame unterstützt e4.}
   O-O {König in Sicherheit.}
   12. Rd1 {Der Turm stellt sich deiner Dame gegenüber.}
   Qe7 {Die Dame verlässt die d-Linie und verbindet die Türme. Als Nächstes kommt e5 oder c5.})
9... Bg6 {Vorbeugung: Der Läufer geht aus der Schusslinie, damit e4 kein Tempo gewinnt.}
10. e4 {Weiß hat das Zentrum besetzt. Der Bauer e4 ist tabu: Nach Lxc3 und Sxe4 hätte Weiß mit La3 starken Angriff, weil du nicht mehr rochieren kannst.}
O-O {König in Sicherheit, bevor sich das Zentrum öffnet.}
11. Bd3 {Weiß deckt e4 zusätzlich und stellt sich deinem Läufer g6 gegenüber.}
Bh5 {Der Läufer fesselt den Springer f3 an die Dame. Das erhöht den Druck auf d4.}
12. e5 {Weiß gewinnt Raum und vertreibt deinen Springer.}
Nd5 {Der Springer besetzt das schöne Feld d5 vor dem Bauern.}
13. Nxd5 {Weiß tauscht den starken Springer ab.}
cxd5 {Mit dem c-Bauern zurück. So ist die c-Linie für deine Türme offen und dein Zentrum fest.}
14. Qe3 {Die Dame verlässt die Fesselung und schaut zum Königsflügel. Weiß möchte Sg5 spielen.}
Be7 {Der Läufer kehrt zurück und nimmt g5 unter Kontrolle. Dein Spiel läuft über die c-Linie.}
`
  });

  O.push({
    id: 'koenigsindisch', name: 'Königsindische Verteidigung', side: 'b', eco: 'E60–E99', level: 3,
    tags: ['Dynamisch', 'Königsangriff', 'Anspruchsvoll'],
    summary: 'Du überlässt Weiß zunächst das Zentrum, greifst es mit e5 an und stürmst danach am Königsflügel.',
    idea: 'Du baust dich mit Sf6, g6, Lg7, d6 und kurzer Rochade auf und lässt Weiß ein breites Bauernzentrum errichten. Dann greifst du es mit e5 an. Schließt Weiß das Zentrum mit d5, ist die Rollenverteilung klar: Weiß spielt am Damenflügel, du greifst mit f5 und einem Bauernsturm am Königsflügel an.',
    plans: [
      'Bei geschlossenem Zentrum: Springer von f6 wegziehen, f5 spielen, dann f4, g5 und g4. Dein Angriff zielt direkt auf den weißen König.',
      'Der Springer c6 wandert über e7 an den Königsflügel und unterstützt von dort den Angriff.',
      'Am Damenflügel verzögerst du den weißen Vormarsch mit a5 und stellst einen Springer nach c5 oder a6.',
      'Tauscht Weiß auf e5, ist das Feld d4 dein Ziel: Springer und Läufer g7 arbeiten dann auf den schwarzen Feldern.',
      'Gegen ruhige Aufbauten mit Lf4 bereitest du e5 mit d6, Sbd7 und De8 vor.'
    ],
    watch: [
      'Dein Läufer g7 ist dein wichtigster Angreifer und Verteidiger. Tausche ihn nicht ohne Not und gib einem weißen Läufer auf h6 keine Gelegenheit dazu.',
      'Bei geschlossenem Zentrum kostet zögerliches Spiel die Partie: Weiß bricht am Damenflügel durch, wenn dein Angriff am Königsflügel nicht rechtzeitig rollt.',
      'Den Vorstoß e5 musst du vorbereiten. Prüfe vorher, ob nach dxe5 dxe5 der Bauer e5 gedeckt ist oder du ihn über Sxe4 zurückbekommst.',
      'Schachprogramme bewerten königsindische Stellungen meist etwas günstiger für Weiß, weil er mehr Raum hat. In der Praxis entscheidet, wer seinen Angriff besser kennt – eine Eröffnung für Kämpfer.',
    ],
    pgn: `
1. d4 {Weiß besetzt das Zentrum mit dem Damenbauern.}
Nf6 {Du entwickelst den Springer und verhinderst e4, ohne dich im Zentrum schon festzulegen.}
2. c4 {Weiß gewinnt Raum und kontrolliert d5. Der Springer kann jetzt hinter dem Bauern nach c3.}
  (2. Nf3 {Weiß entwickelt zuerst den Springer und hält sich offen, ob c4 oder ein ruhiger Aufbau folgt.}
   g6 {Dein Aufbau bleibt derselbe: Der Läufer kommt nach g7.}
   3. Bf4 {[Londoner System] Weiß stellt den Läufer vor die Bauernkette und baut sich mit e3 und c3 fest auf. Dein Ziel ist der Vorstoß e5, der diesen Läufer angreift.}
     (3. c4 {Weiß lenkt doch noch in die üblichen Wege ein.}
      Bg7 {Der Läufer besetzt die lange Diagonale.})
   3... Bg7 {Der Läufer nimmt die lange Diagonale.}
   4. e3 {Weiß stützt d4 und öffnet den Läufer f1.}
   O-O {König in Sicherheit.}
   5. Be2 {Bescheidene Entwicklung. Weiß will rochieren und abwarten.}
   d6 {Der Bauer kontrolliert e5 und bereitet den Vorstoß e5 vor.}
   6. O-O {Weiß hat den König gesichert.}
   Nbd7 {Der Springer unterstützt e5.}
   7. h3 {Weiß schafft dem Läufer f4 ein Rückzugsfeld auf h2.}
   Qe8 {Die Dame unterstützt e5 von hinten. Der Springer f6 bleibt dabei frei beweglich.}
   8. c4 {Weiß gewinnt Raum im Zentrum.}
   e5 {Der Vorstoß gelingt mit Tempo gegen den Läufer f4. Nach dxe5 dxe5 kann Weiß e5 nicht nehmen, weil deine Dame dahintersteht.}
   9. Bh2 {Der Läufer zieht sich zurück und schaut weiter auf e5.}
   Qe7 {Die Dame verlässt die Grundreihe, verbindet die Türme und unterstützt später e4.})
  (2. Bf4 {[Londoner System] Weiß entwickelt den Läufer sofort und baut sich mit e3 und Sf3 fest auf.}
   g6 {Du bleibst bei deinem Aufbau.}
   3. e3 {Weiß stützt d4.}
   Bg7 {Der Läufer nimmt die lange Diagonale.}
   4. Nf3 {Damit ist derselbe Aufbau wie nach 2.Sf3 erreicht.}
   O-O {König in Sicherheit.})
2... g6 {[Königsindisch] Du bereitest das Fianchetto vor: Der Läufer soll von g7 aus auf das weiße Zentrum drücken.}
3. Nc3 {Weiß entwickelt und bereitet e4 vor.}
  (3. Nf3 {Weiß entwickelt den Königsspringer zuerst. Oft folgt g3 mit einem eigenen Fianchetto.}
   Bg7 {Der Läufer besetzt die lange Diagonale.}
   4. g3 {[Fianchetto-System] Weiß stellt seinen Läufer ebenfalls auf die lange Diagonale. Sein König steht dort sehr sicher, dein Königsangriff hat es schwer. Du spielst deshalb im Zentrum.}
     (4. Nc3 {Weiß kehrt zum Aufbau mit Sc3 und e4 zurück.}
      O-O {Erst rochieren.}
      5. e4 {Weiß errichtet das große Zentrum.}
      d6 {Der Bauer kontrolliert e5 und hindert Weiß an e5.})
   4... O-O {König in Sicherheit.}
   5. Bg2 {Der weiße Läufer steht deinem Läufer g7 spiegelbildlich gegenüber.}
   d6 {Bereitet e5 vor.}
   6. O-O {Beide Könige stehen sicher.}
   Nbd7 {Der Springer unterstützt e5.}
   7. Nc3 {Weiß entwickelt und kontrolliert d5 und e4.}
   e5 {Du greifst das Zentrum an.}
   8. e4 {Weiß stützt das Zentrum und hält die Spannung.}
   exd4 {Du öffnest das Zentrum. So werden die e-Linie und die Diagonale deines Läufers g7 frei.}
   9. Nxd4 {Der Springer steht zentral, dafür ist der Bauer e4 jetzt ein Angriffsziel.}
   Re8 {Der Turm drückt auf e4.}
   10. h3 {Weiß nimmt dir das Feld g4 und bereitet Le3 vor.}
   Nc5 {Der Springer greift e4 ein zweites Mal an und steht auf c5 aktiv.}
   11. Re1 {Weiß deckt e4.}
   a5 {Sichert den Springer c5 gegen b4. Dein Figurenspiel hält das weiße Zentrum in Schach.})
3... Bg7 {Der Läufer steht auf der langen Diagonale und zielt auf d4.}
4. e4 {Weiß errichtet ein breites Bauernzentrum. Das ist gewollt: Du wirst es gleich angreifen.}
d6 {Der Bauer hindert Weiß an e5 und bereitet deinen eigenen Vorstoß e5 vor.}
5. Nf3 {[Klassisches System] Weiß entwickelt natürlich und will mit Le2 und Rochade fortsetzen.}
  (5. f3 {[Sämisch-System] Weiß stützt e4 mit einem Bauern, will Le3 und Dd2 spielen, lang rochieren und dich mit g4 und h4 angreifen.}
   O-O {König in Sicherheit.}
   6. Be3 {Der Läufer stützt d4 und bereitet Dd2 mit der Idee Lh6 vor.}
   e5 {Der typische Angriff auf das Zentrum.}
   7. d5 {Weiß schließt das Zentrum. Danach wird an den Flügeln gespielt.}
     (7. Nge2 {Weiß hält die Spannung im Zentrum aufrecht und deckt d4 ein weiteres Mal.}
      c6 {Du bereitest Gegenspiel am Damenflügel vor und nimmst d5 unter Kontrolle.}
      8. Qd2 {Weiß stellt die Batterie für Lh6 auf und bereitet die lange Rochade vor.}
      Nbd7 {Entwicklung. Der Springer hält e5.}
      9. O-O-O {Weiß rochiert lang. Jetzt wird auf entgegengesetzten Flügeln angegriffen.}
      a6 {Bereitet b5 vor: Dein Angriff am Damenflügel richtet sich direkt gegen den weißen König.})
   7... Nh5 {Der Springer macht den f-Bauern frei und schaut nach f4.}
   8. Qd2 {Weiß bereitet die lange Rochade vor.}
   f5 {Dein Hebel am Königsflügel.}
   9. O-O-O {Weiß rochiert lang und bringt den König aus der Angriffszone.}
   Nd7 {Der Springer entwickelt sich und hat die Felder c5 und f6 im Blick.}
   10. Bd3 {Weiß deckt e4.}
   Nc5 {Der Springer greift den Läufer d3 an.}
   11. Bc2 {Der Läufer weicht aus und bleibt auf der Diagonale.}
   a6 {Bereitet b5 vor. Weil der weiße König lang rochiert hat, greifst du am Damenflügel an.})
  (5. f4 {[Vierbauernangriff] Weiß stellt vier Bauern ins Zentrum und will dich überrollen. Ein so breites Zentrum ist aber auch ein Angriffsziel.}
   O-O {Erst den König sichern.}
   6. Nf3 {Weiß entwickelt und stützt e5 und d4.}
   c5 {Du greifst das Zentrum von der Seite an. Gegen den Vierbauernangriff ist das wirksamer als e5.}
   7. d5 {Weiß gewinnt Raum und schließt die Diagonale deines Läufers vorerst.}
     (7. dxc5 {Weiß schlägt und hofft auf einen Mehrbauern.}
      Qa5 {Die Dame fesselt den Springer c3 und droht Sxe4. Schlägt Weiß auf d6, folgt Sxe4 mit Vorteil für dich.}
      8. Bd3 {Weiß deckt e4.}
      Qxc5 {Du hast den Bauern zurück. Deine Dame verhindert vorerst die kurze Rochade von Weiß.}
      9. Qe2 {Weiß bereitet Le3 vor, um deine Dame zu vertreiben und dann zu rochieren.}
      Nc6 {Entwicklung mit Blick auf d4.})
   7... e6 {Du greifst die Spitze der Bauernkette an und öffnest die e-Linie.}
   8. Be2 {Weiß entwickelt und will rochieren.}
   exd5 {Du öffnest die e-Linie.}
   9. cxd5 {Weiß behält eine Bauernmehrheit im Zentrum und möchte e5 durchsetzen.}
   Bg4 {Der Läufer wird gegen den Springer f3 getauscht, der den Vorstoß e5 unterstützt.}
   10. O-O {Weiß rochiert.}
   Nbd7 {Der Springer kontrolliert e5.}
   11. Re1 {Der Turm unterstützt den Vorstoß e5.}
   Re8 {Dein Turm hält dagegen.}
   12. h3 {Weiß befragt den Läufer.}
   Bxf3 {Du tauschst wie geplant: Der Springer kann den Vorstoß e5 nicht mehr unterstützen.}
   13. Bxf3 {Weiß hat das Läuferpaar, aber e5 ist fest in deiner Hand.}
   Qa5 {Die Dame wird aktiv und unterstützt den Bauernvormarsch b5 am Damenflügel.})
  (5. Be2 {Weiß entwickelt erst den Läufer. Meist führt das in dieselben Stellungen wie Sf3.}
   O-O {König in Sicherheit.}
   6. Nf3 {Damit ist die Hauptstellung des klassischen Systems erreicht.}
   e5 {Der Angriff auf das Zentrum.})
5... O-O {König in Sicherheit, bevor du im Zentrum zuschlägst.}
6. Be2 {Weiß entwickelt bescheiden und bereitet die Rochade vor.}
e5 {Der Schlüsselzug. Der Bauer e5 hängt nur scheinbar: Nach dxe5 dxe5 und Damentausch scheitert Sxe5 an Sxe4.}
7. O-O {Weiß rochiert und hält die Spannung im Zentrum aufrecht.}
  (7. d5 {[Petrosjan-System] Weiß schließt das Zentrum sofort und will mit Lg5 deinen Springer f6 fesseln, um f5 zu erschweren.}
   a5 {Du sicherst das Feld c5 für einen Springer und bremst den Vormarsch b4.}
   8. Bg5 {Die Fesselung soll deinen Plan f5 verzögern.}
   h6 {Du befragst den Läufer sofort.}
   9. Bh4 {Weiß hält die Fesselung aufrecht.}
   Na6 {Der Springer geht über a6 nach c5.}
   10. Nd2 {Weiß deckt e4 und will am Damenflügel vorgehen.}
   Qe8 {Die Dame verlässt die Fesselung. Jetzt kann der Springer f6 ziehen.}
   11. O-O {Weiß rochiert.}
   Nh7 {Der Springer macht dem f-Bauern Platz. Als Nächstes kommt f5.})
  (7. dxe5 {[Abtauschvariante] Weiß tauscht die Damen und hofft auf ein leicht besseres Endspiel. Für dich ist das ungefährlich.}
   dxe5 {Du schlägst zurück.}
   8. Qxd8 {Der Damentausch.}
   Rxd8 {Jetzt hängt e5 nur scheinbar: Auf Sxe5 folgt Sxe4.}
   9. Bg5 {Weiß fesselt den Springer f6 an den Turm d8 und droht Sd5.}
   Re8 {Der Turm verlässt die Fesselung und deckt e5.}
   10. Nd5 {Der Springer greift f6 und c7 an.}
   Nxd5 {Du tauschst den lästigen Springer ab.}
   11. cxd5 {Weiß schlägt zurück und bekommt Druck auf der c-Linie gegen c7.}
   c6 {Du greifst den Bauern d5 an und löst das Problem des Bauern c7 sofort.}
   12. Bc4 {Weiß deckt d5.}
   cxd5 {Du tauschst.}
   13. Bxd5 {Der Läufer steht aktiv im Zentrum.}
   Nd7 {Der Springer entwickelt sich und will über b6 oder f6 den Läufer d5 befragen. Das Endspiel ist ausgeglichen.})
  (7. Be3 {[Gligorić-System] Weiß stützt d4 und hält sich alle Möglichkeiten im Zentrum offen.}
   Ng4 {Du greifst den Läufer e3 sofort an.}
   8. Bg5 {Der Läufer weicht mit Tempo gegen deine Dame aus.}
   f6 {Du blockst und greifst den Läufer erneut an.}
   9. Bh4 {Der Läufer bleibt auf der Diagonale.}
   Nc6 {Du erhöhst den Druck auf d4.}
   10. d5 {Weiß schließt das Zentrum und vertreibt den Springer.}
   Ne7 {Der Springer geht wie üblich an den Königsflügel.}
   11. Nd2 {Weiß greift den Springer g4 an.}
   Nh6 {Der Springer zieht sich zurück und kann später über f7 wieder eingreifen. Der Weg für f5 ist frei.})
7... Nc6 {Du erhöhst den Druck auf d4 und zwingst Weiß zu einer Entscheidung im Zentrum.}
  (7... Na6 {Eine solide Alternative: Der Springer strebt nach c5 und du hältst die Spannung im Zentrum, statt d5 zu provozieren.}
   8. Be3 {Weiß stützt d4.}
   Ng4 {Du greifst den Läufer e3 an.}
   9. Bg5 {Der Läufer weicht mit Tempo gegen die Dame aus.}
   Qe8 {Die Dame weicht aus und deckt e5 von hinten.}
   10. dxe5 {Weiß tauscht im Zentrum.}
   dxe5 {Die Bauernstruktur im Zentrum ist geklärt, deine Figuren haben gute Felder.})
8. d5 {Weiß schließt das Zentrum mit Tempo. Jetzt gilt: Weiß greift am Damenflügel an, du am Königsflügel.}
Ne7 {[Mar-del-Plata-Variante] Der Springer geht an den Königsflügel, wo dein Angriff stattfinden wird.}
9. Ne1 {Der Springer geht nach d3, um c5 zu unterstützen, und macht dem f-Bauern Platz.}
  (9. b4 {[Bajonettangriff] Weiß stürmt sofort am Damenflügel und will schnell c5 durchsetzen.}
   Nh5 {Der Springer strebt nach f4 und macht den f-Bauern frei.}
   10. Re1 {Weiß macht f1 für den Läufer frei, falls dein Springer nach f4 kommt.}
   f5 {Dein Hebel am Königsflügel.}
   11. Ng5 {Der Springer zielt auf das Feld e6, das f5 geschwächt hat.}
   Nf6 {Der Springer kehrt zurück, verstärkt den Druck auf e4 und deckt den Königsflügel.}
   12. Bf3 {Weiß deckt e4.}
   c6 {Du greifst die Bauernkette an ihrer Spitze an und nimmst dem Springer g5 den Rückhalt.})
  (9. Nd2 {Der Springer geht über d2 nach c4, um d6 anzugreifen, und deckt e4.}
   a5 {Du bremst den Vormarsch b4.}
   10. a3 {Weiß bereitet b4 trotzdem vor.}
   Nd7 {Der Springer bewacht c5 und macht den f-Bauern frei.}
   11. Rb1 {Der Turm unterstützt b4.}
   f5 {Dein Gegenspiel am Königsflügel beginnt.}
   12. b4 {Weiß kommt am Damenflügel voran.}
   Kh8 {Der König verlässt die Diagonale a2-g8 und macht g8 für eine Figur frei.})
9... Nd7 {Der Springer macht den f-Bauern frei und bewacht c5.}
10. Nd3 {Der Springer unterstützt den Durchbruch c5.}
f5 {Dein Hebel: Du greifst e4 an und beginnst den Aufmarsch am Königsflügel.}
11. Bd2 {Weiß entwickelt den letzten Läufer und will Tc1 und c5 spielen.}
Nf6 {Der Springer kehrt zurück und erhöht den Druck auf e4.}
12. f3 {Weiß stützt e4 dauerhaft. Damit steht die Bauernkette fest und du kannst vorbeiziehen.}
f4 {Du schließt den Königsflügel ab und gewinnst Raum. Dahinter rollen g5, g4 und die Figuren heran.}
13. c5 {Weiß bricht am Damenflügel durch. Ab jetzt zählt, wer schneller ist.}
g5 {Der Bauernsturm beginnt. Dein Ziel ist g4, um den weißen König freizulegen.}
`
  });

  O.push({
    id: 'nimzoindisch', name: 'Nimzo-Indische Verteidigung', side: 'b', eco: 'E20–E59', level: 3,
    tags: ['Positionell', 'Flexibel', 'Anspruchsvoll'],
    summary: 'Du fesselst den Springer c3 mit Lb4, verhinderst e4 und spielst gegen die weißen Doppelbauern.',
    idea: 'Mit Lb4 fesselst du den Springer c3 und kontrollierst so das Feld e4, ohne selbst einen Zentrumsbauern festzulegen. Oft gibst du den Läufer für den Springer und verschaffst Weiß Doppelbauern auf der c-Linie. Dafür bekommt Weiß das Läuferpaar. Du rochierst schnell und wählst erst danach deine Bauernstruktur: d5 und c5 oder d6 und e5.',
    plans: [
      'Gegen Doppelbauern auf c3 und c4: Blockiere mit c5, greife den Bauern c4 mit La6 und Sa5 an und halte die Stellung geschlossen, damit die weißen Läufer nicht wirken.',
      'In offenen Stellungen mit d5 und c5: Nach dem Tausch auf c4 spielst du Dc7 und e5 und befreist so den Läufer c8.',
      'Gegen Dc2 behält Weiß eine gesunde Struktur. Du nutzt deinen Entwicklungsvorsprung mit b6, Lb7 und c5.',
      'Vermeidet Weiß mit 3.Sf3 die Fesselung, spielst du Damenindisch: b6 und Lb7 kontrollieren e4 von der Flanke.'
    ],
    watch: [
      'Tausche auf c3 am besten erst, wenn Weiß mit a3 ein Tempo dafür ausgibt oder wenn dabei Doppelbauern entstehen. Sonst verschenkst du das Läuferpaar.',
      'Nach dem Tausch auf c3 hat Weiß das Läuferpaar. Öffne die Stellung dann nicht leichtfertig.',
      'Gegen einen Läufer auf g5 mit Fesselung deines Springers f6 hilft h6. Vergiss nicht, dass dein Läufer b4 die Fesselung nicht aufheben kann.'
    ],
    pgn: `
1. d4 {Weiß besetzt das Zentrum mit dem Damenbauern.}
Nf6 {Du entwickelst den Springer und verhinderst e4.}
2. c4 {Weiß gewinnt Raum und bereitet Sc3 und e4 vor.}
  (2. Nf3 {Weiß entwickelt zuerst den Springer und hält sich offen, ob c4 folgt.}
   e6 {Du bleibst flexibel und öffnest den Läufer f8.}
   3. Bf4 {[Londoner System] Weiß baut sich mit Lf4, e3 und c3 fest auf und verzichtet auf c4.}
     (3. c4 {Weiß lenkt in die Hauptwege ein. Weil der Springer auf f3 steht und nicht auf c3, gibt es nichts zu fesseln.}
      b6 {[Damenindisch] Der Läufer kommt nach b7 und kontrolliert e4 von dort.})
   3... b6 {Du entwickelst den Läufer nach b7, wo er e4 kontrolliert.}
   4. e3 {Weiß stützt d4 und öffnet den Läufer f1.}
   Bb7 {Der Läufer steht auf der langen Diagonale.}
   5. h3 {Weiß sichert dem Läufer f4 das Rückzugsfeld h2.}
   Be7 {Ruhige Entwicklung, die Rochade ist vorbereitet.}
   6. Bd3 {Der Läufer zielt auf deinen Königsflügel.}
   O-O {König in Sicherheit.}
   7. O-O {Auch Weiß hat rochiert.}
   c5 {Du greifst d4 an und gewinnst Raum am Damenflügel.}
   8. c3 {Weiß stützt d4 mit der Londoner Bauernkette.}
   d6 {Der Bauer nimmt dem Läufer f4 und einem Springer das Feld e5. Danach folgt Sbd7.})
2... e6 {Du öffnest den Läufer f8 und hältst dir beide Wege offen: Lb4 oder d5.}
3. Nc3 {Weiß entwickelt und droht e4 mit einem starken Zentrum.}
  (3. Nf3 {Weiß vermeidet die Fesselung: Auf Lb4+ kann er jetzt einfach mit Ld2 oder Sbd2 dazwischenziehen.}
   b6 {[Damenindisch] Der Läufer kommt nach b7 und kontrolliert e4 von der Flanke aus.}
     (3... Bb4+ {[Bogo-Indisch] Eine einfache Alternative: Du entwickelst den Läufer mit Schach und tauschst ihn gegen den weißen Läufer.}
      4. Bd2 {Weiß stellt den Läufer dazwischen.}
      Bxd2+ {Du tauschst und entwickelst dich danach in Ruhe.}
      5. Qxd2 {Die Dame schlägt zurück, damit der Springer nach c3 kann.}
      O-O {König in Sicherheit.}
      6. Nc3 {Weiß entwickelt und bereitet e4 vor.}
      d5 {Du besetzt das Zentrum und verhinderst e4.}
      7. e3 {Weiß stützt c4 und d4.}
      Qe7 {Die Dame macht d8 für den Turm frei und unterstützt c5 oder e5.})
   4. g3 {Weiß stellt seinen Läufer ebenfalls auf die lange Diagonale, um deinem Läufer entgegenzutreten, der gleich nach b7 kommt.}
     (4. a3 {[Petrosjan-System] Weiß verhindert Lb4 endgültig und will mit Sc3 um e4 kämpfen.}
      Bb7 {Der Läufer kontrolliert e4.}
      5. Nc3 {Weiß droht d5 und e4.}
      d5 {Du besetzt das Zentrum, bevor Weiß e4 spielen kann.}
      6. cxd5 {Weiß tauscht im Zentrum.}
      Nxd5 {Mit dem Springer schlagen. So bleibt die Diagonale deines Läufers b7 offen.}
      7. Qc2 {Die Dame bereitet e4 vor.}
      Nxc3 {Du tauschst, bevor e4 deinen Springer vertreibt.}
      8. bxc3 {Weiß hat ein Bauernzentrum, das du gleich angreifst.}
      Be7 {Entwicklung und Vorbereitung der Rochade.}
      9. e4 {Weiß nimmt sich das Zentrum.}
      O-O {König in Sicherheit.}
      10. Bd3 {Der Läufer zielt auf h7.}
      c5 {Der Angriff auf das Zentrum beginnt.})
     (4. Nc3 {Weiß entwickelt den Springer und lädt zur Fesselung ein.}
      Bb7 {Du bleibst beim damenindischen Aufbau.}
      5. a3 {Weiß verhindert Lb4. Damit ist das Petrosjan-System erreicht.}
      d5 {Du besetzt das Zentrum, bevor Weiß e4 spielen kann.})
     (4. e3 {Weiß entwickelt sich ruhig und will Ld3 und Rochade spielen.}
      Bb7 {Der Läufer kontrolliert e4.}
      5. Bd3 {Der Läufer zielt auf deinen Königsflügel.}
      d5 {Du nimmst dir einen Anteil am Zentrum.}
      6. O-O {Weiß rochiert.}
      Bd6 {Der Läufer steht aktiv und zielt auf h2.}
      7. Nc3 {Weiß entwickelt den Damenspringer.}
      O-O {Beide Seiten sind entwickelt, die Stellung ist ausgeglichen.})
   4... Bb7 {Der Läufer nimmt die lange Diagonale.}
   5. Bg2 {Die beiden Läufer stehen sich gegenüber.}
   Be7 {Ruhige Entwicklung.}
   6. O-O {Weiß rochiert.}
   O-O {König in Sicherheit.}
   7. Nc3 {Weiß droht d5 oder Dc2 nebst e4.}
   Ne4 {Du besetzt e4, bevor Weiß es tut, und bietest Springertausch an.}
   8. Qc2 {Die Dame greift den Springer e4 an.}
   Nxc3 {Du tauschst.}
   9. Qxc3 {Die Dame schlägt zurück und hält die Bauernstruktur intakt.}
   f5 {Der Bauer sichert die Kontrolle über e4.}
   10. b3 {Weiß entwickelt den Läufer nach b2.}
   Bf6 {Der Läufer stellt sich auf die lange Diagonale der weißen Dame gegenüber.}
   11. Bb2 {Weiß deckt die Diagonale.}
   d6 {Der Bauer bereitet Sd7 und später e5 vor.})
3... Bb4 {[Nimzo-Indisch] Du fesselst den Springer c3. Damit ist e4 verhindert, und du drohst, Weiß Doppelbauern zu verschaffen.}
4. e3 {[Rubinstein-System] Weiß entwickelt den Königsflügel in Ruhe und nimmt Doppelbauern in Kauf.}
  (4. Qc2 {[Klassisches System] Die Dame deckt den Springer c3. So schlägt Weiß nach Lxc3 mit der Dame zurück und vermeidet Doppelbauern. Das kostet aber Zeit.}
   O-O {Du nutzt die Zeit für deine Entwicklung.}
   5. a3 {Weiß erzwingt die Entscheidung des Läufers.}
     (5. e4 {Weiß nimmt sich sofort das Zentrum, hinkt aber in der Entwicklung hinterher.}
      d5 {Du antwortest sofort mit einem Gegenstoß im Zentrum.}
      6. e5 {Weiß vertreibt den Springer.}
      Ne4 {Der Springer steht im Zentrum stark und verstärkt den Druck auf c3.}
      7. Bd3 {Weiß greift den Springer e4 an.}
      c5 {Du greifst das Zentrum an, solange der weiße König noch in der Mitte steht.}
      8. Nf3 {Weiß entwickelt und deckt d4.}
      cxd4 {Du öffnest das Zentrum.}
      9. Nxd4 {Der Springer schlägt zurück.}
      Nd7 {Der Springer greift den Bauern e5 an.})
   5... Bxc3+ {Du tauschst. Weiß bekommt das Läuferpaar, du einen Entwicklungsvorsprung.}
   6. Qxc3 {Die Struktur bleibt gesund, aber die Dame hat schon zweimal gezogen.}
   b6 {Der Läufer kommt nach b7 und kontrolliert e4.}
   7. Bg5 {Weiß fesselt den Springer f6.}
   Bb7 {Der Läufer steht auf der langen Diagonale.}
   8. e3 {Weiß entwickelt den Königsflügel.}
     (8. f3 {Weiß nimmt e4 unter Kontrolle und will e4 spielen.}
      h6 {Du befragst den Läufer.}
      9. Bh4 {Weiß hält die Fesselung.}
      d5 {Du besetzt das Zentrum, bevor Weiß e4 spielt.}
      10. e3 {Weiß stützt d4.}
      Nbd7 {Entwicklung. Der Springer deckt f6 und unterstützt c5.})
   8... d6 {Der Bauer macht d7 für den Springer frei und bereitet c5 oder e5 vor.}
   9. Ne2 {Der Springer geht nach c3 oder g3.}
   Nbd7 {Der Springer deckt f6, damit die Fesselung ungefährlich wird.}
   10. Qc2 {Die Dame weicht einem möglichen Se4 aus und kontrolliert selbst das Feld e4.}
   c5 {Du greifst d4 an und öffnest die c-Linie für einen Turm.})
  (4. Nf3 {Weiß entwickelt natürlich und hält sich alles offen.}
   O-O {König in Sicherheit.}
   5. Bg5 {Weiß fesselt deinen Springer f6, so wie du seinen Springer c3 fesselst.}
     (5. e3 {Weiß lenkt in das Rubinstein-System ein.}
      d5 {Du besetzt das Zentrum.}
      6. Bd3 {Weiß entwickelt den Läufer auf sein bestes Feld.}
      c5 {Du greifst d4 an und hältst die Spannung im Zentrum.})
   5... h6 {Du befragst den Läufer sofort.}
   6. Bh4 {Weiß hält die Fesselung aufrecht.}
   c5 {Du greifst d4 an.}
   7. e3 {Weiß stützt d4.}
   cxd4 {Du tauschst im Zentrum.}
   8. exd4 {Weiß schlägt mit dem Bauern zurück und hält das Zentrum.}
   d5 {Jetzt besetzt du das Zentrum.}
   9. Rc1 {Der Turm deckt den Springer c3.}
   dxc4 {Du gibst Weiß einen Einzelbauern auf d4.}
   10. Bxc4 {Weiß hat aktives Figurenspiel als Ausgleich für den Einzelbauern.}
   Nc6 {Entwicklung mit Druck auf d4.}
   11. O-O {Weiß rochiert.}
   Be7 {Der Läufer kehrt zurück und hebt die Fesselung des Springers f6 auf.})
  (4. a3 {[Sämisch-Variante] Weiß zwingt dich sofort zum Tausch. Er nimmt Doppelbauern in Kauf und bekommt dafür das Läuferpaar und ein starkes Zentrum.}
   Bxc3+ {Du tauschst. Die Doppelbauern auf c3 und c4 sind dein langfristiges Ziel.}
   5. bxc3 {Der Bauer c4 kann jetzt nicht mehr von einem Bauern gedeckt werden.}
   c5 {Du legst den Bauern c4 fest, damit er ein Angriffsziel bleibt.}
   6. e3 {Weiß entwickelt den Königsflügel.}
     (6. f3 {Weiß will mit e4 ein großes Zentrum errichten.}
      d5 {Du besetzt das Zentrum, bevor e4 kommt.}
      7. cxd5 {Weiß löst den Doppelbauern auf.}
      Nxd5 {Der Springer steht zentral und greift c3 an.}
      8. dxc5 {Weiß nimmt einen Bauern, seine Struktur ist danach aber zerrissen.}
      Qa5 {Die Dame greift c3 und c5 gleichzeitig an.}
      9. e4 {Weiß vertreibt den Springer.}
      Ne7 {Der Springer zieht sich zurück und kann später nach c6.}
      10. Be3 {Weiß deckt c5.}
      O-O {König in Sicherheit. Du hast Druck auf die schwachen weißen Bauern am Damenflügel.})
   6... Nc6 {Entwicklung. Der Springer kann später nach a5 gehen und c4 angreifen.}
   7. Bd3 {Weiß entwickelt den Läufer und bereitet e4 vor.}
   O-O {König in Sicherheit.}
   8. Ne2 {Der Springer lässt dem f-Bauern den Weg frei.}
   b6 {Der Läufer soll nach a6 und den Bauern c4 angreifen.}
   9. e4 {Weiß nimmt sich das Zentrum und droht Lg5 mit lästiger Fesselung.}
   Ne8 {Capablancas Idee: Der Springer weicht der Fesselung aus und kann f5 unterstützen.}
   10. O-O {Weiß rochiert und plant f4 mit Angriff.}
   Ba6 {Der Läufer greift c4 an. Mit Sa5 kommt gleich ein zweiter Angreifer dazu.}
   11. f4 {Weiß stürmt am Königsflügel.}
   f5 {Du stoppst den Bauernsturm. Der weiße Angriff ist gebremst, der Bauer c4 bleibt schwach.})
  (4. f3 {Weiß will sofort e4 spielen.}
   d5 {Du verhinderst e4.}
   5. a3 {Weiß befragt den Läufer.}
   Bxc3+ {Du tauschst und gibst Weiß Doppelbauern.}
   6. bxc3 {Weiß hat das Läuferpaar und will das Zentrum öffnen.}
   c5 {Du greifst das Zentrum sofort an.})
  (4. Bg5 {[Leningrader Variante] Weiß fesselt seinerseits deinen Springer f6.}
   h6 {Du befragst den Läufer.}
   5. Bh4 {Weiß hält die Fesselung.}
   c5 {Du greifst d4 an.}
   6. d5 {Weiß gewinnt Raum im Zentrum.}
   d6 {Der Bauer bereitet e5 vor.}
   7. e3 {Weiß stützt d5 und entwickelt.}
   Bxc3+ {Jetzt tauschst du: Die weißen Doppelbauern stehen fest.}
   8. bxc3 {Weiß hat das Läuferpaar, aber die Stellung ist geschlossen.}
   e5 {Du schließt das Zentrum. In geschlossenen Stellungen sind deine Springer den weißen Läufern ebenbürtig.})
4... O-O {König in Sicherheit. Du legst dich im Zentrum noch nicht fest.}
5. Bd3 {Der Läufer nimmt seine beste Diagonale und zielt auf h7.}
  (5. Ne2 {Der Springer deckt c3, damit Weiß nach Lxc3 keine Doppelbauern bekommt. Dafür steht er dem Läufer f1 im Weg.}
   d5 {Du besetzt das Zentrum.}
   6. a3 {Weiß befragt den Läufer.}
   Be7 {Der Läufer zieht sich zurück. Ein Tausch auf c3 würde hier nichts einbringen.}
   7. cxd5 {Weiß tauscht im Zentrum.}
   exd5 {Du schlägst mit dem Bauern zurück und öffnest den Läufer c8.}
   8. Nf4 {Der Springer drückt auf d5.}
   c6 {Stützt d5 zuverlässig.}
   9. Bd3 {Weiß entwickelt den Läufer.}
   Re8 {Der Turm nimmt die halboffene e-Linie.})
  (5. Nf3 {Weiß entwickelt zuerst den Springer.}
   d5 {Du besetzt das Zentrum.}
   6. Bd3 {Damit ist die Hauptstellung erreicht.}
   c5 {Du greifst d4 an und hältst die Spannung im Zentrum.})
5... d5 {Du besetzt das Zentrum und greifst c4 an.}
6. Nf3 {Weiß entwickelt und will rochieren.}
c5 {Du greifst auch d4 an. Im Zentrum hängt jetzt alles an der Spannung zwischen den vier Bauern.}
7. O-O {Weiß rochiert. Beide Seiten halten die Spannung.}
Nc6 {Entwicklung mit Druck auf d4.}
8. a3 {Weiß befragt den Läufer.}
Bxc3 {Du tauschst und gibst Weiß das Läuferpaar. Dafür wird seine Bauernstruktur geschwächt.}
9. bxc3 {Weiß hat ein starkes Bauernzentrum und zwei Läufer.}
dxc4 {Du lenkst den Läufer nach c4 ab und bereitest e5 vor.}
10. Bxc4 {Weiß holt den Bauern zurück.}
Qc7 {Die Dame unterstützt e5 und schaut auf den Läufer c4.}
11. Bd3 {Der Läufer geht aus der c-Linie und kontrolliert e4.}
  (11. Ba2 {Der Läufer bleibt auf der Diagonale nach f7 und geht deiner Dame aus dem Weg.}
   e5 {Der Befreiungszug.}
   12. h3 {Weiß verhindert Lg4.}
   e4 {Du vertreibst den Springer f3 und gewinnst Raum am Königsflügel.}
   13. Nh2 {Der Springer will über g4 zurück ins Spiel.}
   Bf5 {Der Läufer deckt e4 und kontrolliert g4.})
11... e5 {Der Befreiungszug: Der Läufer c8 wird frei und du drohst e4 mit Gabel auf Läufer d3 und Springer f3.}
12. Qc2 {Die Dame zielt auf h7 und überwacht e4: Auf e4 könnte Weiß jetzt mit Lxe4 antworten.}
Re8 {Der Turm stützt e5 und macht die Drohung e4 wieder wahr, weil er nach einem Abtausch auf e4 das letzte Wort hätte.}
13. Nxe5 {Weiß löst die Spannung auf.}
Nxe5 {Du schlägst zurück.}
14. dxe5 {Weiß tauscht weiter.}
Qxe5 {Deine Dame steht zentral, alle Figuren haben freie Bahn. Weiß hat das Läuferpaar, du die gesündere Bauernstruktur.}
`
  });
})(typeof self !== 'undefined' ? self : globalThis);
