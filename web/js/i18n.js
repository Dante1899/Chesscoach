/* Schachcoach – Sprache: Deutsch (Ausgangssprache) und Englisch.
 * Texte stehen im Code als Paar: SC.t('deutsch', 'english'). Die Eröffnungsbücher sind deutsch geschrieben;
 * ihre englische Fassung liegt in book-en.js und wird über den Text (als Prüfsumme) zugeordnet. */
(function (root) {
  'use strict';
  const SC = root.SC = root.SC || {};
  const EN = () => root.SC_OPENINGS_EN || { names: {}, tags: {}, meta: {}, comments: {} };

  /** FNV-1a (32 Bit) als achtstellige Hex-Zahl: kurzer Schlüssel für einen deutschen Buchkommentar. */
  function hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  const cache = new Map();
  const I = {
    lang: 'de',
    langs: [{ id: 'de', name: 'Deutsch' }, { id: 'en', name: 'English' }],
    hash,
    set(lang) { I.lang = lang === 'en' ? 'en' : 'de'; return I.lang; },
    /** Sprache des Geräts: Deutsch, wenn es deutsch eingestellt ist, sonst Englisch. */
    detect() {
      const nav = root.navigator || {};
      const list = (nav.languages && nav.languages.length ? nav.languages : [nav.language || 'de']).map((l) => String(l).toLowerCase());
      return list[0].startsWith('de') ? 'de' : 'en';
    },
    /** Wählt den Text der eingestellten Sprache. Fehlt die englische Fassung, bleibt es beim deutschen Text. */
    t(de, en) { return I.lang === 'en' && en !== undefined && en !== null ? en : de; },
    /** Kommentar eines Buchzugs. */
    comment(de) {
      if (I.lang !== 'en' || !de) return de;
      return EN().comments[hash(de)] || de;
    },
    /** Name einer Eröffnung oder Variante. */
    name(de) {
      if (I.lang !== 'en' || !de) return de;
      return EN().names[de] || de;
    },
    tag(de) {
      if (I.lang !== 'en' || !de) return de;
      return EN().tags[de] || EN().names[de] || de;
    },
    /** Eröffnung mit Texten in der eingestellten Sprache; Züge und Kennung bleiben gleich. */
    opening(o) {
      if (!o || I.lang !== 'en') return o;
      if (cache.has(o.id)) return cache.get(o.id);
      const m = EN().meta[o.id] || {};
      const loc = Object.assign({}, o, {
        nameDe: o.name, name: I.name(o.name),
        tags: (o.tags || []).map(I.tag),
        summary: m.summary || o.summary, idea: m.idea || o.idea,
        plans: (o.plans || []).map((p, i) => (m.plans && m.plans[i]) || p),
        watch: (o.watch || []).map((p, i) => (m.watch && m.watch[i]) || p),
      });
      cache.set(o.id, loc);
      return loc;
    },
  };
  SC.I18n = I;
  SC.t = I.t;
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof self !== 'undefined' ? self : globalThis);
