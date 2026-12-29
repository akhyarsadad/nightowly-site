# night owly website

Rules for every session in this repository.

## Menus in chat

- When you offer a choice as a menu or option list in chat, colour-code it orange: start every option line with 🟠.
  Chat cannot show real colours, so the orange circle is the colour code. Put the recommended option first
  and mark it "(Recommended)".
- When you tell the owner where to click (a menu, setting or button in GitHub, a store console or any app), mark
  every name they must click with 🟠, e.g. `aprompter → 🟠 Settings → 🟠 Pages`. Same reason: no real colours in chat.

## One header per app

APrompter and Dutchy pages (landing, support, privacy, terms; English and Dutch) share the same header and links.
Change it in `site/build.py` and in each hand-written page together.
The header also holds the theme switch (`.theme-btn`, hidden until `assets/site.js` runs) and every `<head>` has the two
`theme-color` metas plus the inline script that sets `data-theme` before paint; keep them when adding a page.
The site follows the system light/dark setting; colours are tokens in `assets/site.css` (Dutchy's are in `dutchy/dutchy.css`).
Build before pushing: `pip install markdown==3.7 && python site/build.py _site`.

## About Dutchy

Dutchy is the owner's Dutch course app (A1 to C2, built on the inburgering A2/B1 and Staatsexamen NT2 I/II exams),
with Owly the owl as mascot. The first unit is free ("Start free", never "A1 is free"; 29 Dec 2026); Dutchy Volledig EUR 14.99 per 3 months
(EUR 9.99 for the first 3 months only for a new subscriber with a coupon; the pages name no amount for it). The app lives in `akhyarsadad/dutchy` (develop on a `claude/...` branch, merge to `main` by PR), whose `CLAUDE.md` holds the full
product context. This site's Dutchy pages copy the app's `src/content/legal.ts`: change both together.

## The owner's address (standing rule, 28 Nov 2026)

- The owner's home address is private: only for invoices and legal processes. Never put it on the website, in an app, a store listing, a doc, a commit or any other public place, and do not ask about it again.
- Show no address anywhere unless the law requires one; then use a post/business address the owner supplies, never the home address.
