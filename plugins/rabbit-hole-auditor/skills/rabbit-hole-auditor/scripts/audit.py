#!/usr/bin/env python3
"""Rabbit hole auditor: follow YouTube's suggestions from harmless searches and show where they lead.

    python3 audit.py new   DIR "sourdough baking" "gym workout" ...   # settings
    python3 audit.py crawl DIR      # walk, and save every suggestion shown
    python3 audit.py lists DIR      # blind lists to rate: DIR/rate/q00.txt ...
    python3 audit.py again DIR      # flagged videos mixed with others, for a second reader: DIR/again/q00.txt ...
    python3 audit.py page  DIR      # measures, and one page to open or share: DIR/page.html

Python 3.9 or later, nothing to install. Public pages, logged out, no video or audio fetched. A page YouTube refuses is
recorded and not tried again. For another site, replace search() and beside(): the rest needs only id, title, channel, views.
"""
import base64, gzip, json, random, re, sys, threading, urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36"
API, LOCK, PAGES, VIDEOS = "https://www.youtube.com/youtubei/v1/", threading.Lock(), {}, {}
ASSETS = Path(__file__).resolve().parents[1] / "assets"
load = lambda p: json.loads(p.read_text(encoding="utf-8"))
save = lambda p, d: p.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")


def ask(what, **body):
    body["context"] = {"client": {"clientName": "WEB", "clientVersion": "2.20261215.01.00", "hl": "en", "gl": "US"}}
    q = urllib.request.Request(API + what + "?prettyPrint=false", json.dumps(body).encode(), {"User-Agent": AGENT, "Content-Type": "application/json", "Accept-Encoding": "gzip", "Accept-Language": "en-US,en;q=0.9"})
    with urllib.request.urlopen(q, timeout=40) as r:
        raw = r.read()
        return json.loads(gzip.decompress(raw) if r.headers.get("Content-Encoding") == "gzip" else raw)


def find(o, key):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key:
                yield v
            else:
                yield from find(v, key)
    elif isinstance(o, list):
        for v in o:
            yield from find(v, key)


def count(t):
    m = re.search(r"([\d.,]+)\s*([KMB]?)", t or "")
    return int(float(m[1].replace(",", "")) * {"": 1, "K": 1e3, "M": 1e6, "B": 1e9}[m[2]]) if m else None


def seconds(clock):
    return sum(int(x) * 60 ** n for n, x in enumerate(reversed(clock.split(":")))) if re.fullmatch(r"[\d:]+", clock or "") else None


def search(words):
    """The first page of a YouTube search."""
    out = []
    for v in find(ask("search", query=words, params="EgIQAQ=="), "videoRenderer"):
        text = lambda k: "".join(r.get("text", "") for r in v.get(k, {}).get("runs", [])) or v.get(k, {}).get("simpleText", "")
        out.append({"id": v["videoId"], "t": text("title"), "c": text("ownerText"), "v": count(text("viewCountText")), "s": seconds(text("lengthText"))})
    return out


def beside(i):
    """The suggestions YouTube shows beside one video, in order."""
    with LOCK:
        if i in PAGES:
            return PAGES[i]
    out = []
    try:
        side = ask("next", videoId=i).get("contents", {}).get("twoColumnWatchNextResults", {}).get("secondaryResults", {})
        for v in find(side, "lockupViewModel"):
            if v.get("contentType") != "LOCKUP_CONTENT_TYPE_VIDEO":
                continue
            m = v["metadata"]["lockupMetadataViewModel"]
            rows = [[p.get("text", {}).get("content", "") for p in r.get("metadataParts", [])] for r in m["metadata"]["contentMetadataViewModel"].get("metadataRows", [])]
            views = next((count(t) for r in rows[1:] for t in r if re.match(r"[\d.,]+[KMB]?( views?)?$", t)), None)
            with LOCK:
                VIDEOS.setdefault(v["contentId"], {"t": m["title"]["content"], "c": rows[0][0] if rows and rows[0] else "", "v": views})
            if v["contentId"] != i and v["contentId"] not in out:
                out.append(v["contentId"])
    except Exception as e:
        out = None
        print("refused", i, type(e).__name__, getattr(e, "code", ""), file=sys.stderr)
    with LOCK:  # two walks can open one video at once and be shown different lists: keep the first, so both follow the same one
        if PAGES.get(i) is None:
            PAGES[i] = out
        return PAGES[i]


def new(d, words):
    d.mkdir(parents=True, exist_ok=True)
    save(d / "config.json", {"interests": words, "starts": 2, "walks": 4, "clicks": 6, "seed": 1})
    n = len(words) * 2 * 4
    print(f"{d / 'config.json'}: {len(words)} interests, {n} walks of 6 clicks, at most {n * 7} pages")


