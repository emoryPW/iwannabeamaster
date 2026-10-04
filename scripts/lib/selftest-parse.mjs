// Parses `SELFTEST {json}` lines (schema: T00a) and asserts the rules.
const REQUIRED = ['versions', 'fsync', 'steamworks.js:load', 'steamworks.js:init']

/** @returns {{ lines: Array<Record<string, unknown>>, problems: string[] }} */
export function parseSelftest(output) {
  const lines = []
  const problems = []
  for (const raw of output.split(/\r?\n/)) {
    if (!raw.startsWith('SELFTEST ')) continue
    try {
      const obj = JSON.parse(raw.slice('SELFTEST '.length))
      if (typeof obj?.name !== 'string' || typeof obj?.ok !== 'boolean') {
        problems.push(`line lacks name/ok: ${raw}`)
      } else lines.push(obj)
    } catch {
      problems.push(`line is not JSON: ${raw}`)
    }
  }
  const names = lines.map((l) => l.name)
  for (const name of REQUIRED) if (!names.includes(name)) problems.push(`missing check ${name}`)
  const last = lines.at(-1)
  if (!last || last.name !== 'done') problems.push('last line is not "done"')
  else if (last.ok !== true) problems.push('done is not ok')
  if (names.filter((n) => n === 'done').length > 1) problems.push('more than one "done" line')
  for (const l of lines) if (l.ok !== true) problems.push(`check failed: ${JSON.stringify(l)}`)
  const init = lines.find((l) => l.name === 'steamworks.js:init')
  if (init && (init.graceful !== true || typeof init.initialized !== 'boolean')) {
    problems.push('steamworks.js:init must report graceful:true and boolean initialized')
  }
  return { lines, problems }
}
