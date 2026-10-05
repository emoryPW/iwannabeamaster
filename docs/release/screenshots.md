# Store screenshots

> draft: human review required before upload

Steam wants at least 5 gameplay-only screenshots at 1920x1080 with no marketing text, marked all-ages. These 16 files (8 routes, English and Simplified Chinese) were taken from the demo world with `npm run shot -- "<route>?demo=1&lang=<lng>" <name> --size 1920x1080` and copied to `steam/art/store/screenshots/`. Retake them after any UI change, and check that none shows placeholder data that reads as a real person.

| #   | Route             | English file             | Simplified Chinese file     | Shows                              |
| --- | ----------------- | ------------------------ | --------------------------- | ---------------------------------- |
| 1   | `home`            | `en-home.png`            | `zh-CN-home.png`            | Today, the timer bar, streak flame |
| 2   | `plan`            | `en-plan.png`            | `zh-CN-plan.png`            | Planned practice blocks            |
| 3   | `masteries`       | `en-masteries.png`       | `zh-CN-masteries.png`       | All masteries with their bonsai    |
| 4   | `mastery/demo-m1` | `en-mastery-demo-m1.png` | `zh-CN-mastery-demo-m1.png` | One mastery: outline, hours, why   |
| 5   | `achievements`    | `en-achievements.png`    | `zh-CN-achievements.png`    | Achievement medals                 |
| 6   | `stats`           | `en-stats.png`           | `zh-CN-stats.png`           | Practice statistics                |
| 7   | `benchmarks`      | `en-benchmarks.png`      | `zh-CN-benchmarks.png`      | Benchmarks                         |
| 8   | `log`             | `en-log.png`             | `zh-CN-log.png`             | Practice log                       |

The achievements shots show the in-game total (111 rungs); Steam has 93 achievements, so never present 111 as the Steam count in store text. The demo world marks all but one recent unlock as synced to Steam, so the cards do not read 'Waiting for Steam'.

Suggested store order: 4, 1, 3, 2, 5, 6, 7, 8. Upload the English set to the English page and the Chinese set to the Simplified Chinese page.

Capsule candidates (`npm run store-art`) live next to them in `steam/art/store/`: `header.png` 920x430, `small.png` 462x174, `main.png` 1232x706, `vertical.png` 748x896, `library-capsule.png` 600x900, `library-hero.png` 3840x1240 (no text) and `logo.png` 1280 wide on a transparent background. The bonsai is shown at 100, 1,000 and 10,000 hours. The Steam capsule text rules require a readable title; check the fonts on a machine that has the intended typeface.
