# night owly website

Rules for every session in this repository.

## Menus in chat

- When you offer a choice as a menu or option list in chat, colour-code it orange: start every option line with 🟠.
  Chat cannot show real colours, so the orange circle is the colour code. Put the recommended option first
  and mark it "(Recommended)".
- When you tell the owner where to click (a menu, setting or button in GitHub, a store console or any app), mark
  every name they must click with 🟠, e.g. `aprompter → 🟠 Settings → 🟠 Pages`. Same reason: no real colours in chat.

## The Dutchy pages (redesign of 29 Dec 2026)

- `site/dutchy_pages.py` makes the landing page (`site/content/dutchy/landing.html` with its texts in English and Dutch),
  the blog, the RSS feed, and the parts every Dutchy page shares: `{{HEADER}}`, `{{FOOTER}}`, `{{SOON}}`,
  `{{STORES:medium}}`, `{{NEWSLETTER:where}}`. Change the header once, there.
- `WEB_PRO_LINK` there (30 Dec 2026): Dutchy Pro's payment link, in place and off; `WEB_PRO` turns it on (`WEB_PRO_URL`) and `pro/` then sells Pro on the web. Never
  without `APP_12`: app 1.2.0 is the first that never sells a second subscription. RevenueCat clicks: the app's `docs/SUBSCRIPTION-SETUP.md` Part H. `abonnement/` then lets people pick Volledig or Pro
  (`#pro` opens with Pro picked). Pro costs 24.99, 47.48 and 89.96 for 3, 6 and 12 months on the web (the owner, 30 Dec 2026): `PRO_LENGTHS`, the terms
  and the payment page together.
- Four switches at the top of that file: `APP_12`, on since 1.2.0 is on Google Play (31 Dec 2026); `WEB_PRO` on after the test purchase of Part H (Pro sold on the web);
  `CREATORS` on when a creator's code or link gives its price (the coupon line and field; until then no code works, so the site does not ask for one); `IPHONE_LIVE` on when
  Apple has approved the app and it is released (every App Store badge becomes a link, and "For Android phones now",
  `{{PHONES}}`, goes from the pages where people pay).
