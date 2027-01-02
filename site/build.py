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

import hashlib
import html
import os
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit, urlunsplit

import markdown

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dutchy_pages  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"

# One entry per app and language: where its pages live and what they are called. Dutchy's header, footer, landing page
# and blog are in dutchy_pages.py.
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
    ("dutchy", "en"): {"icons": "dutchy/img", "skip": "Skip to content"},
    ("dutchy", "nl"): {"icons": "dutchy/img", "skip": "Ga naar de inhoud"},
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
         description="De voorwaarden voor Dutchy en het abonnement: wat gratis is, hoe verlengen en opzeggen werken, en wat de app niet is."),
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


def web_purchase_form(lang: str, url: str, plan: str = "Volledig") -> str:
    """The one main button of the subscribe page. With a link: a form (GET, so the link is opened as it is, its
    query kept as hidden fields) with the withdrawal consent as a required box, which the browser enforces even
    without scripts. Without: a disabled button."""
    t = {k: v.replace("Volledig", plan) for k, v in WEB_FORM_TEXT[lang].items()}
    if not url:
        return (
            '<div class="sub-buy">\n'
            f'          <button class="go" type="button" disabled aria-disabled="true">{t["soon"]}</button>\n'
            f'          <p class="sub-soon-note">{t["soon_note"]}</p>\n'
            f'          <p class="sub-alt">{t["alt_note"]}</p>\n'
            f'          <a class="go" href="../cadeau/">{t["alt_button"]}</a>\n'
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
        '          <label class="agree">\n'
        f'            <input type="checkbox" required><span>{t["consent"]} <a href="{t["terms_href"]}">{t["terms"]}</a>).</span>\n'
        "          </label>\n"
        f'          <button class="go" type="submit">{t["button"]}</button>\n'
        f'          <p class="small">{t["fine"]}</p>\n'
        "        </form>"
    )


# Links between the Markdown files become links between the pages.
LINKS = {"PRIVACY.md": "../privacy/", "TERMS.md": "../terms/"}

BARE_URL = re.compile(r"(?<![<(\"'=])\b(https?://[^\s<>()]+[^\s<>().,;:!?])")
BARE_EMAIL = re.compile(r"(?<![<\w.@/])([\w.+-]+@[\w-]+(?:\.[\w-]+)+)(?![\w>])")

THEME_BTN = '''<button class="theme-btn" type="button" hidden aria-label="Switch to the dark theme" data-to-dark="Switch to the dark theme" data-to-light="Switch to the light theme"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="i-moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/><g class="i-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></g></svg></button>'''

# The header and footer of APrompter's rendered pages; Dutchy's are in dutchy_pages.py.
HEADER = """<header class="site-header has-menu">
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
      <a href="../support/">{nav_support}</a>
      <a href="../privacy/"{privacy_current}>{nav_privacy}</a>
      <a href="../terms/"{terms_current}>{nav_terms}</a>
    </nav>
    {theme_btn}
  </div>
</header>"""

FOOTER = """<footer class="site-footer">
  <div class="wrap">
    <span>{by} <a href="{root}">night owly</a></span>
    <nav aria-label="Footer">
      <a href="../privacy/">{footer_privacy}</a>
      <a href="../terms/">{footer_terms}</a>
      <a href="../support/">{footer_support}</a>
    </nav>
  </div>
</footer>"""

TEMPLATE = """<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{description}">
<meta name="theme-color" content="{light}" media="(prefers-color-scheme: light)" data-t="light">
<meta name="theme-color" content="{dark}" media="(prefers-color-scheme: dark)" data-t="dark">
<script>try{{var d=document.documentElement,s=localStorage.getItem("nightowly-theme"),t=s==="light"||s==="dark"?s:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";d.setAttribute("data-theme",t);if(s===t)for(var m=document.querySelectorAll('meta[name="theme-color"]'),i=0;i<m.length;i++)m[i].media=m[i].getAttribute("data-t")===t?"all":"not all"}}catch(e){{}}</script>
<link rel="icon" href="{icons}icon-64.png" type="image/png">
<link rel="apple-touch-icon" href="{icons}icon-180.png">
<link rel="stylesheet" href="{root}assets/site.css">{extra_head}
</head>
<body>
<a class="skip" href="#main">{skip}</a>

{header}
<script src="{root}assets/site.js"></script>

{main}

{footer}
</body>
</html>
"""


