# Pitch and naming process (portfolio-hub doc 06 §8 bis)

About 2 hours per project in its F6. Order: positioning -> naming -> copy -> launch post ->
human review of tone (specific, with numbers, no AI vocabulary).

## 1. Positioning brief (replaces `product-marketing`)

Answer in `docs/positioning.md` (or the working notes), one or two lines each:

1. Problem, with a figure from evidence or a sourced assumption.
2. Who has it (role, company size, context) and what it costs them today.
3. Current alternatives (manual process, generic tool, competitor) and their weak point.
4. What this project does differently, in one sentence.
5. Proof: which `evidence/` metrics show it.
6. Target reader of the portfolio (recruiter for X roles, client in Y industry).

## 2. Naming (replaces `howells/arc naming`)

- Seeds: verbs and nouns from the README, the domain's vernacular, the result it produces.
- Generate 8-12 candidates, at least two per strategy: verb ("Sift"), metaphor ("Lighthouse"),
  portmanteau ("Ledgerly"), invented ("Varo"). Rules: pronounceable, ideally <= 3 syllables,
  not generic ("AI", "Smart", "Hub" alone), no meaning problems in English and Spanish.
- Shortlist 3 and check each (record the date and result):
  - GitHub: `gh search repos "<name>" --sort stars --limit 5` -> collision if a repo over 1k stars uses it;
  - existing products: web search "<name> software", "<name> app", app stores;
  - domain: RDAP/WHOIS lookup of `<name>.dev`, `.io`, `.com` (lookup only; never register);
  - trademarks: the human checks EUIPO and USPTO for the final name.
- The repository's technical name can stay descriptive; the commercial name lives in the
  README, `portfolio.yaml` `commercial.name` and the hub. Set `nameValidated: true` only after
  all four checks.

## 3. Copy (replaces `copywriting`)

| Field | Rule | Example shape |
|---|---|---|
| Tagline | <= 12 words, result verb, no internal jargon | "Cuts support triage from hours to minutes" |
| Elevator pitch | 2 sentences: problem with figure -> result with figure and how | "Teams lose N h/week on X. <Name> does Y, reaching Z (evidence)." |
| Proofs | 3 metrics with dated evidence | "Task success 91 % on 120 cases (evidence/eval-summary.json, 2026-11-02, abc1234)" |
| Audience | who would hire or use it, in which context | |
| Differentiator | "Unlike X, it Y" | |
| Hook | first line of the post: question, contradiction or result first | |
| Keywords | 5-8 terms a recruiter or client would search | |
| Cover | 1200x630 from the hub template | `docs/media/cover.png` |

`manifest_from_evidence.py` (release skill) can produce the proof strings directly from evidence.

## 4. LinkedIn launch post (replaces `linkedin-skills`)

- Line 1: the hook (no "I'm excited to announce").
- Problem in one line with its figure; what was built in two lines; three proofs as short lines;
  one lesson learned (feeds the story bank); link; 3-5 hashtags from the keywords.
- 120-220 words, short paragraphs, no emoji walls, no AI vocabulary.
- Saved as `docs/launch-post.md`; the human publishes it in F7 with the teaser video.
