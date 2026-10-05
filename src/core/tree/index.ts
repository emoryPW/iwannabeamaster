// Tree domain (T03): pure functions returning Result<DocPatch>.
export { applyPatch } from './patch'
export { canStartTimer, timerGuard } from './timer'
export type { TreeOpts } from './common'
export {
  archiveNode,
  createNode,
  moveNode,
  reorderNode,
  setDone,
  updateNode,
  type NewNode,
  type NodeEdit
} from './edit'
export { createMastery, instantiateTemplate, type NewMastery } from './mastery'
export {
  ancestorsOf,
  childIndex,
  childrenOf,
  depthOf,
  descendantsOf,
  isEffectivelyArchived,
  isWithin,
  liveNode,
  pathTo,
  rootOf,
  roots,
  subtreeHeight
} from './nav'
export { distributeEvenly, fillUnplanned, type Share } from './plan'
export { deleteNode, restoreBatch, type DeleteMode } from './remove'
export { allocation, rollup, type Allocation, type NodeTotals } from './rollup'
export { validateTree, type TreeRule, type TreeViolation } from './validate'
