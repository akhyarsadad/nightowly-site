"""Dutchy's own page parts, used by build.py: the shared header and footer, the landing page (one source for English
and Dutch), the newsletter block and the blog. Nothing here is published as a file.

Four switches, to flip when the world changes (then build, look, push):
  APP_12        True since app version 1.2.0 is in the stores (30 Dec 2026).
  WEB_PRO       True once a test purchase through WEB_PRO_LINK opened Dutchy Pro in the app: Pro is then sold on the web too.
  CREATORS      True once a creator's code or link works (CREATOR_CODES and the prices behind it): the coupon line and field.
  IPHONE_LIVE   True once Apple has released Dutchy: the App Store badge becomes a link and the 'soon' words go.
Pro's payment link works only with APP_12: older apps sell a store Pro on top of a web Volledig, so the page must not send anybody
into two subscriptions.
  GA_ID         Google Analytics: the measurement ID (G-...) of the site's web stream. Empty: no statistics, no cookie bar and no
                word about them in the privacy statement.
A build can try them without a change here: DUTCHY_WEB_PRO=1 DUTCHY_CREATORS=1 DUTCHY_IPHONE_LIVE=1 DUTCHY_GA_ID=G-TEST123456 python site/build.py _site
"""

import html
import json
import os
import re
from datetime import date
from pathlib import Path

import markdown

import practice_pages

HERE = Path(__file__).resolve().parent
CONTENT = HERE / "content" / "dutchy"

APP_12 = os.environ.get("DUTCHY_APP_12", "1") == "1"  # live on Google Play since 30 Dec 2026
IPHONE_LIVE = os.environ.get("DUTCHY_IPHONE_LIVE", "") == "1" or False
WEB_PRO_LINK = "https://pay.rev.cat/cigqiqiwoumwacio/"  # RevenueCat, offering web_pro (3, 6 and 12 months), the owner, 30 Dec 2026
WEB_PRO = os.environ.get("DUTCHY_WEB_PRO", "") == "1" or False
CREATORS = os.environ.get("DUTCHY_CREATORS", "") == "1" or False
WEB_PRO_URL = os.environ.get("DUTCHY_WEB_PRO_URL", WEB_PRO_LINK if APP_12 and WEB_PRO else "")
# Pro on the web for 6 and 12 months (the owner, 30 Dec 2026); 3 months is 24.99, as in the app. The same on the payment page.
PRO_LENGTHS = [(6, "47.48", "7.91"), (12, "89.96", "7.50")]
if WEB_PRO_URL and not APP_12:
    raise SystemExit("WEB_PRO_URL needs APP_12: app 1.2.0 is the first that never sells a second subscription")

GA_ID = os.environ.get("DUTCHY_GA_ID", "G-L3EHN89KZN")  # public: it stands in every page (its container is GTM-W9ZX44W2; the owner, 1 Jan 2027)
if GA_ID and not re.fullmatch(r"G-[A-Z0-9]{6,14}", GA_ID):
    raise SystemExit(f"GA_ID must be a measurement ID like G-AB12CD34EF (got {GA_ID!r})")

API = "https://dutchy-ai.akhyarsadad.workers.dev"
APP_STORE = "https://apps.apple.com/app/id6843675459"


def play(medium: str, campaign: str = "") -> str:
    """The Google Play link. The referrer shows up in Play Console, so we can see which page brings installs."""
    ref = f"utm_source%3Dsite%26utm_medium%3D{medium}" + (f"%26utm_campaign%3D{campaign}" if campaign else "")
    return f"https://play.google.com/store/apps/details?id=app.dutchy&amp;referrer={ref}"


# ---------------------------------------------------------------- header and footer

THEME_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="i-moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/><g class="i-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g></svg>'
WORDS = {
    "en": dict(how="How it works", prices="Prices", faq="FAQ", support="Support", other="Nederlands", other_lang="nl",
               dark="Switch to the dark theme", light="Switch to the light theme", by="Dutchy by", privacy="Privacy statement",
               terms="Terms of use", feedback="Feedback", gift="Give a gift", pdf="Free KNM PDF", practice="Free practice", footer="Footer", social="Dutchy on social media"),
    "nl": dict(how="Zo werkt het", prices="Prijzen", faq="Vragen", support="Support", other="English", other_lang="en",
               dark="Schakel over naar het donkere thema", light="Schakel over naar het lichte thema", by="Dutchy van",
               privacy="Privacyverklaring", terms="Gebruiksvoorwaarden", feedback="Feedback", gift="Cadeau geven",
               pdf="Gratis KNM-pdf", practice="Gratis oefenen", footer="Voettekst", social="Dutchy op sociale media"),
}
# English pages with no Dutch twin: the language switch goes to the Dutch home page.
ONLY_EN = ("dutchy/practice", "dutchy/level-test", "dutchy/knm-test", "dutchy/a2-reading-test", "dutchy/a2-listening-test", "dutchy/de-het", "dutchy/games", "dutchy/knm-pdf", "dutchy/blog", "dutchy/c") + tuple(f"dutchy/{l}/" for l in practice_pages.LANGS)


