// Each login has already been validated against the submitting GitHub account.
// Resolve public display names at deploy time, never during a visitor's request.
export async function githubNames(logins, token) {
  const names = new Map()
  for (let i = 0; i < logins.length; i += 50) {
    const batch = logins.slice(i, i + 50)
    const fields = batch.map((login, j) => `p${j}: repositoryOwner(login: ${JSON.stringify(login)}) {
      login ... on User { name } ... on Organization { name }
    }`)
    let response
    try {
      response = await fetch('https://api.github.com/graphql', {
        method: 'POST', signal: AbortSignal.timeout(5000),
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'survey28-web' },
        body: JSON.stringify({ query: `{ ${fields.join('\n')} }` })
      })
    } catch (error) {
      if (!(error instanceof TypeError) && error.name !== 'TimeoutError') throw error
      console.warn(`GitHub names unavailable (${error.message}); showing logins.`)
      break
    }
    if (!response.ok) {
      console.warn(`GitHub returned ${response.status}; showing logins.`)
      break
    }
    const { data, errors } = await response.json()
    if (!data) {
      console.warn(`GitHub names unavailable: ${errors[0].message}`)
      break
    }
    for (const owner of Object.values(data)) {
      if (owner?.name?.trim()) names.set(owner.login.toLowerCase(), owner.name.trim())
    }
  }
  return names
}
