"""The free practice pages: the level test, the KNM practice test, the de/het checker and the page that lists them.
Called by dutchy_pages.write_all. Every question stands in the page itself (search engines and a browser without scripts
read them all); site/dutchy/practice/practice.js shows them one at a time.

The data comes from the app (akhyarsadad/dutchy): level.json from src/engine/placement.ts, knm.json from the free KNM PDF,
common-nouns.json from the top 1000, games.json (the nouns from the course of A1 to B1, the
sentences made for the game) and dutchy/de-het/nouns.txt from the course and the word list (noun|d or h|English|plural).
a2-reading.json and a2-listening.json are a part of one of the app's eight A2 papers: tools/practice_a2.py makes them.

The tests also stand in other languages (LANGS): dutchy/tr/level-test/ and so on. Every English text goes through t(), which
finds it in practice/i18n/<code>.json and stops the build when a translation is missing. The Dutch stays Dutch."""

import html
import json
import re
from pathlib import Path

DATA = Path(__file__).resolve().parent / "content" / "dutchy" / "practice"
CHECKED = "1 January 2027"
e = html.escape
LANGS = {"tr": "Türkçe", "ar": "العربية", "pl": "Polski"}
RTL = ("ar",)
_lang, _words, _missing = "en", {}, []


def t(text: str) -> str:
    """An English text in the language of the page that is being made."""
    if _lang == "en" or not text:
        return text
    if text not in _words:
        _missing.append(f"{_lang}: {text}")
    text = _words.get(text, text)
    # Dutch between quotation marks keeps its own direction: without this its words change places over a line end.
    return re.sub(r"«([^»]*[A-Za-z][^»]*)»", "«\u2066\\1\u2069»", text) if _lang in RTL else text


def use(lang: str) -> None:
    global _lang, _words
    _lang = lang
    _words = {} if lang == "en" else load(f"i18n/{lang}")


def load(name: str):
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def question(n: int, text: str, options: list[str], answer: int, *, attrs: str = "", before: str = "", why: str = "", skip: str = "") -> str:
    opts = "".join(f'<button type="button" class="opt" lang="nl">{e(o)}</button>' for o in options)
    plain = f'<details class="plain"><summary>{t("Answer")}</summary><p lang="nl"><b>{e(options[answer])}</b></p></details>'
    gap = f'<span class="gap" aria-label="{t("missing word")}">…</span>'
    return f"""
      <div class="q" role="group" aria-labelledby="q{n}" data-a="{answer}"{attrs}>
        <h2 id="q{n}" lang="nl" tabindex="-1">{e(text).replace('___', gap)}</h2>
        {before}<div class="opts">{opts}{skip}</div>
        {plain}<div class="why" hidden>{why}</div>
      </div>"""


def start(medium: str, play) -> str:
    return f'<a class="go" data-get href="{play(medium, "" if _lang == "en" else _lang)}">{t("Start free")}</a>'


def band(ink: str, h1: str, lead: str, art: str, d: str, w: int, h: int, slug: str = "") -> str:
    return f"""  <section class="top {ink}"><div class="wrap">
    <div class="top-in"><h1>{t(h1)}</h1><p class="lead">{t(lead)}</p></div>
    <img class="top-art" src="{d}img/print/{art}.webp" alt="" width="{w}" height="{h}" fetchpriority="high">
  </div></section>{tongues(slug, d)}"""


def tongues(slug: str, d: str) -> str:
    """The same page in the other languages."""
    if slug not in TRANSLATED:
        return ""
    all_ = {"en": "English", **LANGS}
    links = "".join(f'<b lang="{l}">{n}</b>' if l == _lang else f'<a href="{d}{"" if l == "en" else l + "/"}{slug}/" lang="{l}" hreflang="{l}">{n}</a>' for l, n in all_.items())
    return f'<nav class="wrap tongues" aria-label="{t("Language")}">{links}</nav>'


def faq(items: list[tuple[str, str]]) -> str:
    rows = "".join(f"<details><summary><h3>{t(q)}</h3></summary><div class=\"ans\"><p>{home(t(a))}</p></div></details>" for q, a in items)
    return f'<section class="wrap block" aria-labelledby="faq-h"><div class="split"><h2 id="faq-h">{t("Good to know")}</h2><div class="qa">{rows}</div></div></section>'


