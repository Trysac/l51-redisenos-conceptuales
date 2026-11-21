---
name: pitch-and-naming
description: Builds a project's commercial sheet by chaining positioning, naming, copywriting and a LinkedIn launch post - fills docs/pitch.md and the portfolio.yaml commercial block (proper name, tagline of at most 12 words, two-sentence elevator pitch with figures taken from evidence/, three proofs, audience, differentiator, launch hook, 5-8 keywords, cover) and validates every figure against the evidence files. Works with its own steps; documents how to audit and pin third-party marketing skills before installing them. Use when asked for a project name, tagline, pitch, positioning, README hero copy, launch post, commercial sheet, or to validate a provisional name.
license: Apache-2.0
metadata:
  author: portfolio-platform
  version: "1.0.0"
---

# Pitch and naming

## Activation Contract

Load for "name this project", "tagline", "elevator pitch", "positioning", "commercial sheet",
"docs/pitch.md", "launch post", "LinkedIn post", "is this name taken". Not for technical docs,
ADRs or the user guide.

## Hard Rules

- Every figure (in the pitch, proofs, post, README hero) comes from a file in `evidence/` or is
  stated as an assumption in "Assumptions behind the figures". Never invent or round up numbers.
- A name stays `nameValidated: false` until domain, GitHub (repos over 1k stars) and existing
  products are checked AND the human checked trademarks (EUIPO/USPTO). Register nothing, buy
  nothing, publish nothing: those are the human's actions.
- Specific over generic: no "AI", "Smart", "Hub" names alone; no AI vocabulary ("revolutionize",
  "seamless", "unlock", "delve"); results first.
- Third-party skills (coreyhaines31/marketingskills, sergebulaev/linkedin-skills, howells/arc
  `naming`) are installed only in a project's F6 and only after the audit in
  [references/third-party-skills.md](references/third-party-skills.md). Never install them as a side effect.
- The LinkedIn post is a draft for the human; it is published in phase F7 with the teaser.

## Decision Gates

| Situation | Action |
|---|---|
| audited third-party skills installed | use them for the matching step; still apply the hard rules and checks |
| not installed | use the own steps in [references/process.md](references/process.md) |
| no measured evidence yet | write the sheet with "pending evidence" proofs; do not invent figures |
| human wants a third-party skill | run the audit procedure first; install only on explicit approval |

## Execution Steps

1. **Positioning** (product-marketing): read README, `docs/`, `evidence/`; write the positioning
   brief (problem with figure, who hurts, alternatives, why this wins) per `references/process.md`.
2. **Naming**: 8-12 candidates by strategy (verb, metaphor, portmanteau, invented), shortlist 3,
   check collisions (process step 2), present them; the human picks.
3. **Copy**: tagline (<= 12 words, result verb), elevator pitch (problem + figure -> result + figure
   + how), three proofs citing `evidence/<file>`, audience, differentiator ("unlike X, it Y"), hook,
   5-8 keywords, cover (`docs/media/cover.png`, 1200x630 from the hub template).
4. Write `docs/pitch.md` and mirror `tagline` and `commercial` in `portfolio.yaml`.
5. **Validate-fix-repeat**: `python3 .claude/skills/pitch-and-naming/scripts/pitch_check.py` until it
   reports no problems (lengths, counts, every figure found in `evidence/` or the assumptions,
   manifest mirror), then `make validate-manifest`.
6. **LinkedIn draft**: hook first line, 3-5 short paragraphs, figures from evidence, link to the
   repo or hub, saved as `docs/launch-post.md` for the human.

## Output Contract

Return the positioning brief, the name shortlist with the collision checks performed (and the
ones left to the human), the filled sheet, the `pitch_check.py` result and the post draft path.

## References

- [references/process.md](references/process.md): positioning, naming and copy steps without third-party skills; post structure.
- [references/third-party-skills.md](references/third-party-skills.md): audit, pin and record procedure; `scripts/audit_skill.py`.
