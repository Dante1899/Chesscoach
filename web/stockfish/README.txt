Stockfish (WebAssembly) – mitgeliefertes Fremdprogramm / bundled third-party program
===================================================================================

DEUTSCH

Dieser Ordner enthält das Schachprogramm Stockfish in der Fassung „Stockfish.js“ (WebAssembly),
unverändert so, wie es vom Hersteller veröffentlicht wurde. Es ist NICHT Teil des Schachcoach-Quelltexts,
sondern ein eigenständiges Programm mit eigener Lizenz:

  Programm        Stockfish 19 Lite WASM (Stockfish.js 19, einzelner Rechenfaden, kleines NNUE-Netz
                  nn-61e7af4bb97d, im Programm enthalten)
  Lizenz          GNU General Public License, Version 3 (GPL-3.0) – voller Wortlaut in COPYING.txt
  Urheber         Stockfish: T. Romstad, M. Costalba, J. Kiiski, G. Linscott und weitere Mitwirkende
                  Stockfish.js: Nathan Rugg / Chess.com, LLC; Netz: Chris Bao (sscg13)
  Bezogen von     npm-Paket „stockfish“, Version 19.0.2 (https://www.npmjs.com/package/stockfish),
                  daraus bin/stockfish-19-lite-single.js und bin/stockfish-19-lite-single.wasm
                  sowie Copying.txt (hier COPYING.txt)
  Quelltext       Der vollständige zugehörige Quelltext samt Bauanleitung (build.js, Emscripten):
                  https://github.com/nmrugg/stockfish.js – Marke v19.0.2
                  (Stand 6ab3d63f7fe06d609b113f1caff2eac039542843)
                  Ursprungsprojekt: https://github.com/official-stockfish/Stockfish – Marke sf_19

  Dateien         stockfish-19-lite-single.js      28 360 Bytes
                  SHA-256 2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c
                  stockfish-19-lite-single.wasm 1 845 971 Bytes
                  SHA-256 ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de
  Änderungen      keine – beide Dateien sind Byte für Byte die des npm-Pakets.

Wie der Schachcoach das Programm benutzt: Stockfish läuft als getrenntes Programm in einem eigenen
Web Worker. Der Schachcoach (web/js/sf-client.js) tauscht mit ihm ausschließlich Textzeilen des
offenen UCI-Protokolls aus („position …“, „go depth …“, „info … score cp … pv …“, „bestmove …“).
Es wird kein Stockfish-Code in den Schachcoach eingebunden und umgekehrt. Ohne diesen Ordner läuft
der Schachcoach unverändert mit seinem eigenen Rechenkern weiter.

Wer dieses Programm weitergibt (auch als Teil eines App-Pakets), muss die Bedingungen der GPL-3.0
für Stockfish einhalten – insbesondere den Lizenztext mitgeben und den zugehörigen Quelltext
zugänglich machen. Du darfst Stockfish selbst verändern und weitergeben; die Dateien in diesem Ordner
lassen sich durch eine selbst gebaute Fassung gleichen Namens ersetzen.


ENGLISH

This folder contains the chess engine Stockfish in its "Stockfish.js" (WebAssembly) edition, unmodified
as published upstream. It is NOT part of the Schachcoach source code but a separate program under its
own license:

  Program         Stockfish 19 Lite WASM (Stockfish.js 19, single-threaded, small NNUE network
                  nn-61e7af4bb97d embedded in the program)
  License         GNU General Public License, version 3 (GPL-3.0) – full text in COPYING.txt
  Authors         Stockfish: T. Romstad, M. Costalba, J. Kiiski, G. Linscott and other contributors
                  Stockfish.js: Nathan Rugg / Chess.com, LLC; network: Chris Bao (sscg13)
  Obtained from   npm package "stockfish", version 19.0.2 (https://www.npmjs.com/package/stockfish),
                  files bin/stockfish-19-lite-single.js and bin/stockfish-19-lite-single.wasm,
                  plus Copying.txt (here COPYING.txt)
  Source code     The complete corresponding source code including build scripts (build.js, Emscripten):
                  https://github.com/nmrugg/stockfish.js – tag v19.0.2
                  (commit 6ab3d63f7fe06d609b113f1caff2eac039542843)
                  Original project: https://github.com/official-stockfish/Stockfish – tag sf_19

  Files           stockfish-19-lite-single.js      28,360 bytes
                  SHA-256 2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c
                  stockfish-19-lite-single.wasm 1,845,971 bytes
                  SHA-256 ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de
  Modifications   none – both files are byte-identical to those in the npm package.

How Schachcoach uses it: Stockfish runs as a separate program in its own Web Worker. Schachcoach
(web/js/sf-client.js) exchanges nothing but text lines of the open UCI protocol with it
("position …", "go depth …", "info … score cp … pv …", "bestmove …"). No Stockfish code is included
in Schachcoach or vice versa. Without this folder Schachcoach keeps working with its own engine.

Anyone who distributes this program (including as part of an app bundle) must comply with the GPL-3.0
terms for Stockfish – in particular, ship the license text and make the corresponding source code
available. You may modify and redistribute Stockfish itself; the files in this folder can be replaced
by a build of your own with the same names.
