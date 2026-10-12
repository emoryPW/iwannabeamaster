import type { Template } from '../types'

const h = (hours: number): number => hours * 60

export const DRAWING: Template = {
  id: 'drawing',
  title: { en: 'Drawing', 'zh-CN': '绘画' },
  nodes: [
    {
      key: 'fundamentals',
      parentKey: null,
      title: { en: 'Fundamentals', 'zh-CN': '基础' },
      targetMin: h(2000)
    },
    {
      key: 'figure',
      parentKey: null,
      title: { en: 'Figure drawing', 'zh-CN': '人体绘画' },
      targetMin: h(2000)
    },
    {
      key: 'color',
      parentKey: null,
      title: { en: 'Color and light', 'zh-CN': '色彩与光影' },
      targetMin: h(1500)
    },
    {
      key: 'composition',
      parentKey: null,
      title: { en: 'Composition', 'zh-CN': '构图' },
      targetMin: h(1000)
    },
    {
      key: 'digital',
      parentKey: null,
      title: { en: 'Digital tools', 'zh-CN': '数字工具' },
      targetMin: h(1000)
    },
    {
      key: 'portfolio',
      parentKey: null,
      title: { en: 'Portfolio', 'zh-CN': '作品集' },
      targetMin: h(2500)
    }
  ]
}
