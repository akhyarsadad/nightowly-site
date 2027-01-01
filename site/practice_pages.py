"""The free practice pages: the level test, the KNM practice test, the de/het checker and the page that lists them.
Called by dutchy_pages.write_all. Every question stands in the page itself (search engines and a browser without scripts
read them all); site/dutchy/practice/practice.js shows them one at a time.

The data comes from the app (akhyarsadad/dutchy): level.json from src/engine/placement.ts, knm.json from the free KNM PDF,
common-nouns.json from the top 1000, games.json (the nouns from the course of A1 to B1, the
sentences made for the game) and dutchy/de-het/nouns.txt from the course and the word list (noun|d or h|English|plural)."""

import html
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent / "content" / "dutchy" / "practice"
CHECKED = "1 January 2027"
e = html.escape
LETTERS = "ABC"


def load(name: str):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def question(n: int, total: int, text: str, options: list[str], answer: int, *, attrs: str = "", before: str = "", why: str = "", skip: str = "") -> str:
    opts = "".join(f'<button type="button" class="opt" lang="nl">{e(o)}</button>' for o in options)
    plain = f'<details class="plain"><summary>Answer</summary><p lang="nl"><b>{e(options[answer])}</b></p></details>'
    return f"""
      <div class="q" role="group" aria-labelledby="q{n}" data-a="{answer}"{attrs}>
        <h2 id="q{n}" lang="nl" tabindex="-1">{e(text).replace('___', '<span class="gap" aria-label="missing word">…</span>')}</h2>
        {before}<div class="opts">{opts}{skip}</div>
        {plain}<div class="why" hidden>{why}</div>
      </div>"""


def start(medium: str, play) -> str:
    return f'<a class="go" data-get href="{play(medium)}">Start free</a>'


def band(ink: str, h1: str, lead: str, art: str, d: str, w: int, h: int) -> str:
    return f"""  <section class="top {ink}"><div class="wrap">
    <div class="top-in"><h1>{h1}</h1><p class="lead">{lead}</p></div>
    <img class="top-art" src="{d}img/print/{art}.webp" alt="" width="{w}" height="{h}" fetchpriority="high">
  </div></section>"""


def faq(items: list[tuple[str, str]]) -> str:
    rows = "".join(f"<details><summary><h3>{q}</h3></summary><div class=\"ans\"><p>{a}</p></div></details>" for q, a in items)
    return f'<section class="wrap block" aria-labelledby="faq-h"><div class="split"><h2 id="faq-h">Good to know</h2><div class="qa">{rows}</div></div></section>'


def more(here: str) -> str:
    rows = "".join(f'<li><a class="lk" href="../{f}/">{t}</a></li>' for f, t, _, _ in CARDS if f != here)
    return f'<section class="wrap block pr-more" aria-labelledby="more-h"><h2 id="more-h">More free practice</h2><ul>{rows}</ul></section>'


CARDS = [
    ("games", "Dutch games", "De or het, and kick the verb. With a scoreboard.", "cover-games"),
    ("level-test", "Dutch level test", "A1 to C2, in about 5 minutes. With listening.", "cover-dutch-b1-exam"),
    ("knm-test", "KNM practice test", "16 questions in Dutch, explained in English.", "cover-knm-exam"),
    ("de-het", "De or het?", "Type a noun and see its article.", "cover-de-or-het"),
    ("knm-pdf", "40 KNM questions on paper", "The free PDF, with a source for every answer.", "cover-inburgering-exam-a2"),
]