- The phones show the app of version 1.2.0 already (the owner, 29 Dec 2026: "screenshots needs new"): `site/dutchy/img/v3/`,
  taken from the app's PR 446. Take them again from the released app: `AUDIT_DPR=2 npm run audit -- --state <id> --viewport
  390x844 --theme light --shots DIR` in the app's repo, seeds `a1Mid` (/leren/pad), `planPath` (/) and `exHalf` (/practice),
  with `+en` for the English page, 585 px wide.
- Both store badges, the App Store first, stand under the Start button on the landing page's first screen, at its end and on
  the KNM PDF page (the owner, 29 Dec 2026: "add platstore and appstore like before"): `badges()`, `{{STORES:medium}}`.
- A picture shows what its heading says (the owner, 29 Dec 2026: "Dutch for your job but owly with character image?"): the Pro
  part shows one thing from each of the eight trades with its word from the course (`JOBS` in `tools/print/art.cjs`), not Owly.
- Owly's four characters have their own section right after it (the owner, 29 Dec 2026: "but i want owly with character get
  highlight too"): `.cast`, the app's `OwlySwap` on one solid ink each. The drawings are the app's own (`dutchy/img/owly/`),
  put in the page by `{{OWLY:name}}` so that the Pause button reaches them; the lines are from the app's `worker/src/persona.ts`.
- **Every button leads to the step of its own offer** (the owner, 29 Dec 2026: "point each button to have a coheren pricing action
  point strategy"), and a price button never opens a store by itself:
  | Button | Goes to |
  |---|---|
  | Start free (hero, Free card, articles), `data-get` | the app: Google Play on Android; a window with a code to scan on a computer (`#scan`, the code opens `dutchy/?app`, which sends that phone to its store); on an iPhone the 'almost' window, later the App Store |
  | Get Volledig | `abonnement/`: paid on the web, opened in the app |
  | Choose 6 or 12 months (`.ways`, blue) | `abonnement/#lengths`, the lengths marked |
  | Get Pro, Get Dutchy Pro (Pro part, Owly's characters) | `pro/` (`site/content/dutchy/pro.html`): what Pro is and how to buy it in the app; the web sells Pro once `WEB_PRO` is on |
  | Got a creator's name or coupon? (one line under the prices, `CREATORS`) | `abonnement/#coupon`: the field (`coupon.js`) opens the creator's page `c/?name`; it never names the lower price itself |
  | Give a gift (`.ways`, yellow; "make this prominent") | `cadeau/` |
  A line under each price button says where people pay. Name only prices people
  can buy: in the app Pro is sold per 3 months only. The prices stand on the landing page, `abonnement/`, `cadeau/` and `pro/`: change them together.
- The other Dutchy pages wear the same look (the owner, 29 Dec 2026: "other sub pages arent designed yet"): `site/dutchy/pages.css`,
  a band of one ink with a printed picture of what the page is about (`top-*.webp`, or Owly with the gift), what is for sale
  under the market stall (`.stall` > `.deal`), the steps as printed tiles (`step-*.webp`), questions as `.qa`. Privacy, terms and
  delete account stay Markdown: `long_text()` in `site/dutchy_pages.py` puts them in the band with a list of their parts. A new
  page of Dutchy starts from these; test the gift's thank-you page with `?s=cs_test_...` and a mocked `/v1/gift/session`.
- A blog post is one file in `site/content/dutchy/blog/`: front matter, then Markdown. Every fact about an exam, a price
  or a rule links to its source, with the day it was checked; no source, no claim. Never "real questions": practice questions.
- Free practice pages (1 Jan 2027, to win searchers as rival StroopTaal does): `practice/` lists `level-test/`, `knm-test/` and `de-het/`, all made by
  `site/practice_pages.py`; `site/dutchy/practice/practice.js` runs them, nothing is stored or sent. Their data comes from the app (named at the top of that
  file): change it there first. Each Start button has its own `utm_medium` (`level_test`, `knm_test`, `de_het`) in Play Console. KNM amounts change every 1 January:
  check `knm.json`, the KNM article and the PDF then. Every deploy also tells Bing (IndexNow) which pages there are.
- The A2 tests and other languages (2 Jan 2027, the owner: "go"): `a2-reading-test/` and `a2-listening-test/` are a part of one of the app's eight A2 papers,
  made by `tools/practice_a2.py` (Dutch: change it in the app first). `practice/`, `level-test/`, both A2 tests and `knm-test/` also stand in Turkish, Arabic and
  Polish (`dutchy/tr/`, `ar/`, `pl/`): every English text there goes through `t()`, its translations are in `site/content/dutchy/practice/i18n/`, and the build stops when one
  is missing. So a changed English text needs its three translations at once. Made by Claude; no native speaker has read them yet. A new language: `LANGS`, its file, `OG_LOCALE`.
  Sources in Play Console: `a2_reading`, `a2_listening`, with the language as the campaign.
- Google Analytics (the owner, 1 Jan 2027: "Add google analytic also to the web"): `GA_ID` in `site/dutchy_pages.py` is the switch. Dutchy's pages only, and
  only after a yes in the cookie bar (`stats()`, `site/dutchy/stats.js`; No and Yes weigh the same, as in the app; the text in the bar is the owner's own, 2 Jan 2027: "the website is asking for cookie"; the why stands behind its link); never on the page with a gift code; no
  advertising features. Own events: `start_free` and `store_click` (with `placement`), `begin_checkout`, `newsletter_form`. The ID the owner was given, `GTM-W9ZX44W2`, is the container of `G-L3EHN89KZN`. Google gets a page's whole address: nothing private behind a `?` there. The privacy statement's part
  "Visitor statistics (website)" goes on with the same switch: change both together. Try it: `DUTCHY_GA_ID=G-TEST123456 python site/build.py _site`.
- Games (1 Jan 2027, the owner: "various games about dutch ... with scoreboard", "Put it in the web"): `games/` lists `games/de-het/` and `games/kick-the-verb/`, made by
  `site/practice_pages.py`, played by `site/dutchy/games/games.js`. A word is alive and refuses a wrong answer (the owner: "if the word doesn't want to be kick then wrong"). The questions:
  `site/content/dutchy/practice/games.json`; a kicked sentence never has a part with a preposition that may also stay behind the verb ("omdat zij werkt in Utrecht" is Dutch too). The scoreboard is the
  app's Worker (`worker/src/scores.ts`); the owner hides a name on `/v1/board/admin`. Ten more ideas are drawn on the trial page of that day.
  Both store badges stand right under each game, its score and its scoreboard, and on the list (`get_app`; the owner, 2 Jan 2027); they go away while a round is played, and the cookie bar waits too (it lay over the buttons). Sources: `games`, `game_de_het`, `game_kick`.
  The scoreboard stands beside the game all the time, also while a round is played (`#board`; the owner, 2 Jan 2027: "put scoreboard beside the game itself"); under it on a phone.
  A round (the owner, 2 Jan 2027): Play asks for the name first ("the name ask after klik start"; it is checked at once, `check: true`, and remembered), then one minute and three lives
  ("game give time 1 minute"), as many words as you can; no delay after a mistake ("there delay if answered wrong. fix this"): under half a second, the right answers stand on the last screen. The score goes on the board by itself.
  The Worker's `GAMES` caps the answers a minute can hold (100 and 80).
- Dutchy's own accounts stand in every Dutchy footer (`SOCIAL` in `site/dutchy_pages.py`; the owner, 2 Jan 2027). The owner's YouTube channel is personal: not there.
- Never blunt (the owner, 2 Jan 2027: "stop this bluntness moving forward"): every text a visitor reads is warm and kind, says what is in it for them and puts worries to rest, with true
  facts only. That goes for small print, errors and buttons too ("No, thanks", not "No").
  And plain: no slogans, no "…, never …" lines (the owner: "its also so ai").
- The look: three inks (orange #e25c33, yellow #f8b829, Delft blue #2042a4) on cream #f8ecd4, printed with dots and grain;
  big flat areas; no gradients, no numbered circles, no thin line icons in pale circles. **Owly is never printed or
  redrawn.** `node tools/print/bake.cjs` prints the drawings of `tools/print/art.cjs` into `site/dutchy/img/print/`;
  `tools/print/og.cjs` makes the share picture. Everything that moves stops with "reduce motion" and with the Pause button.
- The newsletter form posts to the app's AI Worker (`worker/src/news.ts` in `akhyarsadad/dutchy`). Change the words under the
  form and `NEWS_WORDS` there together: it records what people said yes to.
- Prices and what is free: the app's `CLAUDE.md`. Say "Start free", never "A1 is free"; no EUR 9.99 without a coupon.
- Before pushing: `pip install markdown==3.7 && python site/build.py _site && python tools/check.py _site` (dead links,
  titles, descriptions, headings, structured data, sitemap) and `node tools/check-pages.cjs _site` (every page in a browser,
  from 320 to 1280 px, as an iPhone and with text at 125 %: script errors, missing files, text that is cut, spills out or lies
  over other text, dead store badges and Start buttons, the newsletter's letter over the text), then look at the page yourself.
- The build puts `?v=<hash>` behind every style sheet and script (`fresh()` in `site/build.py`), so a visitor never gets a new
  page with the old styles.

## Headers and themes

APrompter's pages (landing, support, privacy, terms) share a header: change it in `site/build.py` and in each hand-written
page together. Dutchy's comes from `site/dutchy_pages.py`.
Every header holds the theme switch (`.theme-btn`, hidden until `assets/site.js` runs) and every `<head>` has the two
`theme-color` metas plus the inline script that sets `data-theme` before paint; keep them when adding a page.
The site follows the system light/dark setting, Dutchy's pages start light; colours are tokens in `assets/site.css`
(Dutchy's are in `dutchy/dutchy.css`).

## About Dutchy

Dutchy is the owner's Dutch course app (A1 to C2, built on the inburgering A2/B1 and Staatsexamen NT2 I/II exams),
with Owly the owl as mascot. The first unit is free ("Start free", never "A1 is free"; 29 Dec 2026); Dutchy Volledig EUR 14.99 per 3 months, Dutchy Pro EUR 24.99
(EUR 9.99 for the first 3 months of Volledig only for a new subscriber with a coupon or through a creator's page, `site/dutchy/c/`; no other page names that amount, only the terms do). The app lives in `akhyarsadad/dutchy` (develop on a `claude/...` branch, merge to `main` by PR), whose `CLAUDE.md` holds the full
product context. This site's Dutchy privacy and terms copy the app's `src/content/legal.ts`: change both together (the sections
marked "(website)" exist only here).

## The owner's address (standing rule, 28 Nov 2026)

- The owner's home address is private: only for invoices and legal processes. Never put it on the website, in an app, a store listing, a doc, a commit or any other public place, and do not ask about it again.
- Show no address anywhere unless the law requires one; then use a post/business address the owner supplies, never the home address.
