import { dataCategories, findingTopicLabels, topicSlug } from '../survey28/lib/records.mjs'

export const origin = 'https://survey28.org'
export const contributorPath = login => `/contributors/${login.toLowerCase()}`
export const avatarURL = (login, size) => `https://avatars.githubusercontent.com/${login}?s=${size * 2}`
export const bylinePath = (entry, login) => entry.published || entry.illustrative
  ? contributorPath(login) : `https://github.com/${login}`
export const followupId = id => `followup-${id}`
export const recordPath = ({ parent, id }) => parent ? `/${parent}#${followupId(id)}` : `/${id}`

const plates = Object.freeze({
  Minerals: '/plates/minerals.webp',
  Water: '/plates/water.webp',
  Energy: '/plates/energy.webp',
  Secondary: '/plates/secondary.webp',
  Methods: '/plates/methods.webp',
  Targets: '/plates/minerals.webp',
  Core: '/plates/minerals.webp',
  Geophysics: '/plates/methods.webp',
  Geochemistry: '/plates/minerals.webp',
  Imagery: '/plates/methods.webp',
  Other: '/plates/secondary.webp',
})
export const platePath = category => Object.hasOwn(plates, category) ? plates[category] : plates.Methods
export const coverImage = finding => finding.image ?? platePath(finding.category)

function topics(root, names, title) {
  const routes = { All: { path: root, title } }
  for (const name of names) {
    routes[name] = {
      path: root === '/' ? `/${topicSlug(name)}` : `${root}/${topicSlug(name)}`,
      title: root === '/' ? name : `${name} data sources`
    }
  }
  return routes
}

export const findingTopics = topics('/', findingTopicLabels, 'An open index for natural resource discoveries')
export const dataTopics = topics('/data', dataCategories, 'Data sources')