def home(text: str) -> str:
    """Links to pages that exist in English only, from a folder one deeper."""
    return text if _lang == "en" else text.replace('href="../', 'href="../../')


def more(here: str) -> str:
    rows = "".join(f'<li><a class="lk" href="../{f}/">{t(name)}</a></li>' for f, name, _, _ in CARDS if f != here and (_lang == "en" or f in TRANSLATED))
    return f'<section class="wrap block pr-more" aria-labelledby="more-h"><h2 id="more-h">{t("More free practice")}</h2><ul>{rows}</ul></section>'


CARDS = [
    ("level-test", "Dutch level test", "A1 to C2, in about 5 minutes. With listening.", "cover-dutch-b1-exam"),
    ("a2-reading-test", "A2 reading test", "5 short texts, 14 questions, every answer explained.", "cover-a2-reading-test"),
    ("a2-listening-test", "A2 listening test", "9 short recordings, 14 questions, every answer explained.", "cover-a2-listening-test"),
    ("knm-test", "KNM practice test", "16 questions in Dutch, with every answer explained.", "cover-knm-exam"),
    ("games", "Dutch games", "De or het, and kick the verb. With a scoreboard.", "cover-games"),
    ("de-het", "De or het?", "Type a noun and see its article.", "cover-de-or-het"),
    ("knm-pdf", "40 KNM questions on paper", "The free PDF, with a source for every answer.", "cover-inburgering-exam-a2"),
]
TRANSLATED = ("practice", "level-test", "a2-reading-test", "a2-listening-test", "knm-test")

# What practice.js says, in the page's language (it has the English itself).
SAYS = ["Question {n}, level {l}", "{n} of {m}", "Right", "The right answer", "Your answer", "See my score", "Next question", "Start", "Copied", "What went wrong",
        "You are at the beginning, before A1. Choose “Beginner” when you open Dutchy.", "You passed every level in this test. Choose “C1” when you open Dutchy.",
        "Next step: {next}. Choose “{l}” when you open Dutchy, and you start at {next}.", "Study first: {themes}.", "Everything right. Well done!",
        "This is strong A2 work. Keep the other parts of the exam going too.", "Nearly there. Look at what went wrong, and practise a little every day.",
        "A2 is still hard for you. That is fine: start with the easier lessons and come back.",
        "I got {l} on this free Dutch level test. What is your level?", "A free Dutch level test. What is your level?",
        "I got {n} of {m} on this free Dutch practice test. Can you beat me?"]


def says() -> str:
    if _lang == "en":
        return ""
    return f'<script type="application/json" id="says">{json.dumps({x: t(x) for x in SAYS}, ensure_ascii=False)}</script>'


def result(kicker: str, button: str, small: str, links: str) -> str:
    return f"""<div class="res" hidden tabindex="-1">
      <p class="res-k">{t(kicker)}</p>
      <p class="res-big"></p>
      <p class="res-say"></p>
      {button}
      <p class="small">{t(small)}</p>
      <p class="res-links">{links}</p>
      <div class="res-list"></div>
    </div>"""


BAR = '<div class="bar" hidden><span class="count" role="status"></span><span class="track"><i></i></span></div>'


def again(text: str) -> str:
    return f'<button type="button" class="lk again">{t(text)}</button>'


def share(text: str) -> str:
    return f'<button type="button" class="lk share">{t(text)}</button>'


def next_row() -> str:
    return f'<p class="next-row" hidden><button type="button" class="go next-q">{t("Next question")}</button></p>'