def up(folder: str, target: str) -> str:
    """A relative link from the folder `folder` to the folder `target`, both from the site root."""
    p = os.path.relpath(target or ".", folder)
    return "./" if p == "." else p.rstrip("/") + "/"


def lang_of(folder: str) -> str:
    return "nl" if folder == "dutchy/nl" or folder.startswith("dutchy/nl/") else "en"


def header(folder: str) -> str:
    """The one header of every Dutchy page. `folder` is the page's place from the site root."""
    lang = lang_of(folder)
    w, home = WORDS[lang], "dutchy/nl" if lang == "nl" else "dutchy"
    h = "" if folder == home else up(folder, home)
    here = lambda f: ' aria-current="page"' if folder == f else ""
    blog = ' aria-current="page"' if folder.startswith("dutchy/blog") else ""
    if lang == "nl":
        twin = folder.replace("dutchy/nl", "dutchy", 1)
    elif folder.startswith(ONLY_EN):
        twin = "dutchy/nl"
    else:
        twin = folder.replace("dutchy", "dutchy/nl", 1)
    return f"""<header class="site-header has-menu">
  <div class="wrap">
    <a class="brand" href="{up(folder, home)}">
      <img src="{up(folder, 'dutchy/img')}icon-256.webp" alt="" width="34" height="34">
      <span class="brand-name">Dutchy</span>
    </a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="nav" aria-label="Dutchy" id="site-nav">
      <a href="{h}#how">{w['how']}</a>
      <a href="{h}#plans">{w['prices']}</a>
      <a href="{up(folder, 'dutchy/practice')}"{here('dutchy/practice')}>{w['practice']}</a>
      <a href="{up(folder, 'dutchy/blog')}"{blog}>Blog</a>
      <a href="{h}#faq">{w['faq']}</a>
      <a href="{up(folder, home + '/support')}"{here(home + '/support')}>{w['support']}</a>
    </nav>
    <a class="lang-switch" href="{up(folder, twin)}" hreflang="{w['other_lang']}" lang="{w['other_lang']}">{w['other']}</a>
    <button class="theme-btn" type="button" hidden aria-label="{w['dark']}" data-to-dark="{w['dark']}" data-to-light="{w['light']}">{THEME_SVG}</button>
  </div>
</header>"""


# The question before any statistics: No and Yes weigh the same, as in the app. stats.js shows the bar and does the rest.
STATS = {
    "en": dict(label="Cookies", ask="The website is asking for a cookie.", more="What is it for?",
               link="#visitor-statistics-website", no="No, thanks", yes="Yes, sure"),
    "nl": dict(label="Cookies", ask="De website vraagt om een cookie.", more="Waarvoor is die?",
               link="#bezoekcijfers-website", no="Nee, bedankt", yes="Ja, prima"),
}


def stats(folder: str) -> str:
    """The cookie bar and its script, under the footer. Not on the page that shows a gift code: that code is worth money, and no
    other company's script runs beside it."""
    if not GA_ID or folder.endswith("cadeau/klaar"):
        return ""
    lang = lang_of(folder)
    t = STATS[lang]
    privacy = up(folder, ("dutchy/nl" if lang == "nl" else "dutchy") + "/privacy") + t["link"]
    return f"""
<section class="stats" id="stats" data-id="{GA_ID}" aria-label="{t['label']}" hidden>
  <p>{t['ask']} <a href="{privacy}">{t['more']}</a></p>
  <div><button type="button" value="no">{t['no']}</button><button type="button" value="yes">{t['yes']}</button></div>
</section>
<script src="{up(folder, 'dutchy')}stats.js" defer></script>"""


# Dutchy's own accounts, in every footer (the owner, 2 Jan 2027: "add social media handle as well in footer"): name, handle, link, logo.
SOCIAL = [
    ("Instagram", "@owlythedutchy", "https://www.instagram.com/owlythedutchy/", "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"),
    ("TikTok", "@dutchy.app", "https://www.tiktok.com/@dutchy.app", "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"),
    ("Facebook", "Dutchy", "https://www.facebook.com/profile.php?id=61598198276051", "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"),
]


def footer(folder: str) -> str:
    lang = lang_of(folder)
    w, home = WORDS[lang], "dutchy/nl" if lang == "nl" else "dutchy"
    links = [(home + "/pro", "Dutchy Pro"), (home + "/privacy", w["privacy"]), (home + "/terms", w["terms"]), (home + "/support", w["support"]),
             (home + "/feedback", w["feedback"]), (home + "/cadeau", w["gift"]), ("dutchy/practice", w["practice"]), ("dutchy/knm-pdf", w["pdf"]), ("dutchy/blog", "Blog")]
    items = "\n".join(f'      <a href="{up(folder, f)}">{t}</a>' for f, t in links)
    bar = stats(folder)
    if bar:
        items += f'\n      <button type="button" data-stats hidden>{STATS[lang]["label"]}</button>'
    social = "\n".join(f'      <a href="{url}" rel="me noopener"><svg viewBox="0 0 24 24" width="22" height="22" role="img" aria-label="{name}"><path fill="currentColor" d="{d}"/></svg><span>{handle}</span></a>' for name, handle, url, d in SOCIAL)
    return f"""<footer class="site-footer">
  <div class="wrap">
    <span>{w['by']} <a href="{up(folder, '')}" lang="en">night owly</a></span>
    <nav aria-label="{w['footer']}">
{items}
    </nav>
    <nav class="social" aria-label="{w['social']}">
{social}
    </nav>
  </div>
</footer>{bar}"""


