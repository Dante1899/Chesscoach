You are translating the opening-book texts of a German chess-coaching app ("Schachcoach") into English. The project is at /home/user/SchachCoach. Other agents work on other files in parallel – only create the output files named below and do not modify anything else.

## Read first
- `/home/user/SchachCoach/i18n/GLOSSARY.md` – style guide, notation rules and glossary. Follow it exactly.
- `/home/user/SchachCoach/i18n/en/names.json` – the fixed English names of all openings and variations. Whenever a German text mentions an opening or variation by name, use the English name from this file.

## Input
For each opening id listed under "Your openings" there is a file `/home/user/SchachCoach/i18n/work/<id>.json`:
```
{ "id": "...", "name": "<German opening name>", "youPlay": "White" | "Black",
  "meta": { "summary": "...", "idea": "...", "plans": ["..."], "watch": ["..."] },
  "items": [ { "i": 0, "moves": "1. e4 e5 2. Nf3 Nc6", "by": "you" | "opponent", "variation": "<optional name>", "de": "<German comment on the LAST move of `moves`>" }, ... ] }
```
`moves` is the line in English notation that leads to the commented move; it is context only. `by` says whether the commented move was played by the learner ("you", who plays the color in `youPlay`) or by the opponent. The German text speaks to the learner as "du"; comments on opponent moves usually describe the move ("Schwarz deckt e5.") and then give advice ("Stell den Läufer …").

## Output
For each opening write `/home/user/SchachCoach/i18n/work/<id>.en.json`:
```
{ "meta": { "summary": "...", "idea": "...", "plans": ["..."], "watch": ["..."] },
  "items": [ "<English for item 0>", "<English for item 1>", ... ] }
```
`items` must have exactly as many entries as the input, in the same order (index-aligned). `plans` and `watch` likewise. Valid JSON, UTF-8.

## Rules
- Translate faithfully: same content, same advice, similar length, plain coaching voice, American English. Address the learner as "you"; the opponent is "White" or "Black".
- Chess correctness matters more than literal wording. Use the `moves` context to understand what the comment refers to (which piece, which side) and write natural chess English ("the knight on f6", "the e-file", "castle", "pin", "with tempo").
- Notation: convert German piece letters to English (S→N, L→B, T→R, D→Q; K stays), `0-0`→`O-O`, `0-0-0`→`O-O-O`. Pawn moves, captures, squares, `+`, move numbers stay unchanged. Every square and every move mentioned in the German must appear in the English, and you must not add squares or moves that are not in the German (do not copy moves from the `moves` context into the text).
- Do not add explanations, evaluations or variations. Do not drop sentences.
- No German words may remain (proper names like Sämisch, Göring, Jaenisch are fine).
- Work through the items in batches and keep terminology consistent within and across your openings.

## Check your work (mandatory)
After writing a file run
`cd /home/user/SchachCoach && node tools/i18n-check.js <id>`
It verifies the count, that moves and squares match the German original, that no German is left, and that lengths are plausible. Fix every reported problem (the message shows the item index and the German text) and re-run until it prints `ok` for the opening. If you believe a report is a false positive (e.g. the German mentions a square only as part of a word), rephrase so the check passes anyway; only if that is impossible, leave it and list it in your report.
Finally re-read a sample of about 30 of your translations against the German for meaning (especially who does what to whom, and conditionals like "if Black takes, …") and correct mistakes.

## Report back
For each opening: number of items, final output line of the check, and any items you are unsure about (index + reason). Do not claim a check passed that you did not run.