def level_test(play, D) -> tuple:
    data = load("level")
    qs = data["q"]
    body = ""
    for n, q in enumerate(qs, 1):
        listen = f'<audio controls preload="none" src="{q["clip"]}"></audio>' if q.get("clip") else ""
        body += question(n, len(qs), q["q"], q["options"], q["answer"], attrs=f' data-level="{q["level"]}"', before=listen,
                         skip='<button type="button" class="opt skip">I don\'t know</button>')
    main = f"""{band('yellow', 'What is your Dutch level?', 'A free test from A1 to C2. It stops when it knows your level, usually within 5 minutes. No account, no e-mail.', 'top-board', D, 816, 648)}
  <section class="wrap quiz" id="test" data-quiz="level" data-fail='{json.dumps(data["fail"])}' aria-label="The test">
    <div class="bar" hidden><span class="count" role="status"></span><span class="track"><i></i></span></div>{body}
    <div class="res" hidden tabindex="-1">
      <p class="res-k">Your Dutch level</p>
      <p class="res-big"></p>
      <p class="res-say"></p>
      {start('level_test', play)}
      <p class="small">The first unit is free, no account needed. Higher levels are in Dutchy Volledig.</p>
      <p class="res-links"><button type="button" class="lk share">Share my level</button> <button type="button" class="lk again">Take it again</button></p>
      <div class="res-list"></div>
    </div>
  </section>
  {faq([
      ("How does the test find my level?", "The questions go up from A1 to C2: grammar, words and four short listening questions. You need about two in three right to pass a level. When a level doesn't go well, the test stops and gives you the last one you passed."),
      ("Is this an official result?", "No. It is an indication, made by Dutchy. It tests reading, grammar and listening, not your speaking or writing. Only an exam, such as the inburgering exam or the NT2 state exam, gives an official result."),
      ("Which level do I need for inburgering?", 'That depends on your route and on when your duty began. Read <a href="../blog/inburgering-exam-a2/">what the A2 exam asks</a> and <a href="../blog/dutch-b1-exam/">how the B1 exam works</a>, with the official sources.'),
      ("How long does the next level take?", 'We worked it out in hours and weeks, from a university timetable: <a href="../blog/how-long-to-learn-dutch/">how long it takes to learn Dutch</a>.'),
  ])}
  {more('level-test')}"""
    return ("level-test", "Dutch level test: free, A1 to C2, no sign-up", "Find your Dutch level in about 5 minutes: a free test from A1 to C2 with grammar, words and listening. No account and no e-mail needed.", main, "cover-dutch-b1-exam", "A signpost at a fork in a cycle path: Inburgering one way, Staatsexamen the other")


def knm_test(play, D) -> tuple:
    body, n = "", 0
    for t, theme in enumerate(load("knm")):
        for q in theme["qs"]:
            n += 1
            src = ", ".join(f'<a href="{e(u)}">{e(l)}</a>' for l, u in q["src"])
            body += question(n, 40, q["nl"], q["o"], q["a"], attrs=f' data-t="{t}" data-en="{e(theme["en"])}"', before=f'<p class="en">{e(q["en"])}</p>',
                             why=f'<p>{e(q["why"])}</p><p class="src">Source: {src}</p>')
    main = f"""{band('blue', 'KNM practice test', '16 questions in Dutch, two from each of the 8 themes. After every answer you read why, in English. Free, no account.', 'exam', D, 472, 572)}
  <section class="wrap quiz" id="test" data-quiz="knm" aria-label="The test">
    <div class="bar" hidden><span class="count" role="status"></span><span class="track"><i></i></span></div>{body}
    <p class="next-row" hidden><button type="button" class="go next-q">Next question</button></p>
    <div class="res" hidden tabindex="-1">
      <p class="res-k">Your score</p>
      <p class="res-big"></p>
      <p class="res-say"></p>
      {start('knm_test', play)}
      <p class="small">Starting is free. The full KNM practice exams are in Dutchy Volledig.</p>
      <p class="res-links"><button type="button" class="lk again">Try 16 others</button> <a class="lk" href="../knm-pdf/">All 40 as a free PDF</a> <button type="button" class="lk share">Share this test</button></p>
      <div class="res-list"></div>
    </div>
  </section>
  {faq([
      ("Are these real exam questions?", "No. We wrote them ourselves, following the official list of what you need to know. DUO has its own free practice exams on <a href=\"https://www.inburgeren.nl/\">inburgeren.nl</a>."),
      ("What is the KNM exam?", 'KNM stands for <i lang="nl">Kennis van de Nederlandse Maatschappij</i>, knowledge of Dutch society. Read <a href="../blog/knm-exam/">what it asks, theme by theme</a>.'),
      ("Who checked the answers?", f"Every answer names its source, such as the government, UWV or the Juridisch Loket. We checked them on 26 December 2026, and the amount for 2027 on {CHECKED}. Dutchy is not part of DUO."),
  ])}
  {more('knm-test')}"""
    return ("knm-test", "KNM practice test online: free, explained in English", "A free KNM practice test for the inburgering exam: questions in Dutch from all 8 themes, with every answer explained in English and its source.", main, "cover-knm-exam", "A Dutch town hall with a blue door, trees and tulips")