# ---------------------------------------------------------------- the newsletter

NEWS = {
    "en": dict(
        h="Owly's post",
        p="One thing that trips people up in Dutch, with sentences you can use the same day. Free, twice a month at most.",
        label="Your e-mail address", button="Send me the post", busy="One moment…",
        small='We first mail you a link to confirm. Every mail has a link to stop. <a href="{privacy}">How we handle your address</a>',
        done="Check your inbox. One tap on the button in our mail, and you're on the list.",
        bad_email="That doesn't look like an e-mail address yet.",
        limited="That's a lot of tries. Please try again later.",
        off="Sign-up isn't open yet. Please come back in a few days.",
        failed="That didn't work. Check your connection and try again.",
    ),
    "nl": dict(
        h="De post van Owly",
        p="Eén ding waar veel mensen over struikelen in het Nederlands, met zinnen die je dezelfde dag gebruikt. Gratis, hooguit twee keer per maand. De mails zijn in het Engels.",
        label="Je e-mailadres", button="Stuur me de post", busy="Moment…",
        small='Je krijgt eerst een mail met een link om te bevestigen. In elke mail staat een link om te stoppen. <a href="{privacy}">Wat we met je adres doen</a>',
        done="Kijk in je inbox. Eén tik op de knop in onze mail en je staat op de lijst.",
        bad_email="Dit lijkt nog geen e-mailadres.",
        limited="Dat zijn veel pogingen. Probeer het later opnieuw.",
        off="Aanmelden kan nog niet. Kom over een paar dagen terug.",
        failed="Dat lukte niet. Controleer je verbinding en probeer het opnieuw.",
    ),
}


def newsletter(folder: str, where: str) -> str:
    """The sign-up block. `where` says which page it stands on; the server keeps only that word with the address."""
    lang = lang_of(folder)
    t = NEWS[lang]
    d = up(folder, "dutchy")
    d = "" if d == "./" else d
    privacy = up(folder, ("dutchy/nl" if lang == "nl" else "dutchy") + "/privacy") + ("#newsletter-website" if lang == "en" else "#nieuwsbrief-website")
    says = html.escape(json.dumps({k: t[k] for k in ("busy", "done", "bad_email", "limited", "off", "failed")}, ensure_ascii=False), quote=True)
    return f"""<section class="post" id="post" aria-labelledby="post-h" data-scene>
    <div class="wrap">
      <div class="post-box" aria-hidden="true">
        <img class="env" src="{d}img/print/envelope.webp" alt="" width="212" height="142" loading="lazy">
        <img class="mailbox" src="{d}img/print/mailbox.webp" alt="" width="264" height="336" loading="lazy">
        <img class="owl" src="{d}img/owly/happy.svg" alt="" width="248" height="226" loading="lazy">
      </div>
      <div>
        <h2 id="post-h">{t['h']}</h2>
        <p class="say">{t['p']}</p>
        <form class="news" action="{API}/v1/news/join" method="post" data-says="{says}" novalidate>
          <input type="hidden" name="lang" value="{lang}"><input type="hidden" name="where" value="{where}">
          <label for="news-mail">{t['label']}</label>
          <div class="news-row">
            <input id="news-mail" name="email" type="email" autocomplete="email" inputmode="email" required maxlength="254" aria-describedby="news-say">
            <button class="go" type="submit">{t['button']}</button>
          </div>
          <div class="news-trap" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
          <p class="news-say" id="news-say" role="status"></p>
          <p class="news-small">{t['small'].format(privacy=privacy)}</p>
        </form>
      </div>
    </div>
  </section>"""


# ---------------------------------------------------------------- the stores

SOON = """<dialog id="soon" class="soon" aria-labelledby="soon-h">
  <h2 id="soon-h">[[Almost on iPhone||Bijna op iPhone]]</h2>
  <p>[[Dutchy is in review at Apple. Owly's post tells you the day it opens. On Android you can start now.||Apple beoordeelt Dutchy nu. In de post van Owly lees je wanneer hij er is. Op Android kun je nu al beginnen.]]</p>
  <form method="dialog">
    <button class="go" value="post">[[Tell me when||Laat het me weten]]</button>
    <button class="lk x" value="no">[[Not now||Niet nu]]</button>
  </form>
</dialog>"""


