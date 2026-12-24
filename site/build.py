"""Builds the night owly website into an output folder.

    pip install markdown==3.7
    python site/build.py _site [--url https://example.com/base]

Copies site/ as is, then renders each app's legal pages from Markdown, so the
website shows the same text the app links to and there is one copy to edit:

  - APrompter: docs/PRIVACY.md and docs/TERMS.md (they live in this repository).
  - Dutchy: site/content/dutchy/{privacy,terms}.{en,nl}.md, in English and Dutch.
    (site/content/ is not published as files, only rendered into pages.)

--url is the address the site is served from (GitHub Pages gives it). It
fills {{SITE_URL}} in pages that need absolute links: share previews, language
alternates and the 404 page, which is served at whatever address was asked for.
"""

import html
import os
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit, urlunsplit

import markdown

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"

# One entry per app and language: where its pages live and what they are called.
APPS = {
    ("aprompter", "en"): {
        "name": "APrompter",
        "home": "aprompter",
        "icons": "aprompter/img",
        "nav": ("Features", "Plans", "FAQ", "Support", "Privacy", "Terms"),
        "footer": ("Privacy policy", "Terms of use", "Support"),
        "by": "APrompter by",
        "skip": "Skip to content",
    },
    ("dutchy", "en"): {
        "name": "Dutchy",
        "home": "dutchy",
        "icons": "dutchy/img",
        "nav": ("Features", "Pricing", "FAQ", "Support", "Privacy", "Terms"),
        "footer": ("Privacy statement", "Terms of use", "Support", "Accessibility"),
        "by": "Dutchy by",
        "skip": "Skip to content",
        "alt": ("nl", "Nederlands"),
        "css": "dutchy/dutchy.css",
    },
    ("dutchy", "nl"): {
        "name": "Dutchy",
        "home": "dutchy/nl",
        "icons": "dutchy/img",
        "nav": ("Functies", "Prijzen", "Vragen", "Support", "Privacy", "Voorwaarden"),
        "footer": ("Privacyverklaring", "Gebruiksvoorwaarden", "Support", "Toegankelijkheid"),
        "by": "Dutchy van",
        "skip": "Ga naar de inhoud",
        "alt": ("en", "English"),
        "css": "dutchy/dutchy.css",
    },
}