def level_test(play, D) -> tuple:
    data = load("level")
    body = ""
    for n, q in enumerate(data["q"], 1):
        listen = f'<audio controls preload="none" src="{D}level-test/{q["clip"]}"></audio>' if q.get("clip") else ""
        body += question(n, q["q"], q["options"], q["answer"], attrs=f' data-level="{q["level"]}"', before=listen,
                         skip=f'<button type="button" class="opt skip">{t("I don’t know")}</button>')
    main = f"""{band('yellow', 'What is your Dutch level?', 'A free test from A1 to C2. It stops when it knows your level, usually within 5 minutes. No account, no e-mail.', 'top-board', D, 816, 648, 'level-test')}
  <section class="wrap quiz" id="test" data-quiz="level" data-fail='{json.dumps(data["fail"])}' aria-label="{t('The test')}">
    {BAR}{body}
    {result('Your Dutch level', start('level_test', play), 'The first unit is free, no account needed. Higher levels are in Dutchy Volledig.', share('Share my level') + ' ' + again('Take it again'))}
  </section>{says()}
  {faq([
      ("How does the test find my level?", "The questions go up from A1 to C2: grammar, words and four short listening questions. You need about two in three right to pass a level. When a level doesn’t go well, the test stops and gives you the last one you passed."),
      ("Is this an official result?", "No. It is an indication, made by Dutchy. It tests reading, grammar and listening, not your speaking or writing. Only an exam, such as the inburgering exam or the NT2 state exam, gives an official result."),
      ("Which level do I need for inburgering?", 'That depends on your route and on when your duty began. Read <a href="../blog/inburgering-exam-a2/">what the A2 exam asks</a> and <a href="../blog/dutch-b1-exam/">how the B1 exam works</a>, with the official sources.'),
      ("How long does the next level take?", 'We worked it out in hours and weeks, from a university timetable: <a href="../blog/how-long-to-learn-dutch/">how long it takes to learn Dutch</a>.'),
  ])}
  {more('level-test')}"""
    return ("level-test", "Dutch level test: free, A1 to C2, no sign-up", "Find your Dutch level in about 5 minutes: a free test from A1 to C2 with grammar, words and listening. No account and no e-mail needed.", main, "cover-dutch-b1-exam", "A signpost at a fork in a cycle path: Inburgering one way, Staatsexamen the other")


def why(q: dict, extra: str = "") -> str:
    return f'<p class="ask">{e(t(q["en"]))}</p><p>{e(t(q["why"]))}</p>{extra}'


def exam_set(head: str, qs: list, n: int, tail: str = "") -> str:
    """One text or recording with its questions: they stay together on the screen."""
    body = "".join(question(n + i, q["nl"], q["o"], q["a"], why=why(q)) for i, q in enumerate(qs))
    return f'\n    <div class="set"><div class="set-in">{head}</div><div class="set-q">{body}{tail}</div></div>'


DUO = 'DUO has its own free practice exams on <a href="https://www.inburgeren.nl/">inburgeren.nl</a>.'


def reading_test(play, D) -> tuple:
    body, n = "", 1
    for x in load("a2-reading"):
        text = "".join(f"<p>{e(p).replace(chr(10), '<br>')}</p>" for p in x["text"])
        body += exam_set(f'<div class="text" lang="nl"><p class="text-t">{e(x["title"])}</p>{text}</div>', x["qs"], n)
        n += len(x["qs"])
    main = f"""{band('orange', 'Dutch A2 reading test', 'Five short texts, such as a letter and an advert, with 14 questions. After every answer you read why. Free, no account.', 'top-read', D, 782, 768, 'a2-reading-test')}
  <section class="wrap quiz exam read-it" id="test" data-quiz="exam" aria-label="{t('The test')}">
    {BAR}{body}
    {next_row()}
    {result('Your score', start('a2_reading', play), 'Starting is free. Full practice exams in the real format are in Dutchy Volledig.', again('Take it again') + ' ' + share('Share this test'))}
  </section>{says()}
  {faq([
      ("Are these real exam questions?", "No. We wrote them ourselves, in the style of the A2 exam: everyday texts, and questions with three answers. " + DUO),
      ("How long is the real A2 reading exam?", 'The reading part (<i lang="nl">Lezen</i>) of the inburgering exam takes 65 minutes, on a computer. Read <a href="../blog/inburgering-exam-a2/">what the A2 exam asks, part by part</a>, with the official sources.'),
      ("How do I get better at reading?", "Read the question first, then look for the sentence that answers it. Every explanation here shows you that sentence. Watch out for small words such as niet, pas and voor: they often decide."),
  ])}
  {more('a2-reading-test')}"""
    return ("a2-reading-test", "Dutch A2 reading test: free practice with answers", "Practise reading for the inburgering A2 exam: five short Dutch texts with 14 questions, and every answer explained. Free, no account needed.", main, "cover-a2-reading-test", "A letter from the municipality with one line marked, and a pair of glasses")