# Dutchy runs on a phone, so on a computer a Start button shows a code to scan. The code opens dutchy/?app (nl/?app), and
# news.js sends that phone on to its own store. Made with: segno.make(URL, error="m").save(FILE, scale=4, border=2, dark="#241e1b", light="#fff")
SCAN = """<dialog id="scan" class="soon scan" aria-labelledby="scan-h">
  <h2 id="scan-h">[[Open Dutchy on your phone||Open Dutchy op je telefoon]]</h2>
  <img src="{qr}" alt="[[A code to scan||Een code om te scannen]]" width="200" height="200" loading="lazy">
  <p>[[Point your phone's camera at the code. Starting is free, and you need no account.||Richt de camera van je telefoon op de code. Beginnen is gratis en je hebt geen account nodig.]]</p>
  <form method="dialog">
    <a class="lk" id="scan-play" href="{play}">[[Open Google Play here||Open Google Play hier]]</a>
    <button class="lk x" value="no">[[Close||Sluiten]]</button>
  </form>
</dialog>"""


def soon(lang: str, folder: str = "") -> str:
    """The windows behind a Start button (news.js opens them): 'not on the App Store yet' for an iPhone (without it, news.js
    sends an iPhone to the App Store), and the code to scan for a computer."""
    d = up(folder, "dutchy") if folder else ""
    scan = SCAN.format(qr=f"{d}img/qr-app-{lang}.svg", play=play("scan"))
    return pick(("" if IPHONE_LIVE else SOON + "\n") + scan, lang)


def phones(lang: str) -> str:
    """Said where people pay, for as long as there is no iPhone app: {{PHONES}}."""
    return "" if IPHONE_LIVE else pick("[[For Android phones now. On an iPhone, wait until Dutchy is in the App Store.||Nu voor Android-telefoons. Heb je een iPhone? Wacht dan tot Dutchy in de App Store staat.]]", lang)


def pro_lengths(lang: str) -> str:
    """{{PRO_LENGTHS}}: Pro's longer periods, where the web sells it."""
    money = lambda v: f"€{v}" if lang == "en" else "€&nbsp;" + v.replace(".", ",")
    month, per = ("months", "a month") if lang == "en" else ("maanden", "per maand")
    return '<ul class="lengths">' + "".join(
        f"<li><span>{n} {month} <small>{money(each)} {per}</small></span> <b>{money(total)}</b></li>" for n, total, each in PRO_LENGTHS) + "</ul>"


def badges(folder: str, medium: str, lazy: bool = True) -> str:
    """Both store badges: the App Store, then Google Play, everywhere in that order (the owner, 29 Dec 2026: "like before")."""
    d, nl = up(folder, "dutchy"), lang_of(folder) == "nl"
    wait = ' loading="lazy"' if lazy else ""
    apple = f'<img src="{d}img/badge-app-store.svg" alt="{{}}" width="120" height="40"{wait}>'
    ios = (f'<a href="{APP_STORE}">' + apple.format("Download in de App Store" if nl else "Download on the App Store") + "</a>" if IPHONE_LIVE else
           '<button type="button" data-soon aria-haspopup="dialog">' + apple.format("App Store: binnenkort" if nl else "App Store: coming soon") + "</button>")
    return (f'<div class="stores">{ios}<a href="{play(medium, "nl" if nl else "")}"><img src="{d}img/badge-google-play.png" '
            f'alt="{"Ontdek het op Google Play" if nl else "Get it on Google Play"}" width="161" height="48"{wait}></a></div>')


# ---------------------------------------------------------------- the landing page

# The app of version 1.2.0, on the site since 29 Dec 2026 (the owner: "screenshots needs new"), before the stores have it.
SHOTS = [
    ("img/v3/{lang}-leren.webp", "The course: units with their lessons, one after the other", "De cursus: units met hun lessen, een voor een"),
    ("img/v3/{lang}-vandaag.webp", "Today: a street with a house per task, and one Start button", "Vandaag: een straat met een huis per taak, en één Start-knop"),
    ("img/v3/{lang}-examen.webp", "Exam: a stamp for each part, and the days you have left", "Examen: een postzegel per onderdeel, en de dagen die je nog hebt"),
]
STARS = "".join(
    f'<i style="left:{x}%;top:{y}%;--i:{i}"></i>'
    for i, (x, y) in enumerate([(4, 12), (11, 34), (19, 8), (27, 24), (36, 11), (45, 30), (53, 7), (61, 20), (70, 9), (78, 31), (86, 14), (94, 26), (8, 52), (57, 44), (90, 50)])
)


def pick(text: str, lang: str) -> str:
    """[[English||Nederlands]] becomes the page's own language."""
    return re.sub(r"\[\[(.*?)\|\|(.*?)\]\]", lambda m: m.group(1 if lang == "en" else 2), text, flags=re.S)


def switch(text: str) -> str:
    """<!--if NAME-->…<!--else-->…<!--end--> for the switches above; no block inside a block."""
    flags = {"app12": APP_12, "iphone": IPHONE_LIVE, "webpro": bool(WEB_PRO_URL), "proapp": APP_12 and not WEB_PRO_URL, "creators": APP_12 and CREATORS, "stats": bool(GA_ID)}

    def part(m: re.Match) -> str:
        yes, _, no = m.group(2).partition("<!--else-->")
        return yes if flags[m.group(1)] else no

    return re.sub(r"<!--if (\w+)-->(.*?)<!--end-->", part, text, flags=re.S)


