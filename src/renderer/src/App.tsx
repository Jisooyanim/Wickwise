import { useEffect, useState } from 'react'

export function App() {
  const [version, setVersion] = useState('')

  useEffect(() => {
    void window.wickwise.getVersion().then((reply) => setVersion(reply.version))
  }, [])

  return (
    <main>
      <h1>Wickwise</h1>
      <p data-testid="version">{version && `Version ${version}`}</p>
      <p className="disclaimer">
        Educational simulator only. No real money, no brokerage or exchange account, no real orders and no financial
        advice.
      </p>
    </main>
  )
}
