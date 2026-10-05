import type { Template } from '../types'

const h = (hours: number): number => hours * 60

export const LANGUAGE: Template = {
  id: 'language',
  title: { en: 'Foreign Language', 'zh-CN': '外语' },
  nodes: [
    {
      key: 'listening',
      parentKey: null,
      title: { en: 'Listening', 'zh-CN': '听力' },
      targetMin: h(3000)
    },
    {
      key: 'reading',
      parentKey: null,
      title: { en: 'Reading', 'zh-CN': '阅读' },
      targetMin: h(2500)
    },
    {
      key: 'speaking',
      parentKey: null,
      title: { en: 'Speaking', 'zh-CN': '口语' },
      targetMin: h(2000)
    },
    {
      key: 'vocab',
      parentKey: null,
      title: { en: 'Vocabulary and grammar', 'zh-CN': '词汇与语法' },
      targetMin: h(1000)
    },
    {
      key: 'writing',
      parentKey: null,
      title: { en: 'Writing', 'zh-CN': '写作' },
      targetMin: h(1000)
    },
    {
      key: 'culture',
      parentKey: null,
      title: { en: 'Culture', 'zh-CN': '文化' },
      targetMin: h(500)
    }
  ]
}