def faq_ld(body: str) -> str:
    """The questions on the page, as the FAQPage data search engines read: one text, never two that drift apart."""
    items = []
    for q, a in re.findall(r"<summary>(.*?)</summary>\s*(.*?)\s*</details>", body, re.S):
        plain = lambda s: html.unescape(" ".join(re.sub(r"<[^>]+>", " ", s).split())).replace(" ,", ",").replace(" .", ".")
        items.append({"@type": "Question", "name": plain(q), "acceptedAnswer": {"@type": "Answer", "text": plain(a)}})
    return json.dumps(items, ensure_ascii=False, indent=2)


def two_tongues(name: str, sub: str, lang: str, seo_tags) -> str:
    """A page whose English and Dutch texts are one file in site/content/dutchy/: the landing page (sub "") and pro ("/pro")."""
    folder = ("dutchy" if lang == "en" else "dutchy/nl") + sub
    d = up(folder, "dutchy").replace("./", "", 1) if folder == "dutchy" else up(folder, "dutchy")
    text = switch(pick((CONTENT / f"{name}.html").read_text(encoding="utf-8"), lang))
    text = re.sub(r"\{\{PLAY:([\w-]+)\}\}", lambda m: play(m.group(1), "" if lang == "en" else "nl"), text)
    text = re.sub(r"\{\{STORES:([\w-]+)\}\}", lambda m: badges(folder, m.group(1), m.group(1) != "hero_badge"), text)
    for i, (src, en, nl) in enumerate(SHOTS, 1):
        text = text.replace("{{SHOT_%d}}" % i, f'src="{d}{src.format(lang=lang)}" alt="{en if lang == "en" else nl}"')
    text = re.sub(r"\{\{OWLY:(\w+)\}\}", lambda m: (HERE / "dutchy/img/owly" / f"{m.group(1)}.svg").read_text(encoding="utf-8").strip(), text)
    title = re.search(r"<title>(.*?)</title>", text).group(1)
    description = re.search(r'<meta name="description" content="(.*?)">', text).group(1)
    fill = {
        "{{LANG}}": lang, "{{D}}": d, "{{ROOT}}": up(folder, ""), "{{STARS}}": STARS, "{{APP_STORE}}": APP_STORE,
        "{{SEO}}": seo_tags(folder, lang, html.unescape(title), html.unescape(description), ("dutchy/nl" if lang == "en" else "dutchy") + sub),
        "{{HEADER}}": header(folder), "{{FOOTER}}": footer(folder), "{{NEWSLETTER}}": newsletter(folder, "home"), "{{SOON}}": soon(lang, folder), "{{PHONES}}": phones(lang), "{{PRO_LENGTHS}}": pro_lengths(lang),
        "{{BLOG_LATEST}}": cards(posts()[:3], folder), "{{FAQ_LD}}": faq_ld(text),
        "{{QR}}": f'<img src="{d}img/qr-app-{lang}.svg" alt="" width="132" height="132" loading="lazy">',
        "{{DESCRIPTION}}": html.unescape(description).replace('"', "'"),
    }
    for k, v in fill.items():
        text = text.replace(k, v)
    return text


# ---------------------------------------------------------------- privacy, terms, delete account

# The band on top: its colour, its printed picture (tools/print/art.cjs, TOPS) and that picture's size.
TOPS = {"privacy": ("blue", "lock", 576, 696), "terms": ("yellow", "terms", 720, 696), "delete": ("orange", "bin", 600, 720)}


def long_text(body: str, nav: str, lang: str, d: str) -> str:
    """A long text page: the title and its first line in a band with a picture, then the text beside a list of its parts."""
    colour, art, w, h = TOPS[nav if nav in TOPS else "delete"]
    title, lead, rest = re.match(r"\s*<h1[^>]*>(.*?)</h1>\s*<p>(.*?)</p>(.*)", body, re.S).groups()
    # The longest Dutch words may break on a phone, where the picture stands beside them.
    title = title.replace("Gebruiksvoorwaarden", "Gebruiks&shy;voorwaarden").replace("Privacyverklaring", "Privacy&shy;verklaring")
    heads = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', rest, re.S)
    parts = "".join(f'<li><a href="#{i}">{t}</a></li>' for i, t in heads)
    word = "Op deze pagina" if lang == "nl" else "On this page"
    # On a phone the list is folded; a short page needs none.
    fold = f'      <details class="toc-s"><summary>{word}</summary><ul>{parts}</ul></details>\n' if len(heads) > 4 else ""
    return f"""<main id="main" class="pg">
  <section class="top {colour}">
    <div class="wrap">
      <div class="top-in">
        <h1{" class=long" if "&shy;" in title else ""}>{title}</h1>
        <p class="lead">{re.sub(r"^<em>(.*)</em>$", r"\1", lead, flags=re.S)}</p>
      </div>
      <img class="top-art" src="{d}img/print/top-{art}.webp" alt="" width="{w}" height="{h}" fetchpriority="high">
    </div>
  </section>
  <div class="wrap split block doc">
    <nav class="toc{"" if fold else " toc-short"}" aria-label="{word}">
{fold}      <div class="toc-l"><p>{word}</p><ul>{parts}</ul></div>
    </nav>
    <article>
{rest.strip()}
    </article>
  </div>
</main>"""