def de_het(play, D) -> tuple:
    words = load("common-nouns")
    col = lambda art: "".join(f'<li><span lang="nl"><b>{art}</b> {e(w)}</span> <small>{e(m)}</small></li>' for a, w, m in words if a == art)
    n = sum(1 for _ in (Path(__file__).resolve().parent / "dutchy/de-het/nouns.txt").open(encoding="utf-8"))
    count = f"{n // 100 * 100:,}"
    main = f"""{band('orange', 'De or het?', f'Type a Dutch noun, or an English one. We know more than {count} of them.', 'word-huis', D, 352, 280)}
  <section class="wrap quiz dh" id="test" aria-label="De or het checker">
    <form class="dh-form" role="search">
      <label for="dh-in">Your word</label>
      <div class="dh-row"><input id="dh-in" type="text" name="w" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="60" placeholder="huis"><button class="go" type="submit">Check</button></div>
    </form>
    <div class="dh-out" role="status"></div>
    <p class="dh-try">Try: <button type="button" class="lk" lang="nl">meisje</button> <button type="button" class="lk" lang="nl">fiets</button> <button type="button" class="lk" lang="nl">ziekenhuis</button></p>
    <noscript><p>The checker needs JavaScript. The list below works without it.</p></noscript>
    <div class="dh-app" hidden><p>In Dutchy you learn every noun with its article, and hear it.</p>{start('de_het', play)}</div>
  </section>
  <section class="panel" aria-labelledby="rules-h"><div class="wrap">
    <h2 id="rules-h">Five rules that help</h2>
    <ul>
      <li>More than one is always <b>de</b>: <span lang="nl">het huis, de huizen</span>.</li>
      <li>Small words with <b>-je</b> take <b>het</b>: <span lang="nl">de hond, het hondje</span>.</li>
      <li>Words with <b>-heid</b>, <b>-teit</b> and <b>-tie</b> take <b>de</b>: <span lang="nl">de vrijheid, de politie</span>.</li>
      <li>Nearly all longer words with <b>-ing</b> take <b>de</b>: <span lang="nl">de rekening</span>.</li>
      <li>In a long word the last part decides: <span lang="nl">het huis, het ziekenhuis</span>.</li>
    </ul>
    <p><a href="../blog/de-or-het/">All the rules, with the exceptions</a></p>
  </div></section>
  <section class="wrap block" aria-labelledby="list-h">
    <h2 id="list-h">{len(words)} common nouns with de or het</h2>
    <div class="dh-lists"><div><h3>De</h3><ul>{col('de')}</ul></div><div><h3>Het</h3><ul>{col('het')}</ul></div></div>
  </section>
  {more('de-het')}"""
    return ("de-het", "De or het? Check any Dutch noun (free)", f"Type a Dutch or English noun and see if it takes de or het, with its meaning and plural. More than {count} nouns, free, no account. With five rules that help.", main, "cover-de-or-het", "The words de and het in a Dutch street")


# The games: slug, name on the page, the scoreboard's name for it (worker/src/scores.ts in the app's repo), its line on the list.
GAMES = [
    ("de-het", "De or het?", "de-het", "Send each word through its own door."),
    ("kick-the-verb", "Kick the verb", "kick", "Some words kick the verb to the end. Others don't."),
]


