# Danqing findings (S7, 2026-10-11)

Fixed in S7: font subsets re-run (danqing charset.txt and ukiyoe serif subset; the ukiyoe font test passes again); the
one-column Home camp window and scene (960x640 showed half the picture); a11y runner scripts and `e2e/skin.spec.ts`
now know danqing; `e2e/skin-danqing.spec.ts` added.

Left:
- Mastery page at 1280x800: the character sheet clips its last line ("= 11.4 days of nonstop practice"). Host layout; ukiyoe
  has the same clip.
- Mastery cards and the Masteries list show the name twice ("Guitar Guitar") and a plain square glyph: host markup
  and demo data, same in ukiyoe.
- Home window titles come from host or pixel copy ("Camp", "Overworld"); the themed names are only in the locale file.
- Onboarding (zh-CN) shows an empty-titled "More options" panel: host markup.
- Promotion beat: falling flecks cross the caption mid-fall (about 2.6 s); it clears as they land. Not changed.
- Settings skin cards for the not-yet-built skins show raw checker swatches; listing order follows registry glob order.
- port-page-css `--check` now reports differences for hand-tuned page CSS (achievements, home, scene rules). Expected.
- axe "below the need: 12" (incomplete, not violations) are the gold sign plate text on Home (dark ink on gold, the
  tool read the lacquer behind the plate); the plate is #241713 on #c99a3b or lighter (about 7:1).
- The target sweep reports undersized targets only in the mastery graph and manual-entry states as non-failures (same as pixel).
- Mastery master/grandmaster token blocks in materials.css are swapped against the brief (S4 worked around it in
  wall/material-b.tsx); not touched.
- The light-toast icon seal, rankUp/levelUp/streak ceremonies have no dev trigger; only the material promotion was shot.