# ---------------------------------------------------------------- the blog

def posts() -> list[dict]:
    """The articles, newest first. Each is content/dutchy/blog/<slug>.md with a small header of key: value lines."""
    out = []
    for f in sorted((CONTENT / "blog").glob("*.md")):
        head, _, body = f.read_text(encoding="utf-8").partition("\n---\n")
        meta = dict(re.findall(r"^(\w+): (.*)$", head, re.M))
        missing = {"title", "description", "date", "short"} - meta.keys()
        if missing:
            raise SystemExit(f"{f.name}: no {', '.join(sorted(missing))}")
        words = len(re.sub(r"[^\w\s]", " ", body).split())
        out.append(dict(meta, slug=f.stem, body=body, updated=meta.get("updated", meta["date"]), minutes=max(2, round(words / 220))))
    return sorted(out, key=lambda p: (p["date"], -int(p.get("order", 0))), reverse=True)


def day(iso: str, lang: str = "en") -> str:
    d = date.fromisoformat(iso)
    nl = "januari februari maart april mei juni juli augustus september oktober november december".split()
    return f"{d.day} {nl[d.month - 1] if lang == 'nl' else d.strftime('%B')} {d.year}"


def cards(items: list[dict], folder: str, level: int = 3) -> str:
    d = up(folder, "dutchy")
    d = "" if d == "./" else d
    blog = up(folder, "dutchy/blog")
    blog = "" if blog == "./" else blog
    en = "" if lang_of(folder) == "en" else ' lang="en"'
    li = "".join(
        f"""
        <li class="read"><a href="{blog}{p['slug']}/"{en}>
          <img src="{d}img/print/cover-{p['slug']}.webp" alt="" width="1200" height="630" loading="lazy">
          <h{level}>{html.escape(p['title'])}</h{level}>
          <p>{html.escape(p['short'])}</p>
        </a></li>"""
        for p in items
    )
    return f'<ul class="reads">{li}\n      </ul>'


ARTICLE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="theme-color" content="#f8ecd4" media="(prefers-color-scheme: light)" data-t="light">
<meta name="theme-color" content="#2b2947" media="(prefers-color-scheme: dark)" data-t="dark">
<script>try{{var d=document.documentElement,s=localStorage.getItem("nightowly-theme"),t=s==="light"||s==="dark"?s:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.setAttribute("data-theme",t);if(s===t)for(var m=document.querySelectorAll('meta[name="theme-color"]'),i=0;i<m.length;i++)m[i].media=m[i].getAttribute("data-t")===t?"all":"not all"}}catch(e){{}}</script>
<link rel="icon" href="{d}img/icon-64.png" type="image/png">
<link rel="apple-touch-icon" href="{d}img/icon-180.png">
<link rel="preload" href="{d}fonts/gabarito.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{root}assets/site.css">
<link rel="stylesheet" href="{d}dutchy.css">
<link rel="stylesheet" href="{d}news.css">
{css}
<link rel="alternate" type="application/rss+xml" title="Dutchy blog" href="{{{{SITE_URL}}}}/dutchy/blog/feed.xml">
{seo}
<script type="application/ld+json">
{ld}
</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>

{header}
<script src="{root}assets/site.js"></script>

<main id="main" class="{cls}">
{main}
</main>

