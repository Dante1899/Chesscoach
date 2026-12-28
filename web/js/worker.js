/* Schachcoach – Rechenkern im Hintergrund, damit die Oberfläche beim Rechnen flüssig bleibt. */
importScripts('chess.js', 'engine.js');
self.onmessage = function (e) {
  const { id, cmd, args } = e.data || {};
  let result = null, error = null;
  try { result = self.SC.Engine.run(cmd, args); }
  catch (err) { error = String((err && err.message) || err); }
  self.postMessage({ id, result, error });
};