# Search and share tags: the canonical address, the EN/NL language pair, Open Graph and Twitter card.
# `path` is the page's folder from the site root ("dutchy/support"); `alt` the other language's folder.
OG_IMAGE = "dutchy/img/og-v3.jpg"
OG_IMAGE_ALT = {
    "en": "Dutchy, a Dutch course app from A1 to C2, with exam practice for inburgering, NT2 and KNM.",
    "nl": "Dutchy, een cursus Nederlands van A1 tot C2, met oefenexamens voor inburgering, NT2 en KNM.",
}
OG_LOCALE = {"en": "en_US", "nl": "nl_NL", "tr": "tr_TR", "ar": "ar_AR", "pl": "pl_PL"}


def seo_tags(path: str, lang: str, title: str, description: str, alt: str | None = None,
             image: str = "", image_alt: str = "", article: bool = False, alts: dict | None = None) -> str:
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
    if alts:  # the same page in more languages (practice_pages.py)
        lines += [f'<link rel="alternate" hreflang="{l}" href="{url(p)}">' for l, p in alts.items()]
        lines.append(f'<link rel="alternate" hreflang="x-default" href="{url(alts["en"])}">')
    other = "nl" if lang == "en" else "en"
    picture, picture_alt = image or OG_IMAGE, image_alt or OG_IMAGE_ALT.get(lang, OG_IMAGE_ALT["en"])
    lines += [
        f'<meta property="og:type" content="{"article" if article else "website"}">',
        '<meta property="og:site_name" content="Dutchy by night owly">',
        f'<meta property="og:url" content="{url(path)}">',
        f'<meta property="og:title" content="{t}">',
        f'<meta property="og:description" content="{d}">',
        f'<meta property="og:locale" content="{OG_LOCALE[lang]}">',
    ]
    if alt:
        lines.append(f'<meta property="og:locale:alternate" content="{OG_LOCALE[other]}">')
    lines += [
        f'<meta property="og:image" content="{{{{SITE_URL}}}}/{picture}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{html.escape(picture_alt, quote=True)}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{t}">',
        f'<meta name="twitter:description" content="{d}">',
        f'<meta name="twitter:image" content="{{{{SITE_URL}}}}/{picture}">',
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
        changed = re.search(r'"dateModified": "([\d-]+)"', text)
        lastmod = f"\n    <lastmod>{changed.group(1)}</lastmod>" if changed else ""
        entries.append(f"  <url>\n    <loc>{loc}</loc>{lastmod}{links}\n  </url>")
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
    text = link_bare_addresses(dutchy_pages.switch(text))
    body = markdown.markdown(
        text,
        extensions=["tables", "toc", "sane_lists"],
        extension_configs={"toc": {"permalink": False}},
        output_format="html",
    )
    for name, href in LINKS.items():
        body = body.replace(f'href="{name}"', f'href="{href}"')
    # Wide tables scroll inside their own box on phones.
    body = body.replace(
        "<table>",
        '<div class="table-scroll" tabindex="0" role="region" '
        'aria-label="Table, scrolls sideways"><table>',
    )
    body = body.replace("</table>", "</table></div>")
    plain = re.sub(r"<[^>]+>", " ", body)
    first = re.search(r"Short version:(.*?)(?:\.|$)", plain, re.S) or re.search(
        r"These terms (.*?)\.", plain, re.S
    )
    description = page.get("description") or " ".join(
        (first.group(0) if first else page["title"]).split()
    )[:155]

    dutchy = page["app"] == "dutchy"
    extra_head = ""
    main_part = f'<main id="main" class="doc">\n  <div class="wrap">\n    <article>\n{body}\n    </article>\n  </div>\n</main>'
    if dutchy:
        extra_head += f'\n<link rel="stylesheet" href="{rel("dutchy", out)}dutchy.css">\n<link rel="stylesheet" href="{rel("dutchy", out)}pages.css">'
        alt_out = out.replace("dutchy/nl/", "dutchy/") if page["lang"] == "nl" else out.replace("dutchy/", "dutchy/nl/", 1)
        extra_head += "\n" + seo_tags(out, page["lang"], page["title"], description, alt_out)
        header, footer = dutchy_pages.header(out), dutchy_pages.footer(out)
        main_part = dutchy_pages.long_text(body, "delete" if "delete-account" in out else page["nav"], page["lang"], rel("dutchy", out))
    else:
        extra_head += f'\n<link rel="canonical" href="{{{{SITE_URL}}}}/{out}/">'
        labels, home = app["nav"], rel(app["home"], out)
        header = HEADER.format(
            home=home, icons=rel(app["icons"], out), name=app["name"], theme_btn=THEME_BTN,
            nav_features=labels[0], nav_plans=labels[1], nav_faq=labels[2], nav_support=labels[3], nav_privacy=labels[4], nav_terms=labels[5],
            privacy_current=' aria-current="page"' if page["nav"] == "privacy" else "",
            terms_current=' aria-current="page"' if page["nav"] == "terms" else "",
        )
        footer = FOOTER.format(by=app["by"], root=root, footer_privacy=app["footer"][0], footer_terms=app["footer"][1], footer_support=app["footer"][2])
    return TEMPLATE.format(
        main=main_part,
        lang=page["lang"],
        title=html.escape(page["title"]),
        description=html.escape(description, quote=True),
        icons=rel(app["icons"], out),
        root=root,
        extra_head=extra_head,
        skip=app["skip"],
        light="#f8ecd4" if dutchy else "#f5f4fb",
        dark="#2b2947" if dutchy else "#0e1126",
        header=header,
        footer=footer,
    )


DARK_BY_SYSTEM = 'matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"'


def fresh(text: str, page: Path, out: Path) -> str:
    """dutchy.css -> dutchy.css?v=1a2b3c4d, from the file's own bytes. Browsers keep a style sheet for ten minutes: without
    this, somebody who comes back right after a change gets the new page in the old styles, with text over text."""

    def stamp(m: re.Match) -> str:
        file = (page.parent / m.group(2)).resolve() if not m.group(2).startswith("/") else out / m.group(2)[1:]
        if "//" in m.group(2) or not file.is_file():
            return m.group(0)
        return f'{m.group(1)}="{m.group(2)}?v={hashlib.sha256(file.read_bytes()).hexdigest()[:8]}"'

    return re.sub(r'\b(href|src)="([^"?#]+\.(?:css|js))"', stamp, text)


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
        SITE, out, ignore=shutil.ignore_patterns("*.py", "__pycache__", "content")
    )
    for page in PAGES:
        target = out / page["out"] / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(render(page), encoding="utf-8")
    dutchy_pages.write_all(out, seo_tags, site_url)
    dutchy_pages.shared_parts(out)
    web_url = check_web_purchase_url(WEB_PURCHASE_URL)
    for page in out.rglob("*.html"):
        text = page.read_text(encoding="utf-8")
        before = text
        if "{{SITE_URL}}" in text:
            text = text.replace("{{SITE_URL}}", site_url)
        if "{{WEB_PURCHASE_FORM}}" in text:
            lang = "nl" if page.relative_to(out).as_posix().startswith("dutchy/nl/") else "en"
            text = text.replace("{{WEB_PURCHASE_FORM}}", web_purchase_form(lang, web_url))
        if "{{WEB_PRO_FORM}}" in text:
            lang = "nl" if page.relative_to(out).as_posix().startswith("dutchy/nl/") else "en"
            text = text.replace("{{WEB_PRO_FORM}}", web_purchase_form(lang, check_web_purchase_url(dutchy_pages.WEB_PRO_URL), "Pro"))
        # Dutchy pages open in the light theme unless the visitor chose the dark one (the switch still works).
        if page.relative_to(out).as_posix().startswith("dutchy/"):
            text = text.replace(DARK_BY_SYSTEM, '"light"').replace("<html ", '<html data-default="light" ', 1) if DARK_BY_SYSTEM in text else text
        text = fresh(text, page, out)
        if text != before:
            page.write_text(text, encoding="utf-8")
    if site_url:
        write_sitemap(out, site_url)
    # GitHub Pages: serve files as they are (no Jekyll processing).
    (out / ".nojekyll").write_text("")
    print(f"Built {out}")


if __name__ == "__main__":
    main()
