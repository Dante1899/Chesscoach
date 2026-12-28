/* Schachcoach – Rechenkern im Hintergrund, damit die Oberfläche beim Rechnen flüssig bleibt.
 * Befehle mit dem Vorsatz „eg.“ gehen an die Endspiel-Lektionen (SC.Endgames.run); deren Dateien werden erst
 * beim ersten solchen Befehl nachgeladen. Alle anderen Befehle gehen wie bisher an den Schachcomputer. */
importScripts('chess.js', 'engine.js');
let endgamesLoaded = false;
function endgames() {
  if (!endgamesLoaded) {
    importScripts('i18n.js', 'tablebase.js', 'endgames.js');
    endgamesLoaded = true;
  }
  return self.SC.Endgames;
}
self.onmessage = function (e) {
  const { id, cmd, args } = e.data || {};
  let result = null, error = null;
  try {
    result = typeof cmd === 'string' && cmd.indexOf('eg.') === 0 ? endgames().run(cmd, args) : self.SC.Engine.run(cmd, args);
  } catch (err) { error = String((err && err.message) || err); }
  self.postMessage({ id, result, error });
};
