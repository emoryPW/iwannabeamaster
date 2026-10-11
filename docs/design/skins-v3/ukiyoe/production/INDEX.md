# Ukiyo-e production shots (S7, 2026-10-11)

Taken with `IWBAM_TASK=s7-ukiyoe npm run shot -- '<route>?demo=1' <name> --size WxH --lang <l> --skin ukiyoe
--now 2026-10-05T14:20:00Z --tz 0` (demo world). Each file was read and compared with the mockup shots in `../shots/`.

| Set | Files |
| --- | --- |
| 1280x800 zh-CN | `zh-CN-<route>.png` for home, plan, masteries, mastery-demo-m1 (outline), mastery-graph, mastery-mosaic, achievements, stats, benchmarks, log, settings, honest, about, onboarding, results, promotion |
| 1280x800 en | `en-<route>.png`, the same sixteen |
| 960x640 en | `en-960-<route>.png` for the twelve routes and results |
| Flashy on (1280x800) | `zh-CN-flashy-home`, `zh-CN-flashy-achievements`, `en-flashy-home`, `en-flashy-achievements` |

Notes:
- `*-promotion.png` is the material promotion beat from `achievements?demo=1&celebrate=material:practice-day:5&results=never`
  (the dev celebrate trigger), shot 2.6 s after load. It is a still: the falling gold leaf and the stamp press are not
  visible in a still.
- `*-results.png` uses `results=always` on the demo world, which has no finished session, so it shows the empty Results state.
- Badges: the practice-badge windows and the 111-item wall are in `*-achievements.png` (top and the start of the wall).
