// Badge subjects (ukiyoe): the central picture of each of the six practice badges, chosen by the badge's emblem icon, so
// the six badges never repeat one object. Ukiyo-e: a washi roundel with sumi lines and a vermilion accent, like a seal impression.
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
    id: 'calendar',
    line: 'M-14 -13h28v28h-28zM-7 -18v7M7 -18v7M-8 -1h4M-2 -1h4M4 -1h4M-8 5h4M-2 5h4M4 5h4M-8 11h4M-2 11h4',
    accent: 'M-14 -13h28v7h-28z'
  },
  'glyph.sun': {
    id: 'sun',
    line: 'M-18 14h36M-9 8a9 9 0 0 1 18 0M0 -8v-6M-12 -4l-4-4M12 -4l4-4M-16 2h-4M16 2h4M-10 18h20',
    accent: 'M-9 8a9 9 0 0 1 18 0z'
  },
  'glyph.hourglass': {
    id: 'hourglass',
    line: 'M-11 -17h22M-11 17h22M-8 -17Q-8 -3 0 0Q8 -3 8 -17M-8 17Q-8 3 0 0Q8 3 8 17',
    accent: 'M-4 14h8l-4-6z'
  },
  'ui.check': {
    id: 'checks',
    line: 'M-12 -17h24v34h-24zM-8 -9l2.5 2.5 4.5-5M2 -8h6M-8 1l2.5 2.5 4.5-5M2 2h6M-8 11l2.5 2.5 4.5-5M2 12h6',
    accent: ''
  },
  'nav.benchmarks': {
    id: 'flag',
    line: 'M-12 -19v38M-12 -17h27l-7 9 7 9h-27M-6 -11h12M-6 -5h9',
    accent: 'M-12 -17h27l-7 9 7 9h-27z'
  },
  'nav.achievements': {
    id: 'cup',
    line: 'M-9 -17h18v11a9 9 0 0 1-18 0zM-9 -13h-6a5 5 0 0 0 5 8M9 -13h6a5 5 0 0 1-5 8M0 4v8M-7 17h14M-5 12h10',
    accent: 'M-9 -17h18v5h-18z'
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
    <g className="uk-badge-subject" data-subject={s.id} transform="translate(50 50)">
      <circle r="25" fill="#FCF6EA" stroke="#B48A4E" strokeWidth="1.6" />
      <circle r="22" fill="none" stroke="#242B34" strokeWidth=".6" opacity=".35" />
      {s.accent && <path d={s.accent} fill="#AB3F32" opacity=".78" />}
      <path
        d={s.line}
        fill="none"
        stroke="#242B34"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}
