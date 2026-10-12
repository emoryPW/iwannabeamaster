import type { Template } from '../types'

const h = (hours: number): number => hours * 60
type N = Template['nodes'][number]
const n = (
  key: string,
  parentKey: string | null,
  en: string,
  zh: string,
  targetMin: number
): N => ({
  key,
  parentKey,
  title: { en, 'zh-CN': zh },
  targetMin
})

export const AI: Template = {
  id: 'ai',
  title: { en: 'Artificial Intelligence', 'zh-CN': '人工智能' },
  nodes: [
    n('math', null, 'Math', '数学', h(1000)),
    n('math.linalg', 'math', 'Linear algebra', '线性代数', h(250)),
    n('math.linalg.ch3', 'math.linalg', 'Chapter 3 exercises', '第 3 章习题', 90),
    n('math.calc', 'math', 'Calculus and optimization', '微积分与优化', h(250)),
    n('math.prob', 'math', 'Probability and statistics', '概率与统计', h(300)),
    n('math.discrete', 'math', 'Discrete math and information theory', '离散数学与信息论', h(200)),
    n('cs', null, 'Computer Science', '计算机科学', h(1500)),
    n('cs.prog', 'cs', 'Programming', '编程', h(500)),
    n('cs.algo', 'cs', 'Algorithms', '算法', h(400)),
    n('cs.sys', 'cs', 'Systems and GPU', '系统与 GPU', h(300)),
    n('cs.swe', 'cs', 'Software engineering', '软件工程', h(300)),
    n('ml', null, 'Machine learning', '机器学习', h(2000)),
    n('projects', null, 'Applied projects', '应用项目', h(2500)),
    n('research', null, 'Research reading and reproduction', '论文阅读与复现', h(1000)),
    n('mlops', null, 'Data and MLOps', '数据与 MLOps', h(700)),
    n('domain', null, 'Domain specialty', '细分领域', h(800)),
    n('teaching', null, 'Communication and teaching', '交流与教学', h(500))
  ]
}
