# Changelog

All notable changes. Versions follow `package.json`; the Steam build description is `v<version>+<git sha>`.

## Unreleased (art redesign)

- **Four looks redrawn.** Pixel Quest is unchanged. Ukiyo-e is now a coastal post-station print, Danqing a warm-paper blue-green landscape scroll, Adventurer's Handbook an engraved atlas with a live camp inset, and Card Album a collector card with name bar, illustration window and description strip. Rank, achievement and badge art now has distinct subjects instead of recoloured shapes.
- **More motion.** Start, pause, resume, saved, reward, detail and selection each have a short one-shot effect per look. Reduce Motion, Quiet and a hidden window turn them off. The four looks no longer run an idle sheen.
- **Chinese text reviewed.** 153 strings were rewritten and checked one by one. The twelve rank names, Steam wording and the flashy-outline name are consistent. CJK font subsets now cover every shipped character.
- **Replaceable artwork.** Scenery can be swapped for reviewed raster art without touching the live data layer. A safe intake script and a standalone art studio page let a remote designer annotate screenshots and hand off images.
- **Fixes.** Ukiyo-e reward icon stays centred, the Tabletop map is no longer cropped at medium widths, Card Album panels respect Reduce Motion.

## 1.0.0 (first release)

The first public version of I Wanna Be A Master: a calm, offline desktop tracker for practising a skill toward 10,000 hours.

### What the game contains

- **Track and plan.** Masteries with sub-goals of any depth, a timer, manual entries with notes, a plan with practice blocks, benchmarks you set yourself, statistics, a log and hour grids.
- **Pixel Quest look (default).** A pixel-art adventure look: a character whose level, rank, outfit and camp follow your hours, a twelve-region Overworld, a streak flame and a pixel hero you can customise.
- **Five looks.** Pixel Quest plus four more that change the whole game: Ukiyo-e, Danqing, Adventurer's Handbook and Card Album. Each has its own themes and fonts. An optional **flashy outline** mode adds a metallic shine to windows and badges (static with reduced motion).
- **Practice badges.** Six badges (Practice day, Long day, Focus session, Plan kept, Breakthrough, Conquest) that change through **11 materials** as your practice grows. They live in the game only.
- **Achievements.** 111 in the game, of which **93 are Steam achievements** and 18 long-streak rungs stay in the game only (Steam allows 100 for a new game). 5 Steam stats back the progress bars.
- **Readable text and UI scale.** Readable text swaps decorative lettering for a plain font; the UI scale runs from 80 to 200 percent. Keyboard navigation, reduced motion respected.
- **English and Simplified Chinese.** The Chinese text is an AI translation; a native review is pending (see Known limits).
- **Honest rules.** Credited time is capped per day, late manual entries and imported or overlapping time move your hours but never unlock a Steam achievement, and the in-game "honest page" explains the 10,000-hour myth, Steam hours versus practice hours and what stays on your machine.
- **Yours, offline.** Saves are local files with automatic backups; Steam Cloud keeps a copy. No accounts, no telemetry, no purchases. Export to JSON or CSV.
- **Platforms.** Windows 10 or later (64-bit) and macOS 13 or later (Apple silicon and Intel).

### Known limits

- Simplified Chinese has not been reviewed by a native speaker.
- The Windows build has been cross-built, and the unpacked build passes the packaged selftest on a GitHub Windows runner, but it has not been tried on a real Windows 11 PC (IME, display scaling, Steam); Windows is unsigned (SmartScreen may warn).
- Summit, Guild Forge and Classic looks are not built; their ids are valid in a save and resolve to Pixel Quest.
- Idle CPU is measured at 2.79 percent median on a loaded development Mac; a quiet-machine measurement is pending.
- A free demo is planned after launch.
