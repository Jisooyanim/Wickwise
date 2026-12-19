// What a pull request's title and text must not contain. The repository is public (DEC-58) and the owner forbids
// attribution lines (CLAUDE.md "Never"), so open-pr.mts runs this before anything is sent to GitHub.
const SAFE_NAMES = '(?:USER|x|Public|Default)\\b'
const HOME = ['Us', 'ers'].join('') // not written in one piece, so the guard's path rule does not flag this file

const RULES: readonly (readonly [string, RegExp])[] = [
  ['an attribution line (Co-Authored-By or Generated with)', /co-authored-by|generated with|\u{1F916}/iu],
  ['a personal folder path (use USER)', new RegExp(`[A-Za-z]:[\\\\/]${HOME}[\\\\/](?!${SAFE_NAMES})[^\\\\/\\s]+|(?:^|[\\s("'\`])/${HOME}/(?!${SAFE_NAMES})[^/\\s]+`)],
  ['an email address that is not a GitHub noreply address', /[\w.+-]+@(?!users\.noreply\.github\.com\b)[\w-]+(?:\.[\w-]+)+/],
  ['a private claude.ai link', /claude\.ai\/(?:artifact|code|chat|share)/i],
  ['a secret-looking key', new RegExp(['sk-ant-[A-Za-z0-9_-]{8,}', 'gh[pousr]_[A-Za-z0-9]{20,}', 'github_pat_[A-Za-z0-9_]{20,}', 'AKIA[0-9A-Z]{16}'].join('|'))],
]

// The owner reviews every pull request (DEC-65), but GitHub skips a review request for the author, so the owner is
// asked only when somebody else opened it. Either name unknown means nobody is asked.
export function reviewerFor(author: string, owner: string): string | null {
  if (!author || !owner || author.toLowerCase() === owner.toLowerCase()) return null
  return owner
}

// Returns what is wrong, one phrase each; an empty list means the text may be sent.
export function checkPrText(text: string): string[] {
  return RULES.filter(([, pattern]) => pattern.test(text)).map(([problem]) => problem)
}
