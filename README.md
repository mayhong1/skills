# mayhong1/skills

Two Claude plugins for media research.

| Plugin | What it does |
|---|---|
| **rabbit-hole-auditor** | Follows YouTube's suggestions from harmless searches and maps where they lead |
| **gather-sources** | Finds new sources for the gaps in your research |

## Install

In Claude Code:

```
/plugin marketplace add mayhong1/skills
/plugin install rabbit-hole-auditor@mayhong1-plugins
/plugin install gather-sources@mayhong1-plugins
```

In Cowork: Customize, Plugins, Add, Add marketplace, then enter `mayhong1/skills`.

## rabbit-hole-auditor

Ask in your own words: *"Where does YouTube lead me from sourdough baking and gym workouts?"*

You get one page. Every line is a walk through YouTube's suggestions: black while it is on topic, grey once it leaves, red where something toxic shows up. Click a line to go down it, or click any suggestion to take your own route.

**What you need**
- Python 3.9 or later. Nothing else to install, no keys, no paid service.
- An internet connection that YouTube answers. Some school and cloud networks are refused.
- Time for Claude to rate the videos. Two searches come to about 650 videos, and that is most of the usage.

**How it works**
1. A script searches YouTube and walks through the suggestions, logged out.
2. Claude rates each video from its title, channel and views, without knowing which walk it came from.
3. A second reader checks everything flagged as toxic. Only videos both agree on count.
4. A script measures the drift and builds the page.

**What it cannot do**
- It cannot show your own feed. It is logged out and has no history.
- It judges covers, not videos. The rule for "toxic" is in [codebook.md](plugins/rabbit-hole-auditor/skills/rabbit-hole-auditor/references/codebook.md), and you can change it before you start.
- It does not cover Shorts.
- It reads YouTube's public pages, which can change without warning. If it finds no suggestions, that is the likely reason.

**Case study.** 18 searches, 246 walks of eight clicks: half had left their topic by click 3, and 24% were shown something toxic. That study rated thumbnails too, using a larger model run.

## gather-sources

Give it a research question, a numbered list of gaps, and your notes. It lists new sources, each with the gap it answers.

**What you need**
- A way to search. It works best with three small scripts, `openalex.py`, `rss.py` and `lantern.py`, which come with the Coding for Media Studies course repository. Without them it uses whatever search your session has and marks each line `(not script-verified)`.
- Possibly a free key from openalex.org, if you hit its limit.

**What it cannot do**
- It does not read, summarize or check the sources, or get past paywalls.

## License

MIT. See [LICENSE](LICENSE).
