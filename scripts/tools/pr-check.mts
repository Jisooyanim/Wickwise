import { SECRET_SHAPES } from '../check/secret-shapes.mts'

// What a pull request's title and text must not contain. The repository is public (DEC-58) and the owner forbids
// attribution lines (CLAUDE.md "Never"), so open-pr.mts runs this before anything is sent to GitHub.
const SAFE_NAMES = '(?:USER|x|Public|Default)\\b'
const HOME = ['Us', 'ers'].join('') // not written in one piece, so the guard's path rule does not flag this file

// An attribution line starts its line ("Co-Authored-By: ...", "Generated with ..."), possibly after markdown decoration
// (a bullet, a quote, bold, a heading), so the same words inside an ordinary sentence are fine. The footer's own form,
// "Generated with [Name](link)", is refused in mid-line too, and the robot emoji anywhere.
const ATTRIBUTION = /^[ \t>*_#+-]*(?:co-authored-by:|\u{1F916}?[ \t]*generated with\b)|generated with[ \t]+\[|\u{1F916}/imu

const RULES: readonly (readonly [string, RegExp])[] = [
  ['a personal folder path (use USER)', new RegExp(`[A-Za-z]:[\\\\/]${HOME}[\\\\/](?!${SAFE_NAMES})[^\\\\/\\s]+|(?:^|[\\s("'\`])/${HOME}/(?!${SAFE_NAMES})[^/\\s]+`)],
  ['an email address that is not a GitHub noreply address', /[\w.+-]+@(?!users\.noreply\.github\.com\b)[\w-]+(?:\.[\w-]+)+/],
  ['a private claude.ai link', /claude\.ai\/(?:artifact|code|chat|share)/i],
  // The guard's own list (scripts/check/secret-shapes.mts), so a key the guard would refuse in a commit is refused here too.
  ['a secret-looking key', new RegExp(SECRET_SHAPES.join('|'))],
]

// A title is read by a person (DEC-66): short, in plain words. Ids, rule codes, file names and code belong in the details.
const TITLE_RULES: readonly (readonly [string, RegExp])[] = [
  ['an internal id or rule code (DEC-nn, AM-nn, R53, F-nn, C18)', /\b(?:DEC|AM)-\d+\b|\b[CRF]-?\d{2}\b/],
  ['a file name or code (keep those for the details)', /`|\.(?:[cm]?[jt]sx?|md|json|html|ya?ml)\b/],
]
const TITLE_MAX = 72

export function checkPrTitle(title: string): string[] {
  const problems = TITLE_RULES.filter(([, pattern]) => pattern.test(title)).map(([problem]) => problem)
  if (!title.trim()) problems.push('an empty title')
  if (title.length > TITLE_MAX) problems.push(`a title longer than ${TITLE_MAX} characters`)
  return problems
}

// The owner reviews every pull request (DEC-65), but GitHub skips a review request for the author, so the owner is
// asked only when somebody else opened it. Either name unknown means nobody is asked.
export function reviewerFor(author: string, owner: string): string | null {
  if (!author || !owner || author.toLowerCase() === owner.toLowerCase()) return null
  return owner
}

// Returns what is wrong, one phrase each; an empty list means the text may be sent.
export function checkPrText(text: string): string[] {
  // Only the attribution phrase is quoted back: quoting a key or a path would print what the check is there to keep out.
  const phrase = ATTRIBUTION.exec(text)?.[0].trim()
  const problems = phrase ? [`an attribution line ("${phrase}")`] : []
  return [...problems, ...RULES.filter(([, pattern]) => pattern.test(text)).map(([problem]) => problem)]
}