{soon}
{footer}
<script src="{d}news.js" defer></script>{js}
</body>
</html>
"""


def _page(folder: str, title: str, description: str, main: str, ld: list, seo_tags, image: str = "", alt: str = "", article: bool = False, css: tuple = ("blog/blog.css",), cls: str = "bl", js="", alts: dict | None = None, lang: str = "en", rtl: bool = False) -> str:
    d, root = up(folder, "dutchy"), up(folder, "")
    seo = seo_tags(folder, lang, title, description, None, image=image, image_alt=alt, article=article, alts=alts)
    text = ARTICLE.format(
        title=html.escape(title), description=html.escape(description, quote=True), d=d, root=root, seo=seo, cls=cls,
        css="\n".join(f'<link rel="stylesheet" href="{d}{c}">' for c in css), js="".join(f'\n<script src="{d}{j}" defer></script>' for j in ([js] if isinstance(js, str) else js) if j),
        ld=json.dumps({"@context": "https://schema.org", "@graph": ld}, ensure_ascii=False, indent=1).replace("</", "<\\/"),
        header=header(folder), main=main, footer=footer(folder), soon=soon("en", folder),
    )
    if lang != "en":  # only the main part is translated: the rest says that it is English
        text = text.replace('<html lang="en">', f'<html lang="{lang}">', 1).replace('<a class="skip"', '<a lang="en" class="skip"', 1)
        text = re.sub(r'<(header|footer|dialog|section class="stats")(?=[ >])', r'<\1 lang="en"', text)
        if rtl:
            text = text.replace('<main id="main"', '<main dir="rtl" id="main"', 1)
    return text


def crumbs(*items: tuple[str, str]) -> dict:
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": n, "item": "{{SITE_URL}}/" + u} for i, (n, u) in enumerate(items, 1)]}


# A line in an article that asks one thing: {{app:text}} is the button to the app, {{pdf}} the free KNM questions.
def _asks(text: str, slug: str, d: str) -> str:
    app = lambda m: (
        f'<aside class="ask"><img src="{d}img/owly/wave.svg" alt="" width="248" height="226" loading="lazy">'
        f'<div><p>{m.group(1)}</p><a class="go" data-get href="{play("blog", slug)}">Start free</a></div></aside>'
    )
    pdf = (
        f'<aside class="ask"><img src="{d}img/print/exam.webp" alt="" width="236" height="286" loading="lazy">'
        f'<div><p>40 KNM practice questions in Dutch, each explained in English. Free, no e-mail needed.</p>'
        f'<a class="go" href="{d}knm-pdf/">Get the free PDF</a></div></aside>'
    )
    text = re.sub(r"<p>\{\{app:(.*?)\}\}</p>", app, text, flags=re.S)
    return text.replace("<p>{{pdf}}</p>", pdf)


def blog_post(p: dict, everything: list[dict], seo_tags) -> str:
    folder = f"dutchy/blog/{p['slug']}"
    d = up(folder, "dutchy")
    md = markdown.Markdown(extensions=["tables", "toc", "sane_lists", "attr_list", "md_in_html", "def_list"],
                           extension_configs={"toc": {"permalink": False, "toc_depth": "2-2"}}, output_format="html")
    body = md.convert(p["body"])
    body = _asks(body, p["slug"], d)
    body = body.replace("<table>", '<div class="table-scroll" tabindex="0" role="region" aria-label="Table, scrolls sideways"><table>').replace("</table>", "</table></div>")
    left = re.findall(r"\{\{(?!SITE_URL)[^}]*\}\}", body)
    if left:
        raise SystemExit(f"{p['slug']}: {left[0]} is not something an article can ask for")
    body = re.sub(r"<dt>(?!<em>)", '<dt lang="nl">', body)  # a pair is a Dutch sentence and its meaning; English ones are in italics
    body = re.sub(r"<(em|strong)>(-\w+|\w+-)</\1>", r'<\1 class="nb">\2</\1>', body)  # an ending never breaks after its hyphen
    toc = "".join(f'<li><a href="#{t["id"]}">{t["name"]}</a></li>' for t in md.toc_tokens)
    # The next reads: the ones named in the header, then the newest others.
    named = [x for s in p.get("next", "").split() for x in everything if x["slug"] == s]
    rest = [x for x in everything if x is not p and x not in named]
    checked = day(p["updated"])
    main = f"""  <article class="art">
    <header class="art-top"><div class="wrap">
      <p class="crumb"><a href="../">Blog</a></p>
      <h1>{html.escape(p['title'])}</h1>
      <p class="lead">{html.escape(p['short'])}</p>
      <p class="meta">By the people behind Dutchy. Checked on <time datetime="{p['updated']}">{checked}</time>. {p['minutes']} minutes to read.</p>
    </div></header>
    <div class="cover-in"><div class="wrap"><img class="cover" src="{d}img/print/cover-{p['slug']}.webp" alt="{html.escape(p.get('alt', ''), quote=True)}" width="1200" height="630" fetchpriority="high"></div></div>
    <div class="wrap art-in">
      <nav class="toc" aria-label="On this page"><b>On this page</b><ol>{toc}</ol></nav>
      <div class="prose">
{body}
      </div>
    </div>
  </article>
  {newsletter(folder, 'blog')}
  <section class="wrap next" aria-labelledby="next-h">
    <h2 id="next-h">Read next</h2>
      {cards((named + rest)[:3], folder)}
  </section>"""
    url = "{{SITE_URL}}/" + folder + "/"
    image = f"dutchy/img/print/cover-{p['slug']}.jpg"
    ld = [
        {"@type": "BlogPosting", "@id": url + "#article", "mainEntityOfPage": url, "headline": p["title"], "description": p["description"],
         "image": ["{{SITE_URL}}/" + image], "datePublished": p["date"], "dateModified": p["updated"], "inLanguage": "en",
         "author": {"@type": "Organization", "name": "Dutchy", "url": "{{SITE_URL}}/dutchy/"},
         "publisher": {"@type": "Organization", "@id": "{{SITE_URL}}/#organization", "name": "night owly", "url": "{{SITE_URL}}/",
                       "logo": {"@type": "ImageObject", "url": "{{SITE_URL}}/dutchy/img/icon-512.png"}},
         "isPartOf": {"@type": "Blog", "@id": "{{SITE_URL}}/dutchy/blog/#blog", "name": "Dutchy blog"}},
        crumbs(("Dutchy", "dutchy/"), ("Blog", "dutchy/blog/"), (p["title"], folder + "/")),
    ]
    return _page(folder, p.get("head", p["title"]), p["description"], main, ld, seo_tags, image=image, alt=p.get("alt", ""), article=True)


def blog_index(items: list[dict], seo_tags) -> str:
    folder = "dutchy/blog"
    title = "Dutch, explained: exams, grammar and daily life | Dutchy blog"
    description = "Clear guides to the inburgering exams, KNM, NT2, de and het, word order and speaking Dutch every day. Written in English, with the official sources."
    main = f"""  <section class="wrap bl-top">
    <h1>Dutch, explained.</h1>
    <p class="lead">The exams, the grammar and the talking, in plain English. Every article names its sources and the day we checked them.</p>
    {cards(items, folder, 2).replace('class="reads"', 'class="reads all"', 1).replace(' loading="lazy"', '', 1)}
    <p class="bl-pdf"><a class="lk" href="../practice/">Free practice: games, a level test, a KNM test and a de or het checker</a></p>
  </section>
  {newsletter(folder, 'blog')}"""
    ld = [
        {"@type": "Blog", "@id": "{{SITE_URL}}/dutchy/blog/#blog", "name": "Dutchy blog", "url": "{{SITE_URL}}/dutchy/blog/", "description": description, "inLanguage": "en",
         "publisher": {"@id": "{{SITE_URL}}/#organization"},
         "blogPost": [{"@type": "BlogPosting", "headline": p["title"], "url": "{{SITE_URL}}/dutchy/blog/" + p["slug"] + "/", "datePublished": p["date"]} for p in items]},
        crumbs(("Dutchy", "dutchy/"), ("Blog", "dutchy/blog/")),
    ]
    return _page(folder, title, description, main, ld, seo_tags)


def feed(items: list[dict], site_url: str) -> str:
    from email.utils import format_datetime
    from datetime import datetime, timezone

    e = lambda s: html.escape(s, quote=False)
    rows = "".join(
        f"""
    <item>
      <title>{e(p['title'])}</title>
      <link>{site_url}/dutchy/blog/{p['slug']}/</link>
      <guid>{site_url}/dutchy/blog/{p['slug']}/</guid>
      <pubDate>{format_datetime(datetime.combine(date.fromisoformat(p['date']), datetime.min.time(), timezone.utc))}</pubDate>
      <description>{e(p['description'])}</description>
    </item>"""
        for p in items
    )
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Dutchy blog</title>
    <link>{site_url}/dutchy/blog/</link>
    <atom:link href="{site_url}/dutchy/blog/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Dutch, explained: the exams, the grammar and daily life.</description>
    <language>en</language>{rows}
  </channel>
</rss>
"""


