import type { Template } from '../types'

const h = (hours: number): number => hours * 60

export const SOFTWARE: Template = {
  id: 'software',
  title: { en: 'Software Engineering', 'zh-CN': '软件工程' },
  nodes: [
    {
      key: 'fundamentals',
      parentKey: null,
      title: { en: 'Fundamentals', 'zh-CN': '计算机基础' },
      targetMin: h(800)
    },
    {
      key: 'dsa',
      parentKey: null,
      title: { en: 'Data structures and algorithms', 'zh-CN': '数据结构与算法' },
      targetMin: h(700)
    },
    {
      key: 'systems',
      parentKey: null,
      title: { en: 'Systems', 'zh-CN': '系统' },
      targetMin: h(800)
    },
    {
      key: 'languages',
      parentKey: null,
      title: { en: 'Languages and frameworks', 'zh-CN': '语言与框架' },
      targetMin: h(1500)
    },
    {
      key: 'projects',
      parentKey: null,
      title: { en: 'Projects', 'zh-CN': '项目实践' },
      targetMin: h(3000)
    },
    {
      key: 'architecture',
      parentKey: null,
      title: { en: 'Architecture and design', 'zh-CN': '架构与设计' },
      targetMin: h(1000)
    },
    {
      key: 'testing',
      parentKey: null,
      title: { en: 'Testing and tooling', 'zh-CN': '测试与工具' },
      targetMin: h(700)
    },
    {
      key: 'collab',
      parentKey: null,
      title: { en: 'Collaboration', 'zh-CN': '协作' },
      targetMin: h(500)
    },
    {
      key: 'specialty',
      parentKey: null,
      title: { en: 'Specialty', 'zh-CN': '专精方向' },
      targetMin: h(1000)
    }
  ]
}