def game_list(play, D) -> tuple:
    rows = "".join(f'<li><a class="gm-card" href="{f}/"><div class="gm-pic" data-gm="{g}"></div><div><h2>{t}</h2><p>{p}</p><span class="go">Play</span></div></a></li>' for f, t, g, p in GAMES)
    main = f"""  <section class="wrap block pr-hub"><h1>Dutch games</h1>
    <p class="lead">One minute each, in three levels. Get on the scoreboard. Free, and you don't need an account.</p>
    <ul class="gm-list">{rows}</ul></section>
  {more('games')}"""
    return ("games", "Dutch games online: de or het, and word order (free)", "Free games for learning Dutch: choose de or het, and kick the verb to the end of the sentence. Three levels and a weekly scoreboard. No account needed.", main, "cover-games", "A green boot kicks the Dutch word ben, which refuses to move")


def game_page(slug: str, lead: str, ask: str, medium: str, rest: str, play) -> str:
    """One game: its start screen stands in the page, games.js plays it in the same place."""
    _, name, key, _ = next(g for g in GAMES if g[0] == slug)
    G = load("games")["kicks" if key == "kick" else "nouns"]
    data = json.dumps(G, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    title = name if name.endswith("?") else name + "."
    levels = "".join(f'<button type="button"><b>{l}</b>{p} points<br>an answer</button>' for l, p in (("A1", 10), ("A2", 20), ("B1", 30)))
    return f"""  <section class="gm" id="game" data-game="{key}" data-title="{title}" data-privacy="../../privacy/#games-website" aria-label="{name}">
    <div class="gm-start">
      <div class="gm-pic" data-gm="{key}"></div>
      <h1>{name}</h1><p class="lead">{lead}</p>
      <div class="gm-levels" role="group" aria-label="Level">{levels}</div>
      <button type="button" class="go gm-go">Play</button>
      <p class="gm-mid"><button type="button" class="lk gm-see">See the scoreboard</button></p>
      <noscript><p>The game needs JavaScript. The rules below work without it.</p></noscript>
    </div>
  </section>
  <script type="application/json" id="game-data">{data}</script>
  {rest}
  <section class="wrap"><div class="gm-get"><p>{ask}</p><a class="go quiet" data-get href="{play(medium)}">Start free</a></div></section>
  <section class="wrap block pr-more" aria-labelledby="more-h"><h2 id="more-h">Play and practise more</h2><ul>{"".join(f'<li><a class="lk" href="../{f}/">{t}</a></li>' for f, t, _, _ in GAMES if f != slug)}{"".join(f'<li><a class="lk" href="../../{f}/">{"De or het checker" if f == "de-het" else t}</a></li>' for f, t, _, _ in CARDS if f != "games")}</ul></section>"""


def game_de_het(play, D) -> tuple:
    rest = f"""<section class="panel" aria-labelledby="rules-h"><div class="wrap">
    <h2 id="rules-h">How to guess right</h2>
    <ul>
      <li>Not sure? Say <b>de</b>: most nouns take it.</li>
      <li>Small words with <b>-je</b> take <b>het</b>: <span lang="nl">het meisje</span>.</li>
      <li>Words with <b>-heid</b>, <b>-teit</b> and <b>-tie</b> take <b>de</b>: <span lang="nl">de gezondheid</span>.</li>
      <li>In a long word the last part decides: <span lang="nl">het huis, het ziekenhuis</span>.</li>
    </ul>
    <p><a href="../../de-het/">Look up any noun in the de or het checker</a></p>
  </div></section>"""
    main = game_page("de-het", "A word walks in. Which door is right? Three wrong and the round ends.", "In Dutchy you learn every noun with its article, and hear it.", "game_de_het", rest, play)
    return ("games/de-het", "De or het game: play online with a scoreboard (free)", "Play de or het: ten Dutch nouns, two doors, three lives. Levels A1, A2 and B1, with the rule after each mistake and a weekly scoreboard. Free, no account.", main, "cover-de-het-game", "The Dutch word huis stands between a blue door, de, and a yellow door, het")


def game_kick(play, D) -> tuple:
    def rows(k):
        seen, out = set(), []
        for rows_ in load("games")["kicks"].values():
            for pre, link, sub, verb, rest, kick, en in rows_:
                if kick == k and link not in seen:
                    seen.add(link)
                    words = [pre, f"<b>{link}</b>", sub, rest, f"<b>{verb}</b>"] if kick else [pre, f"<b>{link}</b>", sub, f"<b>{verb}</b>", rest]
                    out.append(f'<li><span lang="nl">{" ".join(w for w in words if w)}.</span> <small>{e(en)}</small></li>')
        return "".join(out)
    rest = f"""<section class="wrap block" aria-labelledby="rules-h">
    <h2 id="rules-h">Which words kick the verb?</h2>
    <div class="gm-table"><div><h3>These kick it to the end</h3><ul>{rows(1)}</ul></div><div><h3>These leave it alone</h3><ul>{rows(0)}</ul></div></div>
    <p class="next-row"><a class="lk" href="../../blog/dutch-word-order/">Dutch word order, explained</a></p>
  </section>"""
    main = game_page("kick-the-verb", "“Omdat” kicks the verb to the end. “Want” doesn't. Kick it or leave it? Three wrong and the round ends.", "In Dutchy you practise word order in every unit, step by step.", "game_kick", rest, play)
    return ("games/kick-the-verb", "Kick the verb: a Dutch word order game (free)", "Does the verb go to the end? Kick it or leave it after omdat, want, als, dat and more. Levels A1, A2 and B1, with a weekly scoreboard. Free, no account.", main, "cover-kick-the-verb", "A green boot kicks the Dutch word ben, which refuses to move")


def hub(D) -> tuple:
    rows = "".join(f'<li class="read"><a href="../{f}/"><img src="{D}img/print/{img}.webp" alt="" width="1200" height="630"><h2>{t}</h2><p>{p}</p></a></li>' for f, t, p, img in CARDS)
    main = f"""  <section class="wrap block pr-hub"><h1>Free Dutch practice</h1>
    <p class="lead">Tests and tools for people who are learning Dutch. Free, and you don't need an account.</p>
    <ul class="reads all">{rows}</ul></section>"""
    return ("practice", "Free Dutch practice: level test, KNM test, games", "Free Dutch practice online: find your level, try a KNM practice test explained in English, and check if a noun takes de or het. No account needed.", main, "cover-dutch-b1-exam", "A signpost at a fork in a cycle path: Inburgering one way, Staatsexamen the other")


def pages(page, crumbs, newsletter, play, seo_tags) -> dict:
    out = {}
    quizzes = [hub("../"), level_test(play, "../"), knm_test(play, "../"), de_het(play, "../")]
    games = [game_list(play, "../"), game_de_het(play, "../../"), game_kick(play, "../../")]
    for slug, title, description, main, image, alt in quizzes + games:
        folder = f"dutchy/{slug}"
        play_it = slug.startswith("games/")
        name = {"practice": "Free practice"}.get(slug) or next(t for f, t, *_ in ([(f"games/{g[0]}", g[1]) for g in GAMES] + CARDS) if f == slug)
        trail = [("Dutchy", "dutchy/")] + ([] if slug == "practice" else [("Free practice", "dutchy/practice/")]) + ([("Dutch games", "dutchy/games/")] if play_it else []) + [(name, folder + "/")]
        ld = [{"@type": "WebPage" if slug in ("practice", "games") else ["Game", "LearningResource"] if play_it else "LearningResource", "name": title, "description": description, "url": "{{SITE_URL}}/" + folder + "/",
               "inLanguage": "en", "isAccessibleForFree": True, "publisher": {"@id": "{{SITE_URL}}/#organization"}}, crumbs(*trail)]
        css, js = ("pages.css", "practice/practice.css"), "practice/practice.js"
        if slug.startswith("games"):
            css, js = css + ("games/games.css",), ("games/scenes.js",) + (("games/owly.js", "games/games.js") if play_it else ())
        out[folder] = page(folder, title, description, main + "\n  " + newsletter(folder, "practice"), ld, seo_tags, image=f"dutchy/img/print/{image}.jpg", alt=alt,
                           css=css, cls="pg", js=js)
    return out