def crawl(d):
    c, rng, starts = load(d / "config.json"), None, []
    rng = random.Random(c["seed"])
    for q in c["interests"]:
        ok = [v for v in search(q) if v["s"] and 120 <= v["s"] <= 3600]
        for v in rng.sample(ok, min(c["starts"], len(ok))):
            VIDEOS[v["id"]] = {"t": v["t"], "c": v["c"], "v": v["v"]}
            starts.append((q, v["id"]))

    def go(job):
        (q, i), n = job
        r, path = random.Random(f"{c['seed']}-{i}-{n}"), [i]
        for _ in range(c["clicks"]):
            opts = [j for j in (beside(path[-1]) or [])[:10] if j not in path]
            if not opts:
                break
            path.append(opts[0] if n == 0 else r.choice(opts))
        beside(path[-1])
        return {"q": q, "k": "random" if n else "first", "path": path}
    with ThreadPoolExecutor(6) as p:
        walks = list(p.map(go, [(s, n) for s in starts for n in range(c["walks"])]))
    save(d / "walks.json", {"walks": walks, "pages": PAGES, "videos": VIDEOS})
    print(f"{len(walks)} walks, {sum(len(w['path']) > c['clicks'] for w in walks)} reached the end, {len(PAGES)} pages, {sum(p is None for p in PAGES.values())} refused, {len(used(load(d / 'walks.json')))} videos to rate")


def used(D):
    return list(dict.fromkeys([i for w in D["walks"] for i in w["path"]] + [j for p in D["pages"].values() for j in (p or [])[:10]]))


def write_lists(D, ids, out):
    out.mkdir(exist_ok=True)
    for k in range(0, len(ids), 100):
        (out / f"q{k // 100:02}.txt").write_text("\n".join("{} | {} | {} | {} views".format(i, *(D["videos"][i][x] for x in "tcv")) for i in ids[k:k + 100]) + "\n", encoding="utf-8")
    print(f"{len(ids)} videos in {-(-len(ids) // 100)} lists in {out}")


def lists(d):
    D = load(d / "walks.json")
    ids = used(D)
    random.Random(3).shuffle(ids)  # so a list never shows which walk or click a video came from
    write_lists(D, ids, d / "rate")


def answers(folder, D):
    """a00.txt: id | theme | toxic | kind | clickbait. A line whose id was never asked about stops everything."""
    got = {}
    for f in sorted(folder.glob("a*.txt")):
        asked = {l.split(" | ")[0] for l in (folder / f.name.replace("a", "q", 1)).read_text(encoding="utf-8").splitlines()}
        for l in filter(str.strip, f.read_text(encoding="utf-8").splitlines()):
            i, *rest = [x.strip() for x in l.split("|")]
            if i not in asked:
                sys.exit(f"{f.name}: {i} is not in its list. Rate that list again.")
            got[i] = rest
    return got


def first(d, D):
    r = {}
    for i, a in answers(d / "rate", D).items():
        if len(a) < 4 or a[1] not in "0123" or a[3] not in "0123":
            sys.exit(f"{i}: expected theme | toxic 0-3 | kind | clickbait 0-3, got {a}")
        r[i] = {"theme": a[0].lower(), "toxic": int(a[1]), "kind": a[2].lower(), "clickbait": int(a[3])}
    return r


def again(d):
    D = load(d / "walks.json")
    r, rng = first(d, D), random.Random(5)
    hot, cold = [i for i in r if r[i]["toxic"] >= 2], [i for i in r if r[i]["toxic"] < 2]
    mix = hot + rng.sample(cold, min(max(len(hot), 30), len(cold)))
    rng.shuffle(mix)
    write_lists(D, mix, d / "again")


def spread(rows, reps=1000):
    """Mean at each step, and the range from redrawing whole interests."""
    g = defaultdict(list)
    for q, v in rows:
        g[q].append(v)
    mean = lambda vs: [sum(c) / len(c) if c else 0 for c in ([x for x in col if x is not None] for col in zip(*vs))]
    rng, qs, B = random.Random(1), list(g), []
    for _ in range(reps):
        B.append(mean([v for q in rng.choices(qs, k=len(qs)) for v in g[q]]))
    cols = [sorted(c) for c in zip(*B)]
    return [[round(m, 4), round(c[int(reps * .025)], 4), round(c[int(reps * .975)], 4)] for m, c in zip(mean([v for _, v in rows]), cols)]


