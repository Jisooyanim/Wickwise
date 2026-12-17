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
        Educational simulator only. It reads public market data, never connects to a brokerage or exchange account,
        places no real orders and gives no financial advice.
      </p>
    </main>
  )
}
