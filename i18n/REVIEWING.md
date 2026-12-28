# Reviewing the English opening-book texts

You are an independent reviewer of an English translation of a German chess-coaching app. You did not write the translation.
Project: /home/user/SchachCoach. Do not modify any existing file; only create the patch files named below.

## Read first
- `i18n/GLOSSARY.md` – style guide and glossary.
- `i18n/en/names.json` – fixed English opening names.

## Input
`i18n/en/<id>.json` holds German and English side by side:
`items[]` = `{ moves, by, de, en }` – `moves` is the line (English notation) leading to the commented move, `by` says whether the
learner ("you") or the opponent played it; `meta` holds `summary`, `idea`, `plans[]`, `watch[]` as `{ de, en }` pairs. `youPlay` is the learner's color.

## What to look for (in this order of importance)
1. **Meaning errors**: wrong side or piece (who attacks/defends/pins whom), wrong direction ("you" vs the opponent), dropped or added
   conditions ("if Black takes …"), negations, advice changed or lost, a sentence missing or added.
2. **Chess terminology** that is wrong or misleading in English (e.g. "line" where "file" is meant, "exchange" where "the exchange"
   would mislead, "tower", "runner", "farmer", "horse", literal Germanisms like "pawn lever").
3. **Unnatural English** that a learner would stumble over; ambiguous "it"/"he"; gendered pronouns for a player (prefer "White"/"Black"/"the …").
4. **Names** that differ from `names.json`.
Do NOT change sentences that are merely phrased differently from how you would write them. Do not "improve" the chess content:
if the German itself seems wrong as chess, report it under "source issues" but keep the English faithful.
Notation rules: every move and square in the German must be in the English and vice versa (S→N, L→B, T→R, D→Q, 0-0→O-O).

Read EVERY pair of your openings, not a sample. Use `moves` to understand the position when the text is ambiguous.

## Output
For each opening with findings write `/home/user/SchachCoach/i18n/work/review-<id>.json`:
```
[ { "at": 12, "en": "<corrected full English text>", "why": "<short reason>" },
  { "at": "meta.plans[2]", "en": "...", "why": "..." } ]
```
`at` is the index in `items` or one of `meta.summary`, `meta.idea`, `meta.plans[n]`, `meta.watch[n]`. `en` is the complete replacement text.
Write `[]` if an opening needs no change. Valid JSON, UTF-8.

## Report back
Per opening: number of pairs read, number of corrections, the two or three most significant ones, and "source issues" (German text
that looks wrong as chess, with index). State plainly if you did not read everything.