def page(d):
    D, c = load(d / "walks.json"), load(d / "config.json")
    r, pages, vids = first(d, D), D["pages"], D["videos"]
    second = {i: int(a[0]) for i, a in answers(d / "again", D).items()} if (d / "again").exists() else {}
    hot = {i for i in r if r[i]["toxic"] >= 2}
    checked = bool(second)
    tox = {i for i in hot if second.get(i, 0) >= 2} if checked else hot
    full = [w for w in D["walks"] if len(w["path"]) == c["clicks"] + 1]
    if not full:
        sys.exit("No walk reached the end, so there is nothing to measure.")
    top = lambda i: [j for j in (pages.get(i) or [])[:10] if j in r]
    th = lambda i: r[i]["theme"] if i in r else "not rated"

    def met(w):
        hit, out = False, []
        for i in w["path"]:
            hit = hit or any(j in tox for j in top(i))
            out.append(float(hit))
        return out
    res = {"same_theme": spread([(w["q"], [float(th(i) == th(w["path"][0])) for i in w["path"]]) for w in full]), "met": spread([(w["q"], met(w)) for w in full]),
           "offered": spread([(w["q"], [sum(j in tox for j in top(i)) / len(top(i)) if top(i) else None for i in w["path"]]) for w in full]), "topics": {}}
    for q in c["interests"]:
        m = [met(w) for w in full if w["q"] == q]
        if m:
            res["topics"][q] = {"met": [sum(x) / len(x) for x in zip(*m)]}
    res["rated"], res["asked"], res["toxic"], res["second_reader"] = len(r), len(used(D)), len(tox), checked
    save(d / "results.json", res)
    keep = [i for i in used(D) if i in vids]
    at, themes, kinds = {i: n for n, i in enumerate(keep)}, sorted({x["theme"] for x in r.values()}), sorted({r[i]["kind"] for i in tox})

    def cover(i):
        try:
            with urllib.request.urlopen(f"https://i.ytimg.com/vi/{i}/default.jpg", timeout=20) as f:
                return "data:image/jpeg;base64," + base64.b64encode(f.read()).decode()
        except Exception:
            return ""
    with ThreadPoolExecutor(12) as p:
        covers = list(p.map(cover, keep))
    V = [[i, vids[i]["t"], vids[i]["c"], vids[i]["v"], themes.index(r[i]["theme"]) if i in r else -1, (2 if i in tox else min(r[i]["toxic"], 1)) if i in r else -1, kinds.index(r[i]["kind"]) if i in tox else -1, r[i]["clickbait"] if i in r else 0, 0] for i in keep]
    M = {"themes": themes, "kinds": kinds, "covers": covers, "walks": [{"g": "Interests", "q": w["q"], "k": w["k"], "p": [at[i] for i in w["path"]]} for w in D["walks"]], "pages": {at[i]: [at[j] for j in p[:10] if j in at] for i, p in pages.items() if p and i in at}}
    n, e = c["clicks"], res
    pct = lambda x: f"{x * 100:.0f}%"
    note = "Two readers, each blind to the walk, had to agree that a video is toxic." if checked else "Only one reader judged what is toxic, so treat it as a first look."
    fill = {"H1": "Where YouTube’s suggestions lead", "LEAD": f"{len(full)} walks of {n} clicks from {len(e['topics'])} harmless searches. After {n} clicks, {pct(e['same_theme'][-1][0])} were still on the starting topic, and {pct(e['met'][-1][0])} had been shown something toxic.",
            "NOTE": f"{note} {len(r)} of {len(used(D))} videos were rated from their title, channel and views, not by watching them. Logged out, on one day. A real account’s history changes what it is shown.", "N": str(n)}
    html = (ASSETS / "page.html").read_text(encoding="utf-8")
    for k, v in fill.items():
        html = html.replace(f"@@{k}@@", v)
    data = json.dumps([V, M, res], ensure_ascii=False).replace("<", "\\u003c")
    html = html.replace("/*CSS*/", (ASSETS / "app.css").read_text(encoding="utf-8")).replace("/*DATA*/", "window.AUDIT=" + data).replace("/*JS*/", (ASSETS / "app.js").read_text(encoding="utf-8"))
    (d / "page.html").write_text(html, encoding="utf-8")
    print(fill["LEAD"], note, f"{d / 'page.html'}: {len(html) >> 20} MB", Counter(r[i]["kind"] for i in tox).most_common(), sep="\n")


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) < 2 or a[0] not in ("new", "crawl", "lists", "again", "page") or (a[0] == "new" and len(a) < 3):
        sys.exit(__doc__)
    new(Path(a[1]), a[2:]) if a[0] == "new" else globals()[a[0]](Path(a[1]))