# Rendered pages: app, language, Markdown source, output folder, title,
# nav key and, for Dutchy, a description (APrompter's is read from its text).
PAGES = [
    dict(app="aprompter", lang="en", source="docs/PRIVACY.md", out="aprompter/privacy",
         title="APrompter Privacy Policy", nav="privacy"),
    dict(app="aprompter", lang="en", source="docs/TERMS.md", out="aprompter/terms",
         title="APrompter Terms of Use", nav="terms"),
    dict(app="dutchy", lang="en", source="site/content/dutchy/privacy.en.md", out="dutchy/privacy",
         title="Dutchy Privacy Statement", nav="privacy",
         description="What Dutchy keeps on your phone, what leaves it (the purchase check and, depending on your phone, speech recognition) and what does not."),
    dict(app="dutchy", lang="en", source="site/content/dutchy/terms.en.md", out="dutchy/terms",
         title="Dutchy Terms of Use", nav="terms",
         description="The terms for using Dutchy and its subscription: what is free, how renewal and cancelling work, and what the app is not."),
    dict(app="dutchy", lang="nl", source="site/content/dutchy/privacy.nl.md", out="dutchy/nl/privacy",
         title="Dutchy Privacyverklaring", nav="privacy",
         description="Wat Dutchy op je telefoon bewaart, wat die verlaat (de aankoopcontrole en, afhankelijk van je telefoon, spraakherkenning) en wat niet."),
    dict(app="dutchy", lang="en", source="site/content/dutchy/delete-account.en.md", out="dutchy/delete-account",
         title="Delete your Dutchy account and data", nav="privacy",
         description="How to delete your Dutchy account and the backup under it, what is deleted at once and what is kept."),
    dict(app="dutchy", lang="nl", source="site/content/dutchy/delete-account.nl.md", out="dutchy/nl/delete-account",
         title="Verwijder je Dutchy-account en gegevens", nav="privacy",
         description="Zo verwijder je je Dutchy-account en de back-up eronder, wat meteen wordt verwijderd en wat blijft bewaard."),
    dict(app="dutchy", lang="nl", source="site/content/dutchy/terms.nl.md", out="dutchy/nl/terms",
         title="Dutchy Gebruiksvoorwaarden", nav="terms",
         description="De voorwaarden voor Dutchy en het abonnement: wat gratis is, hoe verlengen en opzeggen werken, en wat de app niet is."),    # One page per exam (the audit of 23 December 2026): the parts and times as the app has them (src/content/exams.ts there).
    dict(app="dutchy", lang="en", source="site/content/dutchy/inburgering-a2.en.md", out="dutchy/inburgering-a2",
         title="Inburgering exam A2: the parts, the times and practice", nav="", fit_table=True,
         description="The civic integration exam at A2 has four language parts and KNM. Dutchy has eight full practice exams in the same format."),
    dict(app="dutchy", lang="nl", source="site/content/dutchy/inburgering-a2.nl.md", out="dutchy/nl/inburgering-a2",
         title="Inburgeringsexamen A2: onderdelen, tijden en oefenen", nav="", fit_table=True,
         description="Het inburgeringsexamen op A2 heeft vier taalonderdelen en KNM. Dutchy heeft acht volledige oefenexamens in dezelfde vorm."),
    dict(app="dutchy", lang="en", source="site/content/dutchy/staatsexamen-nt2-b1.en.md", out="dutchy/staatsexamen-nt2-b1",
         title="State exam NT2 Programme I (B1): the parts, the times and practice", nav="", fit_table=True,
         description="The Staatsexamen NT2 Programma I is the Dutch state exam at B1. Dutchy has eight full practice exams in the same format."),
    dict(app="dutchy", lang="nl", source="site/content/dutchy/staatsexamen-nt2-b1.nl.md", out="dutchy/nl/staatsexamen-nt2-b1",
         title="Staatsexamen NT2 Programma I (B1): onderdelen, tijden en oefenen", nav="", fit_table=True,
         description="Het Staatsexamen NT2 Programma I is het staatsexamen Nederlands op B1. Dutchy heeft acht volledige oefenexamens in dezelfde vorm."),
    dict(app="dutchy", lang="en", source="site/content/dutchy/staatsexamen-nt2-b2.en.md", out="dutchy/staatsexamen-nt2-b2",
         title="State exam NT2 Programme II (B2): the parts, the times and practice", nav="", fit_table=True,
         description="The Staatsexamen NT2 Programma II is the Dutch state exam at B2. Dutchy has eight full practice exams in the same format."),
    dict(app="dutchy", lang="nl", source="site/content/dutchy/staatsexamen-nt2-b2.nl.md", out="dutchy/nl/staatsexamen-nt2-b2",
         title="Staatsexamen NT2 Programma II (B2): onderdelen, tijden en oefenen", nav="", fit_table=True,
         description="Het Staatsexamen NT2 Programma II is het staatsexamen Nederlands op B2. Dutchy heeft acht volledige oefenexamens in dezelfde vorm."),
    dict(app="dutchy", lang="en", source="site/content/dutchy/knm.en.md", out="dutchy/knm",
         title="KNM exam: what it asks, the time and practice", nav="", fit_table=True,
         description="KNM is the exam about life in the Netherlands: work, health care, housing, education, public services and your rights. Dutchy has over 100 practice questions, each with the reason."),
    dict(app="dutchy", lang="nl", source="site/content/dutchy/knm.nl.md", out="dutchy/nl/knm",
         title="KNM-examen: wat vraagt het, hoe lang duurt het, en oefenen", nav="", fit_table=True,
         description="KNM is het examen over leven in Nederland: werk, zorg, wonen, onderwijs, instanties en je rechten. Dutchy heeft ruim 100 oefenvragen, elk met uitleg."),
    dict(app="dutchy", lang="en", source="site/content/dutchy/accessibility.en.md", out="dutchy/accessibility",
         title="Accessibility of Dutchy", nav="",
         description="How Dutchy works with screen readers, large text and other needs, what can still be better, and where to tell us."),
    dict(app="dutchy", lang="nl", source="site/content/dutchy/accessibility.nl.md", out="dutchy/nl/accessibility",
         title="Toegankelijkheid van Dutchy", nav="",
         description="Zo werkt Dutchy met een schermlezer, grote tekst en andere wensen, wat nog beter kan en waar je het meldt."),
]

