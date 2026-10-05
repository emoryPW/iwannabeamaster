// The demo goal trees: three masteries with 133 nodes each (PLAN 13b). Ids are fixed.
import { ROOT_TARGET_MIN } from '@shared/constants'
import type { EpochMs, GoalNode, Id, Lang } from '@shared/types'
import { at } from './rng'
import { AREAS, EXERCISE, MASTERY_TITLES, pick, SUBS } from './titles'

export const DEMO_DEVICE = 'demo-device'

export interface MasteryShape {
  rootId: Id
  areas: Id[]
  leaves: Id[]
  nodes: GoalNode[]
}

const AREA_TARGET = 60_000
const SUB_TARGET = 12_000
const LEAF_TARGET = 1200
const EXTRA_LEAVES = 6

/** Build mastery `index` (0..2): root `demo-m<index+1>`, then `demo-m<i>-n<k>` in creation order. */
export function buildMastery(index: number, lang: Lang, createdAt: EpochMs): MasteryShape {
  const rootId = `demo-m${index + 1}`
  const nodes: GoalNode[] = []
  const areas: Id[] = []
  const leaves: Id[] = []
  let k = 0
  const add = (
    id: Id,
    parentId: Id | null,
    title: string,
    targetMin: number,
    sortKey: number,
    template: boolean
  ): void => {
    nodes.push({
      id,
      createdAt,
      updatedAt: createdAt,
      updatedBy: DEMO_DEVICE,
      deletedAt: null,
      masteryId: rootId,
      parentId,
      title,
      note: '',
      targetMin,
      sortKey,
      color: null,
      archivedAt: null,
      doneAt: null,
      fromTemplate: template,
      origin: template ? 'template' : 'user'
    })
  }
  const next = (): Id => `${rootId}-n${++k}`
  add(rootId, null, pick(at(MASTERY_TITLES, index), lang), ROOT_TARGET_MIN, 0, false)
  const areaDefs = at(AREAS, index)
  areaDefs.forEach((area, ai) => {
    const areaId = next()
    areas.push(areaId)
    add(areaId, rootId, pick(area, lang), AREA_TARGET, ai * 1000, true)
    SUBS.forEach((sub, si) => {
      const subId = next()
      const subTitle = `${pick(area, lang)}: ${pick(sub, lang)}`
      add(subId, areaId, subTitle, SUB_TARGET, si * 1000, true)
      const count = 4 + (ai === 0 && si === 0 ? EXTRA_LEAVES : 0)
      for (let li = 0; li < count; li++) {
        const leafId = next()
        leaves.push(leafId)
        add(leafId, subId, `${pick(EXERCISE, lang)} ${li + 1}`, LEAF_TARGET, li * 1000, false)
      }
    })
  })
  return { rootId, areas, leaves, nodes }
}
