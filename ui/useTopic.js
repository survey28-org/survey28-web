import { useEffect, useState } from 'react'
import { origin } from '../routes.mjs'

// Each destination is also a static page. In-page navigation keeps the search,
// sort, focus and scroll position intact while moving between topics.
export function useTopic(routes, initial) {
  const [topic, setTopic] = useState(initial)
  useEffect(() => {
    function restore() {
      const name = Object.keys(routes).find(key => routes[key].path === location.pathname)
      setTopic(name ?? initial)
    }
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [routes, initial])

  useEffect(() => {
    const { path, title } = routes[topic]
    document.title = `${title} · Survey 28`
    document.querySelector('link[rel="canonical"]').href = origin + path
    document.querySelector('meta[property="og:url"]').content = origin + path
    document.querySelector('meta[property="og:title"]').content = title
    document.querySelector('meta[name="twitter:title"]').content = title
  }, [routes, topic])

  return [topic, name => {
    if (name === topic) return
    history.pushState(null, '', routes[name].path)
    setTopic(name)
  }]
}