def listening_test(play, D) -> tuple:
    body, n = "", 1
    for x in load("a2-listening"):
        said = "".join(f'<p><b>{e(who)}:</b> {e(line)}</p>' for who, line in x["lines"])
        head = f'<p class="intro" lang="nl">{e(x["intro"])}</p><audio controls preload="none" src="{D}a2-listening-test/{x["clip"]}"></audio>'
        body += exam_set(head, x["qs"], n, f'<details class="said"><summary>{t("Read what they said")}</summary><div lang="nl">{said}</div></details>')
        n += len(x["qs"])
    main = f"""{band('blue', 'Dutch A2 listening test', 'Nine short recordings from daily life, with 14 questions. After every answer you read why. Free, no account.', 'top-listen', D, 864, 732, 'a2-listening-test')}
  <section class="wrap quiz exam" id="test" data-quiz="exam" aria-label="{t('The test')}">
    {BAR}{body}
    {next_row()}
    {result('Your score', start('a2_listening', play), 'Starting is free. Full practice exams in the real format are in Dutchy Volledig.', again('Take it again') + ' ' + share('Share this test'))}
  </section>{says()}
  {faq([
      ("Are these real exam questions?", "No. We wrote them ourselves, in the style of the A2 exam: short conversations and messages, and questions with three answers. The voices are made by a computer. " + DUO),
      ("How long is the real A2 listening exam?", 'The listening part (<i lang="nl">Luisteren</i>) of the inburgering exam takes 45 minutes, on a computer. Read <a href="../blog/inburgering-exam-a2/">what the A2 exam asks, part by part</a>, with the official sources.'),
      ("May I listen twice?", "Here you may, as often as you like. To practise for the exam, read the question first and try to answer after listening once."),
  ])}
  {more('a2-listening-test')}"""
    return ("a2-listening-test", "Dutch A2 listening test: free practice with answers", "Practise listening for the inburgering A2 exam: nine short Dutch recordings with 14 questions, and every answer explained. Free, no account.", main, "cover-a2-listening-test", "Big headphones with a speech bubble that says A2")


