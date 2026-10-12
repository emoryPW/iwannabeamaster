// Badge subjects (danqing): the central picture of each of the six practice badges, chosen by the badge's emblem icon, so
// the six badges never repeat one object. Danqing: a paper inlay with green-black ink lines and a cinnabar accent: bamboo slips, a sundial, a water clock, a scroll, a command pennant and a ding.
// The material (rim, face, finish) still shows its tier around the plate; only the subject changes. Static, decorative, no text.

interface Subject {
  /** Short name of the drawing (the tests tell the six apart by it). */
  id: string
  line: string
  accent: string
}

/** The six badge subjects by emblem icon name. */
const SUBJECTS: Record<string, Subject> = {
  'glyph.calendar': {
    id: 'slips',
    line: 'M-12 -16v32M-6 -16v32M0 -16v32M6 -16v32M12 -16v32M-15 -6h30M-15 7h30',
    accent: ''
  },
  'glyph.sun': {
    id: 'gnomon',
    line: 'M-15 9a15 5.5 0 1 0 30 0a15 5.5 0 1 0-30 0M-9 9a9 3 0 1 0 18 0a9 3 0 1 0-18 0M0 9L7 -17M-4 -3L7 -17',
    accent: ''
  },
  'glyph.hourglass': {
    id: 'clepsydra',
    line: 'M-11 -17h22v9h-22zM-8 -4h16v9h-16zM-5 9h10v8h-10zM0 -8v4M0 5v4M-4 -17v-3M4 -17v-3',
    accent: 'M-8 -4h16v9h-16z'
  },
  'ui.check': {
    id: 'scroll',
    line: 'M-12 -17h24M-12 17h24M-9 -17v34M9 -17v34M-4 -9h8M-4 -3h8M-4 3h8M-4 9h5',
    accent: ''
  },
  'nav.benchmarks': {
    id: 'pennant',
    line: 'M-10 -19v38M-10 -17L16 -8L-10 3M-14 19h8M-4 -1v9M-7 8h6',
    accent: 'M-10 -17L16 -8L-10 3z'
  },
  'nav.achievements': {
    id: 'ding',
    line: 'M-14 -8h28M-12 -8v8a12 10 0 0 0 24 0v-8M-10 -8v-9M10 -8v-9M-7 10v8M7 10v8M0 -4v6',
    accent: ''
  }
}

/** The subject id of a badge emblem, or null for an unknown emblem (the material alone draws). */
export function badgeSubjectId(emblem: string | undefined): string | null {
  return (emblem !== undefined && SUBJECTS[emblem]?.id) || null
}

/** The plate and drawing for one badge, centred at (50 50) of the 100 x 100 material box; null when there is no subject. */
export function BadgeSubject({ emblem }: { emblem: string | undefined }): React.JSX.Element | null {
  const s = emblem === undefined ? undefined : SUBJECTS[emblem]
  if (!s) return null
  return (
    <g className="dq-badge-subject" data-subject={s.id} transform="translate(50 50)">
      <rect
        x="-24"
        y="-24"
        width="48"
        height="48"
        rx="5"
        fill="#F6ECD6"
        stroke="#AF8848"
        strokeWidth="1.6"
      />
      <rect
        x="-21"
        y="-21"
        width="42"
        height="42"
        rx="3"
        fill="none"
        stroke="#283932"
        strokeWidth=".6"
        opacity=".35"
      />
      {s.accent && <path d={s.accent} fill="#A43D34" opacity=".78" />}
      <path
        d={s.line}
        fill="none"
        stroke="#283932"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}
