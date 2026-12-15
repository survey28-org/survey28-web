import { categories } from '../survey28/lib/records.mjs'

export const origin = 'https://survey28.org'
export const contributorPath = login => `/contributors/${login.toLowerCase()}`
export const bylinePath = entry => entry.published || entry.illustrative
  ? contributorPath(entry.author) : `https://github.com/${entry.author}`
export const followupId = id => `followup-${id}`
export const recordPath = ({ parent, id }) => parent ? `/${parent}#${followupId(id)}` : `/${id}`

function topics(root, prefix, names, title) {
  const routes = { All: { path: root, title } }
  for (const name of names) {
    routes[name] = { path: `${prefix}/${name.toLowerCase()}`, title: root === '/' ? name : `${name} data sources` }
  }
  return routes
}

export const findingTopics = topics('/', '/t', [...categories, 'Follow-ups'], 'An open index for natural resource discoveries')
export const dataTopics = topics('/data', '/data', ['Minerals', 'Water', 'Energy', 'Secondary', 'Imagery'], 'Data sources')