# The web subscription (site/dutchy/abonnement/ and nl/abonnement/): the hosted checkout, a RevenueCat Web
# Purchase Link, `https://pay.rev.cat/<token>`. EMPTY until the owner has set up RevenueCat Web Billing and
# Stripe (the app repository's docs/SUBSCRIPTION-SETUP.md, Part F): while it is empty the pages show a disabled
# 'Binnenkort' button and nothing else is for sale. Put the PRODUCTION link here, never the sandbox one (the
# build refuses a link with 'sandbox' in it, and anything that is not https).
WEB_PURCHASE_URL = "https://pay.rev.cat/vmyvshbuanzttaip/"

WEB_FORM_TEXT = {
    "en": dict(
        button="Subscribe",
        soon="Coming soon",
        soon_note="The web subscription is not open yet.",
        alt_note="Want Volledig right now? Buy a code on the gift page and enter it in the app, for yourself or someone else.",
        alt_button="Buy a gift code now",
        consent="I want Volledig to be available right away. I know that my 14-day right of withdrawal ends once I have opened the link in the app and started using Volledig. Until then I can still withdraw (see the",
        terms="terms",
        terms_href="../terms/#web-subscription-website",
        fine="You pay on a secure payment page (RevenueCat and Stripe). We never see your card details.",
    ),
    "nl": dict(
        button="Abonneren",
        soon="Binnenkort",
        soon_note="Het webabonnement is nog niet open.",
        alt_note="Wil je Volledig nu al? Koop een code op de cadeaupagina en voer hem in de app in, voor jezelf of een ander.",
        alt_button="Nu al cadeau doen",
        consent="Ik wil dat Volledig meteen beschikbaar is. Ik weet dat mijn herroepingsrecht van 14 dagen eindigt zodra ik de link in de app heb geopend en Volledig ga gebruiken. Tot dan kan ik nog herroepen (zie de",
        terms="voorwaarden",
        terms_href="../terms/#webabonnement-website",
        fine="Je betaalt op een beveiligde betaalpagina (RevenueCat en Stripe). Wij zien je kaartgegevens nooit.",
    ),
}


def check_web_purchase_url(url: str) -> str:
    """The link, or an exit: empty is fine (the button stays off); anything else must be a plain https link
    that is not RevenueCat's sandbox."""
    if not url:
        return ""
    parts = urlsplit(url)
    if parts.scheme != "https" or not parts.netloc or re.search(r"\s|[\"'<>]", url):
        sys.exit(f"WEB_PURCHASE_URL must be a plain https link (got {url!r})")
    if "sandbox" in url.lower():
        sys.exit("WEB_PURCHASE_URL is a sandbox link: publish the production link only")
    return url


def web_purchase_form(lang: str, url: str) -> str:
    """The one main button of the subscribe page. With a link: a form (GET, so the link is opened as it is, its
    query kept as hidden fields) with the withdrawal consent as a required box, which the browser enforces even
    without scripts. Without: a disabled button."""
    t = WEB_FORM_TEXT[lang]
    if not url:
        return (
            '<div class="sub-buy">\n'
            f'          <button class="button primary" type="button" disabled aria-disabled="true">{t["soon"]}</button>\n'
            f'          <p class="sub-soon-note">{t["soon_note"]}</p>\n'
            f'          <p class="sub-alt">{t["alt_note"]}</p>\n'
            f'          <a class="button primary" href="../cadeau/">{t["alt_button"]}</a>\n'
            "        </div>"
        )
    parts = urlsplit(url)
    action = urlunsplit((parts.scheme, parts.netloc, parts.path, "", ""))
    hidden = "".join(
        f'\n          <input type="hidden" name="{html.escape(k, quote=True)}" value="{html.escape(v, quote=True)}">'
        for k, v in parse_qsl(parts.query, keep_blank_values=True)
    )
    return (
        f'<form class="sub-buy" action="{html.escape(action, quote=True)}" method="get">{hidden}\n'
        '          <label class="sub-consent">\n'
        f'            <input type="checkbox" required><span>{t["consent"]} <a href="{t["terms_href"]}">{t["terms"]}</a>).</span>\n'
        "          </label>\n"
        f'          <button class="button primary" type="submit">{t["button"]}</button>\n'
        f'          <p class="sub-muted">{t["fine"]}</p>\n'
        "        </form>"
    )


# Links between the Markdown files become links between the pages.
LINKS = {"PRIVACY.md": "../privacy/", "TERMS.md": "../terms/"}

BARE_URL = re.compile(r"(?<![<(\"'=])\b(https?://[^\s<>()]+[^\s<>().,;:!?])")
BARE_EMAIL = re.compile(r"(?<![<\w.@/])([\w.+-]+@[\w-]+(?:\.[\w-]+)+)(?![\w>])")