def knm_test(play, D) -> tuple:
    body, n = "", 0
    for i, theme in enumerate(load("knm")):
        for q in theme["qs"]:
            n += 1
            src = ", ".join(f'<a href="{e(u)}" lang="nl">{e(l)}</a>' for l, u in q["src"])
            body += question(n, q["nl"], q["o"], q["a"], attrs=f' data-t="{i}" data-en="{e(t(theme["en"]))}"', before=f'<p class="en">{e(t(q["en"]))}</p>',
                             why=f'<p>{e(t(q["why"]))}</p><p class="src">{t("Source")}: {src}</p>')
    main = f"""{band('blue', 'KNM practice test', '16 questions in Dutch, two from each of the 8 themes. After every answer you read why, in English. Free, no account.', 'exam', D, 472, 572, 'knm-test')}
  <section class="wrap quiz" id="test" data-quiz="knm" aria-label="{t('The test')}">
    {BAR}{body}
    {next_row()}
    {result('Your score', start('knm_test', play), 'Starting is free. The full KNM practice exams are in Dutchy Volledig.', again('Try 16 others') + f' <a class="lk" href="{D}knm-pdf/">{t("All 40 as a free PDF")}</a> ' + share('Share this test'))}
  </section>{says()}
  {faq([
      ("Are these real exam questions?", "No. We wrote them ourselves, following the official list of what you need to know. " + DUO),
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


def get_app(text: str, stores: str) -> str:
    """Both store badges right under the game (the owner, 2 Jan 2027: a download button for each platform under the games).
    It stands under the score and the scoreboard too, and waits while a round is played (games.css)."""
    return f'<section class="gm-app" aria-labelledby="app-h"><div class="gm-get"><h2 id="app-h">Get the Dutchy app</h2><p>{text}</p>{stores}</div></section>'


def game_list(badges) -> tuple:
    rows = "".join(f'<li><a class="gm-card" href="{f}/"><div class="gm-pic" data-gm="{g}"></div><div><h2>{t}</h2><p>{p}</p><span class="go">Play</span></div></a></li>' for f, t, g, p in GAMES)
    main = f"""  <section class="wrap block pr-hub"><h1>Dutch games</h1>
    <p class="lead">One minute each, in three levels. Get on the scoreboard. Free, and you don't need an account.</p>
    <ul class="gm-list">{rows}</ul></section>
  {get_app("Want to learn more Dutch? Dutchy takes you from your first words to your exam, and it's free to start.", badges("dutchy/games", "games"))}
  {more('games')}"""
    return ("games", "Dutch games online: de or het, and word order (free)", "Free games for learning Dutch: choose de or het, and kick the verb to the end of the sentence. Three levels and a weekly scoreboard. No account needed.", main, "cover-games", "A green boot kicks the Dutch word ben, which refuses to move")


def game_page(slug: str, lead: str, ask: str, medium: str, rest: str, badges) -> str:
    """One game: its start screen stands in the page, games.js plays it in the same place."""
    _, name, key, _ = next(g for g in GAMES if g[0] == slug)
    G = load("games")["kicks" if key == "kick" else "nouns"]
    data = json.dumps(G, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    title = name if name.endswith("?") else name + "."
    levels = "".join(f'<button type="button"><b>{l}</b>{p} points<br>an answer</button>' for l, p in (("A1", 10), ("A2", 20), ("B1", 30)))
    return f"""  <div class="gm-duo">
  <section class="gm" id="game" data-game="{key}" data-title="{title}" data-privacy="../../privacy/#games-website" aria-label="{name}">
    <div class="gm-start">
      <div class="gm-pic" data-gm="{key}"></div>
      <h1>{name}</h1><p class="lead">{lead}</p>
      <div class="gm-levels" role="group" aria-label="Level">{levels}</div>
      <button type="button" class="go gm-go">Play</button>
      <noscript><p>The game needs JavaScript. The rules below work without it.</p></noscript>
    </div>
  </section>
  <section class="gm-board" id="board" aria-labelledby="board-h">
    <h2 id="board-h">Scoreboard</h2><p class="gm-sub">The best score of each player.</p>
    <div class="gm-seg" role="group" aria-label="Which scores"><button type="button" aria-pressed="true">This week</button><button type="button" aria-pressed="false">All time</button></div>
    <div class="gm-rows" role="status"></div>
  </section>
  {get_app(ask, badges(f"dutchy/games/{slug}", medium))}
  </div>
  <script type="application/json" id="game-data">{data}</script>
  {rest}
  <section class="wrap block pr-more" aria-labelledby="more-h"><h2 id="more-h">Play and practise more</h2><ul>{"".join(f'<li><a class="lk" href="../{f}/">{t}</a></li>' for f, t, _, _ in GAMES if f != slug)}{"".join(f'<li><a class="lk" href="../../{f}/">{"De or het checker" if f == "de-het" else t}</a></li>' for f, t, _, _ in CARDS if f != "games")}</ul></section>"""


def game_de_het(badges) -> tuple:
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
    main = game_page("de-het", "A word walks in. Which door is right? You have one minute and three lives.", "Want more words like these? In Dutchy you learn each noun together with its de or het, and you hear how it sounds. It's free to start.", "game_de_het", rest, badges)
    return ("games/de-het", "De or het game: play online with a scoreboard (free)", "Play de or het: two doors, one minute, three lives. Levels A1, A2 and B1, with the right answers after the round and a weekly scoreboard. Free, no account.", main, "cover-de-het-game", "The Dutch word huis stands between a blue door, de, and a yellow door, het")


def game_kick(badges) -> tuple:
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
    main = game_page("kick-the-verb", "“Omdat” kicks the verb to the end. “Want” doesn't. Kick it or leave it? You have one minute and three lives.", "Want to get better at this? In Dutchy you practise word order in every unit, a little at a time. It's free to start.", "game_kick", rest, badges)
    return ("games/kick-the-verb", "Kick the verb: a Dutch word order game (free)", "Does the verb go to the end? Kick it or leave it after omdat, want, als, dat and more. Levels A1, A2 and B1, with a weekly scoreboard. Free, no account.", main, "cover-kick-the-verb", "A green boot kicks the Dutch word ben, which refuses to move")


def hub(D) -> tuple:
    rows = "".join(f'<li class="read"><a href="../{f}/"><img src="{D}img/print/{img}.webp" alt="" width="1200" height="630"><h2>{t(name)}</h2><p>{t(p)}</p></a></li>'
                   for f, name, p, img in CARDS if _lang == "en" or f in TRANSLATED)
    rest = "" if _lang == "en" else f'<p class="next-row"><a class="lk" href="{D}practice/">{t("Games and more, in English")}</a></p>'
    main = f"""  {tongues('practice', D)}<section class="wrap block pr-hub"><h1>{t('Free Dutch practice')}</h1>
    <p class="lead">{t("Tests and tools for people who are learning Dutch. Free, and you don’t need an account.")}</p>
    <ul class="reads all">{rows}</ul>{rest}</section>"""
    return ("practice", "Free Dutch practice: level test, A2 tests, KNM", "Free Dutch practice online: find your level, try A2 reading and listening, and take a KNM practice test with explained answers. No account needed.", main, "cover-dutch-b1-exam", "A signpost at a fork in a cycle path: Inburgering one way, Staatsexamen the other")


def pages(page, crumbs, newsletter, play, seo_tags, badges) -> dict:
    out = {}
    tests = lambda D: [hub(D), level_test(play, D), reading_test(play, D), listening_test(play, D), knm_test(play, D)]
    games = [game_list(badges), game_de_het(badges), game_kick(badges)]
    for slug, title, description, main, image, alt in tests("../") + [de_het(play, "../")] + games:
        folder = f"dutchy/{slug}"
        play_it = slug.startswith("games/")
        name = {"practice": "Free practice"}.get(slug) or next(x for f, x, *_ in ([(f"games/{g[0]}", g[1]) for g in GAMES] + CARDS) if f == slug)
        trail = [("Dutchy", "dutchy/")] + ([] if slug == "practice" else [("Free practice", "dutchy/practice/")]) + ([("Dutch games", "dutchy/games/")] if play_it else []) + [(name, folder + "/")]
        css, js = ("pages.css", "practice/practice.css"), "practice/practice.js"
        if slug.startswith("games"):
            css, js = css + ("games/games.css",), ("games/scenes.js",) + (("games/owly.js", "games/games.js") if play_it else ())
        kind = "WebPage" if slug in ("practice", "games") else ["Game", "LearningResource"] if play_it else "LearningResource"
        out[folder] = page(folder, title, description, main + "\n  " + newsletter(folder, "practice"), [ld(kind, title, description, folder, "en"), crumbs(*trail)], seo_tags,
                           image=f"dutchy/img/print/{image}.jpg", alt=alt, css=css, cls="pg", js=js, alts=twins(slug))
    for lang in LANGS:
        use(lang)
        for slug, title, description, main, image, alt in tests("../../"):
            folder = f"dutchy/{lang}/{slug}"
            title, description = t(title), t(description)
            trail = [("Dutchy", "dutchy/"), (t("Free Dutch practice"), f"dutchy/{lang}/practice/")] + ([] if slug == "practice" else [(title, folder + "/")])
            out[folder] = page(folder, title, description, main, [ld("WebPage" if slug == "practice" else "LearningResource", title, description, folder, lang), crumbs(*trail)], seo_tags,
                               image=f"dutchy/img/print/{image}.jpg", alt=alt, css=("pages.css", "practice/practice.css"), cls="pg", js="practice/practice.js",
                               alts=twins(slug), lang=lang, rtl=lang in RTL)
    use("en")
    if _missing:
        raise SystemExit("site/content/dutchy/practice/i18n: not translated yet\n" + "\n".join(dict.fromkeys(_missing)))
    return out


def twins(slug: str) -> dict:
    return {"en": f"dutchy/{slug}", **{l: f"dutchy/{l}/{slug}" for l in LANGS}} if slug in TRANSLATED else {}


def ld(kind, title: str, description: str, folder: str, lang: str) -> dict:
    return {"@type": kind, "name": title, "description": description, "url": "{{SITE_URL}}/" + folder + "/", "inLanguage": lang, "isAccessibleForFree": True,
            "publisher": {"@id": "{{SITE_URL}}/#organization"}}
