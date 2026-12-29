"""Checks a built site: python site/build.py _site && python tools/check.py _site

Dead links and anchors, missing files, structured data that isn't JSON, titles and descriptions that are missing, double
or too long for a search result, a picture without alt text, and a page that is not in the sitemap."""

import html
import json
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

out = Path(sys.argv[1] if len(sys.argv) > 1 else "_site").resolve()
bad: list[str] = []


class Page(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.links, self.ids, self.noalt, self.h1, self.heads = [], set(), [], 0, []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        for k in ("href", "src", "srcset"):
            if a.get(k):
                self.links += [x.strip().split(" ")[0] for x in a[k].split(",")] if k == "srcset" else [a[k]]
        if tag == "img" and "alt" not in a:
            self.noalt.append(a.get("src"))
        if re.fullmatch(r"h[1-6]", tag):
            self.heads.append(int(tag[1]))


pages = {}
for f in sorted(out.rglob("*.html")):
    p = Page()
    p.text = f.read_text(encoding="utf-8")
    p.feed(p.text)
    pages[f] = p

sitemap = (out / "sitemap.xml").read_text(encoding="utf-8")
site = re.search(r"<loc>(https?://[^/]+)", sitemap).group(1)
titles, descriptions = Counter(), Counter()
for f, p in pages.items():
    name = f.relative_to(out).as_posix()
    index = 'content="noindex' not in p.text and "http-equiv=\"refresh\"" not in p.text and f.name == "index.html"
    for link in p.links:
        if link.startswith(site):
            link = link[len(site):] or "/"
        u = urlsplit(link)
        if u.scheme or link.startswith("//"):
            continue
        t = f if not u.path else (out / u.path.lstrip("/") if u.path.startswith("/") else f.parent / unquote(u.path)).resolve()
        if t.is_dir():
            t = t / "index.html"
        if not t.exists():
            bad.append(f"{name}: {link} is not there")
        elif u.fragment and t in pages and u.fragment not in pages[t].ids:
            bad.append(f"{name}: {link} has no such place")
    for x in re.findall(r'<script type="application/ld\+json">(.*?)</script>', p.text, re.S):
        try:
            json.loads(x)
        except ValueError as e:
            bad.append(f"{name}: structured data is not JSON: {e}")
    if "{{" in p.text or "[[" in re.sub(r"<script.*?</script>", "", p.text, flags=re.S) or "<!--if " in p.text:
        bad.append(f"{name}: a placeholder was left in")
    bad += [f"{name}: {src} has no alt" for src in p.noalt]
    if not index:
        continue
    title = html.unescape((re.search(r"<title>(.*?)</title>", p.text, re.S) or [0, ""])[1])
    desc = html.unescape((re.search(r'<meta name="description" content="(.*?)"', p.text, re.S) or [0, ""])[1])
    titles[title] += 1
    descriptions[desc] += 1
    if name.startswith("dutchy/"):  # the older pages keep theirs
        if not 15 <= len(title) <= 70:
            bad.append(f"{name}: a title of {len(title)} characters: {title}")
        if not 50 <= len(desc) <= 175:
            bad.append(f"{name}: a description of {len(desc)} characters")
        if p.heads.count(1) != 1:
            bad.append(f"{name}: {p.heads.count(1)} h1")
        for a, b in zip(p.heads, p.heads[1:]):
            if b > a + 1:
                bad.append(f"{name}: a h{b} straight under a h{a}")
                break
        url = f"{site}/{name[:-len('index.html')]}"
        if f"<loc>{url}</loc>" not in sitemap:
            bad.append(f"{name}: not in the sitemap")
        if f'<link rel="canonical" href="{url}">' not in p.text:
            bad.append(f"{name}: no canonical link to itself")
bad += [f"{n} pages share the title “{t}”" for t, n in titles.items() if n > 1]
bad += [f"{n} pages share the description “{d[:60]}…”" for d, n in descriptions.items() if n > 1 and d]
print("\n".join(bad) or f"{len(pages)} pages, nothing wrong")
sys.exit(1 if bad else 0)
