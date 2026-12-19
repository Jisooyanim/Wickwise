// The shapes of secret keys, as regular-expression sources. One list (DEC-58): the guard's rule C05 reads it for committed
// files, and the pull request command (scripts/tools/pr-check.mts) reads it for text that is never committed.
export const SECRET_SHAPES: readonly string[] = [
  'sk-ant-[A-Za-z0-9_-]{20,}', 'ANTHROPIC_API_KEY=[A-Za-z0-9_-]',
  // Other vendors (DEC-58): the shapes of GitHub, AWS, Slack, Google, Stripe and OpenAI-style keys, and private-key blocks.
  'gh[pousr]_[A-Za-z0-9]{20,}', 'github_pat_[A-Za-z0-9_]{20,}', 'AKIA[0-9A-Z]{16}', 'xox[baprs]-[A-Za-z0-9-]{10,}',
  'AIza[0-9A-Za-z_-]{30,}', 'sk_live_[A-Za-z0-9]{16,}', '-----BEGIN [A-Z ]*PRIVATE KEY-----', '\\bsk-[A-Za-z0-9]{32,}',
]
