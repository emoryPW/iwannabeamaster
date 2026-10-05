import type { Template } from '../types'
import { AI } from './ai'
import { BLANK } from './blank'
import { DRAWING } from './drawing'
import { LANGUAGE } from './language'
import { MUSIC } from './music'
import { SOFTWARE } from './software'

/** The six starter templates of PLAN 2.7, in picker order. */
export const TEMPLATES: readonly Template[] = [BLANK, AI, SOFTWARE, LANGUAGE, MUSIC, DRAWING]

export function getTemplate(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id)
}
