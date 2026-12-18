// C13: no test may inherit a real API key or address from the shell it was started in.
for (const name of Object.keys(process.env)) {
  if (/^ANTHROPIC_/i.test(name)) delete process.env[name]
}
