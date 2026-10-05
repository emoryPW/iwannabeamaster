// Bilingual titles of the demo world (PLAN 13b). Plain data: no logic.
import type { Lang } from '@shared/types'

type Pair = readonly [en: string, zh: string]

export const MASTERY_TITLES: readonly Pair[] = [
  ['Artificial Intelligence', '人工智能'],
  ['Guitar', '吉他'],
  ['Japanese', '日语']
]

export const AREAS: readonly (readonly Pair[])[] = [
  [
    ['Math', '数学'],
    ['Programming', '编程'],
    ['Machine learning', '机器学习'],
    ['Deep learning', '深度学习'],
    ['Data', '数据'],
    ['Research', '研究']
  ],
  [
    ['Technique', '技巧'],
    ['Theory', '乐理'],
    ['Repertoire', '曲目'],
    ['Ear training', '听音'],
    ['Improvisation', '即兴'],
    ['Performance', '演出']
  ],
  [
    ['Kana', '假名'],
    ['Kanji', '汉字'],
    ['Grammar', '语法'],
    ['Vocabulary', '词汇'],
    ['Listening', '听力'],
    ['Speaking', '口语']
  ]
]

export const SUBS: readonly Pair[] = [
  ['Basics', '基础'],
  ['Drills', '训练'],
  ['Projects', '项目'],
  ['Review', '复习']
]

export const EXERCISE: Pair = ['Exercise', '练习']

export const BENCHMARK_LABELS: readonly Pair[] = [
  ['First milestone', '第一个里程碑'],
  ['Next checkpoint', '下一个检查点'],
  ['Missed deadline', '错过的期限'],
  ['Open ended', '没有期限'],
  ['Beaten early', '提前完成'],
  ['Stretch goal', '挑战目标']
]

export const DEMO_NOTE: Pair = ['Demo data', '演示数据']

export const pick = (p: Pair, lang: Lang): string => (lang === 'en' ? p[0] : p[1])
