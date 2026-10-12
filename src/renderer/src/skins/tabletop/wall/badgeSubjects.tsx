// Badge subjects (tabletop): the central picture of each of the six practice badges, chosen by the badge's emblem icon, so
// the six badges never repeat one object. Tabletop: an engraved parchment roundel in sepia, with a compass rose, a heraldic shield and a chalice.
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
    id: 'rose',
    line: 'M0 -18L4 -4L18 0L4 4L0 18L-4 4L-18 0L-4 -4zM0 -12a12 12 0 1 0 .1 0M0 -2a2 2 0 1 0 .1 0',
    accent: 'M0 -18L4 -4L-4 -4z'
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
    id: 'shield',
    line: 'M-12 -16h24v14q0 12-12 18q-12-6-12-18zM0 -16v34M-12 -3h24',
    accent: 'M0 -16h12v14q0 6-3 10l-9-8z'
  },
  'nav.achievements': {
    id: 'chalice',
    line: 'M-10 -16h20q0 15-10 17q-10-2-10-17zM0 1v11M-8 17h16M-5 12h10M-10 -9h20',
    accent: 'M-10 -16h20q0 6-2 10h-16q-2-4-2-10z'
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
    <g className="tt-badge-subject" data-subject={s.id} transform="translate(50 50)">
      <circle r="25" fill="#EADFC4" stroke="#6F5A3C" strokeWidth="1.6" />
      <circle r="22" fill="none" stroke="#2b1e16" strokeWidth=".6" opacity=".35" />
      {s.accent && <path d={s.accent} fill="#8A3B2A" opacity=".78" />}
      <path
        d={s.line}
        fill="none"
        stroke="#2b1e16"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}
