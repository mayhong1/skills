---
name: gather-sources
description: Find new sources (scholarly papers, trade-press pages, feed items) that answer a research question, fill named gaps, and are not already in the person's notes, and list them with a reason for each. Use when someone has a research question or thesis plus a list of gaps or open questions, and wants more sources to read, even if they never say "gather". Works on any topic; it finds and stages sources and does not read them or write notes.
---

# gather-sources

Takes a research question, the gaps in what the person knows, and their existing notes, and returns a short list of **new** sources, each one tied to the gap it should help answer. It finds and stages sources. It does not read them in depth, summarize them, or write notes; that is the next step.

## What it reads

Three things, from the person. Ask for any that is missing, and name which one, before searching.

1. **The research question or thesis.** One sentence or a short paragraph.
2. **The gaps or open questions.** What is missing or weak. Number them so the output can point back to them. If the person only has a question and no gaps, say so and treat the question as the single gap.
3. **Existing notes.** Anything that shows what they already have, with source ids or titles, so you do not hand them what they hold. If they have none, say that and carry on.

Treat all three as the person's material. Use their words and their topic. Do not bring in a topic, thesis or vocabulary from anywhere else.

## What it makes

`sources.md`: one line per chosen source, copied exactly from what the search script printed:

```
- ID | title | url | why it matters (and the gap number it answers)
```

Then, below the list, a short plain-prose paragraph (no leading dashes, because a line starting with `- ` reads as a source) on **gaps still open**: which gaps found nothing useful, and which searches failed.

Write it to the folder the person names. If they name none, ask where it should go, and offer a new folder called `gather-sources-<date>` in the current directory. Add a short `note.md` beside it saying what was asked and what came back.

## How to do it

1. **Check what you can search with.** This plugin does not ship search scripts. The skill can use three small command-line scripts if the person has them: `openalex.py`, `rss.py` and `lantern.py`, each with `search` and `stage` commands, a `--project` option, and a saved-record cache. Look for them in the current folder and in a `scripts/` folder. If you do not find them, ask the person where they keep them.
   - If they exist, use them: they are the only way this skill stages a source. Say you are using them.
   - If the person does not have them, say so plainly. Then use whatever search tool this session has, record the address exactly as the tool returned it, and mark every line `(not script-verified)`. Never present these as checked.
2. **Pick a project folder** for the scripts' `--project` flag: a short name made of letters, digits, `-` or `_`, taken from the person's question (for example `heat-pumps`). Do not use the scripts' default project folder (their `--help` names it); it may hold someone else's work. Reuse the person's folder if they name one.
3. **Plan the searches from the gaps**, one or two queries per gap, in the person's own terms. Choose the script by what each is for:
   - `openalex.py search "<query>"` for scholarly works. Add `--from-year` to limit age.
   - `lantern.py search "<query>"` only when the topic is film or media history; it searches old trade-press pages. Skip it otherwise.
   - `rss.py search <feed> -e "<term>"` only when the person gives you a feed address. Never guess one.
   Always add `--project <name>`.
4. **Read what comes back.** Drop anything already in their notes, anything that repeats another result, and anything that does not bear on a named gap. If a search fails or is rate-limited (a `429`), do not retry in a loop: say which search failed and carry on with the others.
5. **Stage each chosen source** with the same script's `stage ID --reason "<one line>" --project <name>`. The reason is your own judgment, in one line. Stage only an item you saw in a script's output; a staged line holds what the source returned, never a link you wrote.
6. **Write `sources.md`** in the format above.

## Rules

- Never invent an id, title, address, author, date or licence. If the output did not print it, it is not in the list. If a licence matters, read it or say there is not one.
- Never stage or list a source you did not see in a search result.
- Do not open or quote any folder of copyrighted readings the person tells you is off limits. If you are unsure whether a folder is, ask.
- Do not write notes. Do not call a source good or confirmed; say why it might help.
- If nothing useful turns up for a gap, say so. An empty gap is a finding.

## Check before reporting

- Every line in `sources.md` has an id a script printed, and that id has a saved record in the project's `cache/` folder (a file named `<script>-<id>.json`). If the person has their own checker for a source list, ask whether to run it.
- Every line names the gap it answers.
- None repeats a source already in their notes.
- The closing paragraph names every gap that is still open and every search that failed.

Report: how many sources, which gaps each one covers, and what is **Not established** (for example, "titles and abstracts only; none read").