THEME_BTN = {
    "en": '''<button class="theme-btn" type="button" hidden aria-label="Switch to the dark theme" data-to-dark="Switch to the dark theme" data-to-light="Switch to the light theme"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="i-moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/><g class="i-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g></svg></button>''',
    "nl": '''<button class="theme-btn" type="button" hidden aria-label="Schakel over naar het donkere thema" data-to-dark="Schakel over naar het donkere thema" data-to-light="Schakel over naar het lichte thema"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="i-moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/><g class="i-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g></svg></button>''',
}

TEMPLATE = """<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="theme-color" content="{light}" media="(prefers-color-scheme: light)" data-t="light">
<meta name="theme-color" content="#0e1126" media="(prefers-color-scheme: dark)" data-t="dark">
<script>try{{var d=document.documentElement,s=localStorage.getItem("nightowly-theme"),t=s==="light"||s==="dark"?s:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.setAttribute("data-theme",t);if(s===t)for(var m=document.querySelectorAll('meta[name="theme-color"]'),i=0;i<m.length;i++)m[i].media=m[i].getAttribute("data-t")===t?"all":"not all"}}catch(e){{}}</script>
<link rel="icon" href="{icons}icon-64.png" type="image/png">
<link rel="apple-touch-icon" href="{icons}icon-180.png">
<link rel="stylesheet" href="{root}assets/site.css">{extra_head}
</head>
<body>
<a class="skip" href="#main">{skip}</a>

<header class="site-header has-menu">
  <div class="wrap">
    <a class="brand" href="{home}">
      <img src="{icons}icon-256.webp" alt="" width="34" height="34">
      <span class="brand-name">{name}</span>
    </a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
    <nav class="nav" aria-label="{name}" id="site-nav">
      <a href="{home}#features">{nav_features}</a>
      <a class="nav-buy" href="{home}#plans">{nav_plans}</a>
      <a href="{home}#faq">{nav_faq}</a>
      <a href="../support/">{nav_support}</a>{nav_feedback}
      <a href="../privacy/"{privacy_current}>{nav_privacy}</a>
      <a href="../terms/"{terms_current}>{nav_terms}</a>
    </nav>{lang_switch}
    {theme_btn}
  </div>
</header>
<script src="{root}assets/site.js"></script>

<main id="main" class="doc">
  <div class="wrap">
    <article>
{body}
    </article>
  </div>
</main>

<footer class="site-footer">
  <div class="wrap">
    <span>{by} <a href="{root}">night owly</a></span>
    <nav aria-label="Footer">
      <a href="../privacy/">{footer_privacy}</a>
      <a href="../terms/">{footer_terms}</a>
      <a href="../support/">{footer_support}</a>{footer_access}
    </nav>
  </div>
</footer>
</body>
</html>
"""


# Search and share tags: the canonical address, the EN/NL language pair, Open Graph and Twitter card.
# `path` is the page's folder from the site root ("dutchy/support"); `alt` the other language's folder.
OG_IMAGE = "dutchy/img/og-v2.jpg"
OG_IMAGE_ALT = {
    "en": "Dutchy, a Dutch course app from A1 to C2, with exam practice for inburgering, NT2 and KNM.",
    "nl": "Dutchy, een cursus Nederlands van A1 tot C2, met oefenexamens voor inburgering, NT2 en KNM.",
}
OG_LOCALE = {"en": "en_US", "nl": "nl_NL"}


def seo_tags(path: str, lang: str, title: str, description: str, alt: str | None = None) -> str:
    """The <head> lines that matter to search engines and share previews, for a Dutchy page.
    {{SITE_URL}} is filled in by main()."""
    url = lambda p: "{{SITE_URL}}/" + (p.strip("/") + "/" if p.strip("/") else "")
    t, d = html.escape(title, quote=True), html.escape(description, quote=True)
    lines = [f'<link rel="canonical" href="{url(path)}">']
    if alt:
        en, nl = (path, alt) if lang == "en" else (alt, path)
        lines += [
            f'<link rel="alternate" hreflang="en" href="{url(en)}">',
            f'<link rel="alternate" hreflang="nl" href="{url(nl)}">',
            f'<link rel="alternate" hreflang="x-default" href="{url(en)}">',
        ]
    other = "nl" if lang == "en" else "en"
    lines += [
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Dutchy by night owly">',
        f'<meta property="og:url" content="{url(path)}">',
        f'<meta property="og:title" content="{t}">',
        f'<meta property="og:description" content="{d}">',
        f'<meta property="og:locale" content="{OG_LOCALE[lang]}">',
    ]
    if alt:
        lines.append(f'<meta property="og:locale:alternate" content="{OG_LOCALE[other]}">')
    lines += [
        f'<meta property="og:image" content="{{{{SITE_URL}}}}/{OG_IMAGE}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{html.escape(OG_IMAGE_ALT[lang], quote=True)}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{t}">',
        f'<meta name="twitter:description" content="{d}">',
        f'<meta name="twitter:image" content="{{{{SITE_URL}}}}/{OG_IMAGE}">',
    ]
    return "\n".join(lines)


