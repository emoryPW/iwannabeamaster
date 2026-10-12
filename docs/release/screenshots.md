# Store screenshots

> draft: human review required before upload

Steam wants at least 5 gameplay-only screenshots at 1920x1080 with no marketing text, marked all-ages. These 16 files (8 routes, English and Simplified Chinese) show the Pixel Quest skin on the demo world. They are taken by `node scripts/review-pack.mjs --set store` (through `scripts/shot-flow.mjs`) at 1920x1080 with **grain 1** (one text pixel is one device pixel and an art pixel is two: the look a player gets at 100 % display scale; the stage stops growing at about 1580 px, so the sides show the starry backdrop), `now=2026-10-05T14:20:00Z`, `tz=0`, and are written to `steam/art/store/screenshots/`. Retake them after any UI change, and check that none shows placeholder data that reads as a real person. Check the pack with `node scripts/review-pack.mjs --check`.

| #   | Route             | English file             | Simplified Chinese file     | Shows                                       |
| --- | ----------------- | ------------------------ | --------------------------- | ------------------------------------------- |
| 1   | `home`            | `en-home.png`            | `zh-CN-home.png`            | Camp, Today's plan, Overworld, streak flame |
| 2   | `plan`            | `en-plan.png`            | `zh-CN-plan.png`            | Planned practice blocks                     |
| 3   | `masteries`       | `en-masteries.png`       | `zh-CN-masteries.png`       | All masteries with their characters         |
| 4   | `mastery/demo-m1` | `en-mastery-demo-m1.png` | `zh-CN-mastery-demo-m1.png` | One mastery: outline, hours, why            |
| 5   | `achievements`    | `en-achievements.png`    | `zh-CN-achievements.png`    | Practice badges and achievement medals      |
| 6   | `stats`           | `en-stats.png`           | `zh-CN-stats.png`           | Practice statistics                         |
| 7   | `benchmarks`      | `en-benchmarks.png`      | `zh-CN-benchmarks.png`      | Benchmarks                                  |
| 8   | `log`             | `en-log.png`             | `zh-CN-log.png`             | Practice log                                |

The achievements shots show the in-game total (111 rungs) and the six practice badges, which exist in the game only and never reach Steam; Steam has 93 achievements, so never present 111 as the Steam count in store text. The demo world marks all but one recent unlock as synced to Steam, so the cards do not read 'Waiting for Steam'.

Suggested store order: 4, 1, 3, 2, 5, 6, 7, 8. Upload the English set to the English page and the Chinese set to the Simplified Chinese page.

Capsule art (`npm run assets`, alias `npm run store-art`) lives next to them in `steam/art/store/`: `header.png` 920x430, `small.png` 462x174, `main.png` 1232x706, `vertical.png` 748x896, `library-capsule.png` 600x900, `library-hero.png` 3840x1240 (no text; the hero stands in the centre safe area) and `logo.png` 1280x400 on a transparent background. They are drawn in the Pixel Quest style from the skin's own art (camp backdrop, hero with high-rank regalia, flame, tent, the four tier frames as the road) and the title is drawn from a built-in bitmap font, so the output does not depend on installed fonts. `npm run assets:check` fails when a file is stale. They are drafts: look at each at its real Steam size (the small capsule title must read), and the title and tier frames carry no review quotes or badges.
