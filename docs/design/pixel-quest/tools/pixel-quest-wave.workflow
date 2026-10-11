export const meta = {
  name: 'pixel-quest-wave',
  description: 'Run one implementation wave of Pixel Quest HD: a coder per task card (Sonnet 5.5 low by default), Opus 5.5 medium review, fix and re-review',
  phases: [
    { title: 'Code', detail: 'one coding agent per task card (model from args, default Sonnet 5.5 low)', model: 'sonnet' },
    { title: 'Review', detail: 'Opus 5.5 medium reviewer per task', model: 'opus' },
    { title: 'Fix', detail: 'apply review issues, re-review (model from args, default Sonnet 5.5 low)', model: 'sonnet' },
  ],
}

const REPO = '/Users/qaxlaptop567423/Documents/iwannabeamaster'
const PLAN = `${REPO}/docs/design/pixel-quest/IMPLEMENTATION.md`
const { wave, tasks, base, single } = args
// Owner's choice since 2026-10-08: coding on Sonnet 5.5 at low effort. `args.coder` / `args.fixer` override it
// (a resumed wave passes the model its finished code agents used, so their cached results still match).
const CODER = args.coder || { model: 'sonnet', effort: 'low' }
const FIXER = args.fixer || CODER
const REVIEWER = { model: 'opus', effort: 'medium' }

const REPORT = {
  type: 'object',
  properties: {
    filesChanged: { type: 'array', items: { type: 'string' } },
    gates: { type: 'string', description: 'each gate run and its result' },
    accept: { type: 'string', description: 'status of every Accept item of the card' },
    requests: { type: 'string', description: 'changes needed outside the Owns paths, or "none"' },
    notes: { type: 'string' },
  },
  required: ['filesChanged', 'gates', 'accept', 'requests', 'notes'],
}
const REVIEW = {
  type: 'object',
  properties: {
    verdict: { type: 'string', enum: ['pass', 'fix'] },
    issues: { type: 'array', items: { type: 'object', properties: {
      severity: { type: 'string', enum: ['high', 'medium', 'low'] },
      file: { type: 'string' }, problem: { type: 'string' }, fix: { type: 'string' },
    }, required: ['severity', 'file', 'problem', 'fix'] } },
    summary: { type: 'string' },
  },
  required: ['verdict', 'issues', 'summary'],
}

const ctx = id => `You work on the Pixel Quest HD redesign of the Steam game "I Wanna Be A Master" (Electron 44, React 19, TypeScript 6, Tailwind 4). Repo ${REPO}, branch redesign/pixel-quest; work in place. ${single ? `Wave ${wave} has this single task, so the repo-wide commands of gate G5 are allowed.` : `Wave ${wave} runs several tasks at the same time in this working tree; other agents own other paths. The commands forbidden in parallel waves (rule 4) stay forbidden.`}
Your task is ${id}. Read, in this order:
1. ${PLAN}: section 0 (path macros, gates G1-G5), section 1 (standing rules), section 2 (lead decisions), and your card: the paragraph that starts with "**${id} - " in section 5 (Owns, Reads, Do, Accept). The card is the contract.
2. Every spec section the card cites under Reads (DS = docs/design/pixel-quest/DESIGN-SYSTEM.md, SK = SKINS.md, scr/x = screens/x.md, map/x = maps/x.md, appendices of IMPLEMENTATION.md).
3. ${REPO}/README.md (conventions) and the code you change and the code it touches.
Hard rules: edit only the card's Owns paths; never git commit, stash, reset, checkout, restore or switch branches; never touch docs/design/pixel-quest/waves.log; if you need a change elsewhere, write it under "requests". For visual work follow G4: render, then LOOK at the PNG with the Read tool and compare with the spec and the sample.`

const codePrompt = id => `${ctx(id)}

Implement the card completely. Finish only when every Accept item holds and the gates the card names pass (G1 and G2 always${single ? ', G5 repo-wide as the card says' : ''}). Then return: files changed, gates run with results, the status of every Accept item, requests, notes.`

const reviewPrompt = (id, report, prev) => `You are a demanding code reviewer for task ${id} of the Pixel Quest HD redesign. Repo ${REPO}. You only review: do not edit, create or delete files (gate scripts may write their own temporary output).
Read ${PLAN} sections 0, 1 and 2 and the card that starts with "**${id} - ", plus the spec sections it cites. See this task's changes with: sh ${REPO}/docs/design/pixel-quest/tools/wave-diff.sh ${base} --stat -- <the card's Owns paths> and then without --stat (ignore docs/design/pixel-quest/waves.log).${single ? '' : ' Other tasks of the same wave change other paths at the same time: judge only this card.'}
Check: (1) every Accept item really holds: run G1 and G2 yourself with IWBAM_TASK=${id}-review (and G3, G4 or G5 when the card names them; for G4 Read the PNGs and compare with the spec and the sample); (2) only Owns paths changed; (3) correctness bugs, regressions, missing or weak tests, any use of \`any\`, files over 400 lines, the purity rules for src/core and src/shared, en and zh-CN key parity, kept data-testids, pixel discipline (rule 6) in skin CSS, accessibility; (4) the code follows the cited specs exactly (numbers, names, sizes, colours, behaviour).
${prev ? `This is a RE-REVIEW after a fix round. Verify each earlier issue and look for regressions. Earlier issues:\n${JSON.stringify(prev.issues, null, 1)}\n` : ''}Coder's report:
${JSON.stringify(report, null, 1)}

verdict "pass" only if there is no high issue and at most two medium issues. Each issue: severity, file, problem, concrete fix.`

const fixPrompt = (id, review, round) => `${ctx(id)}

A reviewer checked your task (fix round ${round}). Fix every high and medium issue, and the low ones that are cheap, inside the Owns paths; re-run the gates. Issues:
${JSON.stringify(review.issues, null, 1)}

Return: files changed, gates run with results, Accept status, requests, notes.`

const results = await pipeline(
  tasks,
  id => agent(codePrompt(id), { label: `code:${id}`, phase: 'Code', schema: REPORT, ...CODER }),
  async (report, id) => {
    if (!report) return { id, verdict: 'no-report' }
    let review = await agent(reviewPrompt(id, report, null), { label: `review:${id}`, phase: 'Review', schema: REVIEW, ...REVIEWER })
    let last = report
    let rounds = 0
    while (review && review.verdict === 'fix' && rounds < 2) {
      rounds++
      log(`${id}: fix round ${rounds} (${review.issues.filter(i => i.severity === 'high').length} high, ${review.issues.filter(i => i.severity === 'medium').length} medium)`)
      const fixed = await agent(fixPrompt(id, review, rounds), { label: `fix:${id}#${rounds}`, phase: 'Fix', schema: REPORT, ...FIXER })
      if (!fixed) break
      last = fixed
      const again = await agent(reviewPrompt(id, fixed, review), { label: `rereview:${id}#${rounds}`, phase: 'Review', schema: REVIEW, ...REVIEWER })
      if (!again) break
      review = again
    }
    log(`${id}: ${review ? review.verdict : 'unreviewed'} after ${rounds} fix round(s)`)
    return {
      id, rounds,
      verdict: review ? review.verdict : 'unreviewed',
      remaining: review ? review.issues.map(i => `[${i.severity}] ${i.file}: ${i.problem}`) : [],
      reviewSummary: review ? review.summary : '',
      files: last.filesChanged, gates: last.gates, accept: last.accept, requests: last.requests, notes: last.notes,
    }
  },
)
return { wave, results: results.filter(Boolean) }
