import type { Template } from '../types'

const h = (hours: number): number => hours * 60

export const MUSIC: Template = {
  id: 'music',
  title: { en: 'Musical Instrument', 'zh-CN': '乐器' },
  nodes: [
    {
      key: 'technique',
      parentKey: null,
      title: { en: 'Technique', 'zh-CN': '技巧' },
      targetMin: h(2500)
    },
    {
      key: 'repertoire',
      parentKey: null,
      title: { en: 'Repertoire', 'zh-CN': '曲目' },
      targetMin: h(3000)
    },
    {
      key: 'theory',
      parentKey: null,
      title: { en: 'Theory and ear training', 'zh-CN': '乐理与听音' },
      targetMin: h(1500)
    },
    {
      key: 'sight',
      parentKey: null,
      title: { en: 'Sight-reading', 'zh-CN': '视奏' },
      targetMin: h(1000)
    },
    {
      key: 'performance',
      parentKey: null,
      title: { en: 'Performance', 'zh-CN': '演出' },
      targetMin: h(1000)
    },
    {
      key: 'improv',
      parentKey: null,
      title: { en: 'Improvisation', 'zh-CN': '即兴演奏' },
      targetMin: h(1000)
    }
  ]
}