def write_all(out: Path, seo_tags, site_url: str) -> None:
    """The landing page in both languages, the blog and its feed. build.py fills {{SITE_URL}} afterwards."""
    items = posts()
    pages = {"dutchy/blog": blog_index(items, seo_tags)}
    for name, sub in (("landing", ""), ("pro", "/pro")):
        pages["dutchy" + sub] = two_tongues(name, sub, "en", seo_tags)
        pages["dutchy/nl" + sub] = two_tongues(name, sub, "nl", seo_tags)
    pages.update(practice_pages.pages(_page, crumbs, newsletter, play, seo_tags, badges))
    for p in items:
        pages[f"dutchy/blog/{p['slug']}"] = blog_post(p, items, seo_tags)
        for ext in ("webp", "jpg"):
            if not (out / f"dutchy/img/print/cover-{p['slug']}.{ext}").exists():
                raise SystemExit(f"{p['slug']} has no cover: draw it in tools/print/art.cjs and run bake.cjs")
    for folder, text in pages.items():
        (out / folder).mkdir(parents=True, exist_ok=True)
        (out / folder / "index.html").write_text(text, encoding="utf-8")
    (out / "dutchy/blog/feed.xml").write_text(feed(items, site_url), encoding="utf-8")


def shared_parts(out: Path) -> None:
    """The one header and footer in every hand-written Dutchy page: {{HEADER}} and {{FOOTER}}. Also {{STORES:medium}},
    {{NEWSLETTER:where}} and {{SOON}} where a page asks for them."""
    for page in (out / "dutchy").rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        if "{{HEADER}}" not in text and "{{FOOTER}}" not in text:
            continue
        folder = page.parent.relative_to(out).as_posix()
        text = switch(text).replace("{{PRO_LENGTHS}}", pro_lengths(lang_of(folder)))
        text = text.replace("{{HEADER}}", header(folder)).replace("{{FOOTER}}", footer(folder)).replace("{{SOON}}", soon(lang_of(folder), folder)).replace("{{PHONES}}", phones(lang_of(folder)))
        text = re.sub(r"\{\{STORES:([\w-]+)\}\}", lambda m: badges(folder, m.group(1)), text)
        text = re.sub(r"\{\{NEWSLETTER:([\w-]+)\}\}", lambda m: newsletter(folder, m.group(1)), text)
        page.write_text(text, encoding="utf-8")