def write_sitemap(out: Path, site_url: str) -> None:
    """sitemap.xml with every public page (noindex pages and the 404 left out), each with its EN/NL
    alternates, and robots.txt pointing at it. Needs the site address, so only for a build with --url."""
    entries = []
    for page in sorted(out.rglob("index.html")):
        rel_path = page.relative_to(out).as_posix()
        if rel_path.startswith("dutchy/voices/"):
            continue
        text = page.read_text(encoding="utf-8")
        if re.search(r'<meta name="robots" content="[^"]*noindex', text):
            continue
        m = re.search(r'<link rel="canonical" href="([^"]+)"', text)
        loc = m.group(1) if m else site_url + "/" + rel_path.removesuffix("index.html")
        alts = re.findall(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"', text)
        links = "".join(
            f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{h}"/>' for l, h in alts
        )
        entries.append(f"  <url>\n    <loc>{loc}</loc>{links}\n  </url>")
    (out / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(entries) + "\n</urlset>\n",
        encoding="utf-8",
    )
    robots = out / "robots.txt"
    body = robots.read_text(encoding="utf-8").rstrip("\n") if robots.exists() else "User-agent: *\nAllow: /"
    robots.write_text(f"{body}\n\nSitemap: {site_url}/sitemap.xml\n", encoding="utf-8")


def link_bare_addresses(text: str) -> str:
    """Turns bare URLs and email addresses into Markdown autolinks, leaving
    ones that are already inside a link alone."""
    out = []
    for line in text.splitlines(keepends=True):
        line = BARE_URL.sub(r"<\1>", line)
        line = BARE_EMAIL.sub(r"<\1>", line)
        out.append(line)
    return "".join(out)


def held(body: str) -> str:
    """What belongs together stays on one line, as in the app: an amount with its '€', an arrow or '&' with the word
    before it, 'Article 6(1)(a)'."""
    body = re.sub(r"€ (?=\d)", "€&nbsp;", body)
    body = re.sub(r" (?=(?:→|&amp;) )", "&nbsp;", body)
    return body.replace("(1)(a)", "(1)&#8288;(a)")


def rel(target: str, start: str) -> str:
    """A relative link from the folder `start` to the folder `target`."""
    path = os.path.relpath(target, start)
    return "./" if path == "." else path.rstrip("/") + "/"


def render(page: dict) -> str:
    app = APPS[(page["app"], page["lang"])]
    out = page["out"]
    depth = len(out.split("/"))
    root = "../" * depth
    text = (ROOT / page["source"]).read_text(encoding="utf-8")
    text = link_bare_addresses(text)
    body = markdown.markdown(
        text,
        extensions=["tables", "toc", "sane_lists"],
        extension_configs={"toc": {"permalink": False}},
        output_format="html",
    )
    for name, href in LINKS.items():
        body = body.replace(f'href="{name}"', f'href="{href}"')
    # Wide tables scroll inside their own box on phones.
    # The exam pages' table is short enough to fit, so it gets a plain box.
    body = body.replace(
        "<table>",
        '<div class="table-fit"><table>'
        if page.get("fit_table")
        else '<div class="table-scroll" tabindex="0" role="region" '
        'aria-label="Table, scrolls sideways"><table>',
    )
    body = body.replace("</table>", "</table></div>")
    body = held(body)
    plain = re.sub(r"<[^>]+>", " ", body)
    first = re.search(r"Short version:(.*?)(?:\.|$)", plain, re.S) or re.search(
        r"These terms (.*?)\.", plain, re.S
    )
    description = page.get("description") or " ".join(
        (first.group(0) if first else page["title"]).split()
    )[:155]

    lang_switch, extra_head = "", ""
    if "css" in app:
        folder, _, sheet = app["css"].rpartition("/")
        extra_head += f'\n<link rel="stylesheet" href="{rel(folder, out)}{sheet}">'
    alt_out = None
    if "alt" in app:
        alt_lang, alt_label = app["alt"]
        alt_out = out.replace("dutchy/nl/", "dutchy/") if alt_lang == "en" else out.replace(
            "dutchy/", "dutchy/nl/", 1
        )
        lang_switch = (
            f'\n    <a class="lang-switch" href="{rel(alt_out, out)}" hreflang="{alt_lang}" '
            f'lang="{alt_lang}">{alt_label}</a>'
        )
    if page["app"] == "dutchy":
        extra_head += "\n" + seo_tags(out, page["lang"], page["title"], description, alt_out)
    else:
        extra_head += f'\n<link rel="canonical" href="{{{{SITE_URL}}}}/{out}/">'
    labels = app["nav"]
    footer = app["footer"]
    return TEMPLATE.format(
        lang=page["lang"],
        title=html.escape(page["title"]),
        description=html.escape(description, quote=True),
        icons=rel(app["icons"], out),
        root=root,
        extra_head=extra_head,
        skip=app["skip"],
        home=rel(app["home"], out),
        name=app["name"],
        nav_features=labels[0],
        nav_plans=labels[1],
        nav_faq=labels[2],
        nav_support=labels[3],
        nav_feedback='\n      <a href="../feedback/">Feedback</a>' if page["app"] == "dutchy" else "",
        nav_privacy=labels[4],
        nav_terms=labels[5],
        privacy_current=' aria-current="page"' if page["nav"] == "privacy" else "",
        terms_current=' aria-current="page"' if page["nav"] == "terms" else "",
        lang_switch=lang_switch,
        theme_btn=THEME_BTN[page["lang"]],
        light="#fbf7f0" if page["app"] == "dutchy" else "#f5f4fb",
        body=body,
        by=app["by"],
        footer_privacy=footer[0],
        footer_terms=footer[1],
        footer_support=footer[2],
        footer_access=f'\n      <a href="../accessibility/">{footer[3]}</a>' if len(footer) > 3 else "",
    )


DARK_BY_SYSTEM = 'matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"'


def main() -> None:
    args = sys.argv[1:]
    site_url = ""
    if "--url" in args:
        i = args.index("--url")
        if i + 1 >= len(args):
            sys.exit("usage: python site/build.py OUTPUT_DIR [--url SITE_URL]")
        site_url = args[i + 1].rstrip("/")
        del args[i : i + 2]
    if len(args) != 1:
        sys.exit("usage: python site/build.py OUTPUT_DIR [--url SITE_URL]")
    out = Path(args[0]).resolve()
    if out == SITE or SITE in out.parents:
        sys.exit("pick an output folder outside site/")
    if out.exists():
        # Only ever replace a folder this script built (it leaves .nojekyll).
        if any(out.iterdir()) and not (out / ".nojekyll").exists():
            sys.exit(f"{out} is not empty and was not built by this script: pick a new folder")
        shutil.rmtree(out)
    shutil.copytree(
        SITE, out, ignore=shutil.ignore_patterns("build.py", "__pycache__", "content")
    )
    for page in PAGES:
        target = out / page["out"] / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(render(page), encoding="utf-8")
    web_url = check_web_purchase_url(WEB_PURCHASE_URL)
    for page in out.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        before = text
        if "{{SITE_URL}}" in text:
            text = text.replace("{{SITE_URL}}", site_url)
        if "{{WEB_PURCHASE_FORM}}" in text:
            lang = "nl" if page.relative_to(out).as_posix().startswith("dutchy/nl/") else "en"
            text = text.replace("{{WEB_PURCHASE_FORM}}", web_purchase_form(lang, web_url))
        # Dutchy pages open in the light theme unless the visitor chose the dark one (the switch still works).
        if page.relative_to(out).as_posix().startswith("dutchy/"):
            text = text.replace(DARK_BY_SYSTEM, '"light"').replace("<html ", '<html data-default="light" ', 1) if DARK_BY_SYSTEM in text else text
        if text != before:
            page.write_text(text, encoding="utf-8")
    if site_url:
        write_sitemap(out, site_url)
    # GitHub Pages: serve files as they are (no Jekyll processing).
    (out / ".nojekyll").write_text("")
    print(f"Built {out}")


if __name__ == "__main__":
    main()
