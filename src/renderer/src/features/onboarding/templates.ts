// Pure helpers of the onboarding wizard: the typed name, template suggestions and the tree preview.
import { TEMPLATES } from '@shared/templates'
import type { Lang, Template } from '@shared/types'

/** Strips one trailing "master" (own word) or 大师 from what the player typed; never strips to nothing. */
export function stripMasterSuffix(input: string): string {
  const text = input.trim()
  const stripped = text.replace(/(?:\s+master|大师)\s*$/i, '').trim()
  return stripped.length > 0 ? stripped : text
}

const KEYWORDS: readonly { id: string; words: RegExp }[] = [
  {
    id: 'ai',
    words:
      /(\bai\b|\bml\b|artificial intelligence|machine learning|deep learning|人工智能|机器学习|深度学习)/i
  },
  {
    id: 'software',
    words:
      /(software|coding|programming|\brust\b|python|javascript|typescript|\bcode\b|编程|软件|代码)/i
  },
  {
    id: 'language',
    words: /(language|english|japanese|spanish|french|german|korean|chinese|mandarin|语|日文|英文)/i
  },
  {
    id: 'music',
    words: /(music|guitar|piano|violin|drum|cello|singing|bass|乐器|音乐|吉他|钢琴|小提琴|鼓)/i
  },
  {
    id: 'drawing',
    words: /(draw|paint|sketch|watercolou?r|illustrat|绘画|画|素描|水彩)/i
  }
]

/** The template a typed name suggests (AI, 人工智能 and 机器学习 select the AI template), or null. */
export function suggestTemplate(name: string): string | null {
  const text = name.trim()
  if (text === '') return null
  return KEYWORDS.find((k) => k.words.test(text))?.id ?? null
}

export interface PreviewRow {
  key: string
  title: string
  targetMin: number
  subgoals: number
}

export interface TemplatePreview {
  rootTitle: string
  rootTargetMin: number
  rows: PreviewRow[]
}

/** Root (10,000 h) and the top-level branches of a template; the rest of the tree is one count per branch. */
export function previewOf(template: Template, lang: Lang, rootTitle: string): TemplatePreview {
  const children = new Map<string, number>()
  for (const n of template.nodes) {
    if (n.parentKey !== null) children.set(n.parentKey, (children.get(n.parentKey) ?? 0) + 1)
  }
  return {
    rootTitle,
    rootTargetMin: 600_000,
    rows: template.nodes
      .filter((n) => n.parentKey === null)
      .map((n) => ({
        key: n.key,
        title: n.title[lang],
        targetMin: n.targetMin,
        subgoals: children.get(n.key) ?? 0
      }))
  }
}

export const TEMPLATE_IDS: readonly string[] = TEMPLATES.map((t) => t.id)
