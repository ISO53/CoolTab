import { ref, computed, watch, nextTick } from 'vue'
import { routes, pageUrl } from './routes'

const BASE = import.meta.env.BASE_URL

// Pages fade out and in when they change (App.vue), so the new one is only in
// the document after this many milliseconds.
const PAGE_SWAP_MS = 220

// '/style' -> '/CoolTab/style/'
const pageHref = (path) => BASE + (path === '/' ? '' : `${path.slice(1)}/`)

// Links shared before pages had their own address still say '#/style'.
// Swap in the real address without reloading the page.
function redirectToLegacyLink() {
  const route = routes.find((route) => `#${route.path}` === window.location.hash)
  if (route) window.history.replaceState(null, '', pageHref(route.path))
}

// 'https://…/CoolTab/style/' -> '/style'. Anything unrecognized is the homepage.
function currentRoutePath() {
  const path = window.location.pathname
    .slice(BASE.length - 1)
    .replace(/index\.html$/, '')
    .replace(/\/+$/, '')
  return routes.some((route) => route.path === path) ? path : '/'
}

redirectToLegacyLink()

const currentPath = ref(currentRoutePath())

const currentRoute = computed(
  () => routes.find((route) => route.path === currentPath.value) || routes[0],
)
const currentComponent = computed(() => currentRoute.value.component)

function updateDocumentMeta(route) {
  const set = (selector, attribute, content) => {
    const tag = document.head.querySelector(selector)
    if (tag) tag.setAttribute(attribute, content)
  }

  document.title = route.title
  set('meta[name="description"]', 'content', route.description)
  set('meta[name="robots"]', 'content', route.noindex ? 'noindex, nofollow' : 'index, follow')
  set('link[rel="canonical"]', 'href', pageUrl(route.path))
  set('meta[property="og:url"]', 'content', pageUrl(route.path))
  set('meta[property="og:title"]', 'content', route.title)
  set('meta[property="og:description"]', 'content', route.description)
  set('meta[name="twitter:title"]', 'content', route.title)
  set('meta[name="twitter:description"]', 'content', route.twitterDescription || route.description)
}

watch(currentRoute, updateDocumentMeta, { immediate: true })

// The browser restores the scroll position before the new page has replaced
// the old one, so the position is stored on each history entry and put back
// here once the swap is done.
if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'

window.addEventListener('popstate', () => {
  const nextPath = currentRoutePath()
  if (nextPath === currentPath.value) return
  const scrollY = window.history.state?.scrollY || 0
  currentPath.value = nextPath
  setTimeout(() => window.scrollTo(0, scrollY), PAGE_SWAP_MS)
})

export function useNavigation() {
  const navigate = (path) => {
    if (path !== currentPath.value) {
      // Remember how far down this page the visitor was, for when they come back.
      window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '')
      window.history.pushState({}, '', pageHref(path))
      currentPath.value = path
    }
    nextTick(() => window.scrollTo(0, 0))
  }

  // For SiteLink: a real address in href, so the link works without JavaScript
  // and opens in a new tab as usual. A normal click just swaps the page.
  const link = (path) => ({
    href: pageHref(path),
    onClick: (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()
      navigate(path)
    },
  })

  // For buttons that jump to a section of the homepage, from whichever page.
  const scrollToSection = (sectionId) => {
    const scroll = () => {
      const el = document.getElementById(sectionId)
      if (!el) return

      const nav = document.querySelector('.navbar')
      const navBottom = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0
      const rect = el.getBoundingClientRect()
      const style = window.getComputedStyle(el)
      const padTop = parseFloat(style.paddingTop) || 0
      const padBottom = parseFloat(style.paddingBottom) || 0

      const contentTop = rect.top + window.scrollY + padTop
      const contentHeight = rect.height - padTop - padBottom
      const usableHeight = window.innerHeight - navBottom

      const targetY = contentHeight <= usableHeight
        ? contentTop - navBottom - (usableHeight - contentHeight) / 2
        : contentTop - navBottom - 24

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
      window.scrollTo({
        top: Math.max(0, Math.min(targetY, maxScroll)),
        behavior: 'smooth',
      })
    }
    if (currentPath.value === '/') {
      scroll()
    } else {
      navigate('/')
      setTimeout(scroll, PAGE_SWAP_MS)
    }
  }

  return { currentPath, currentComponent, link, scrollToSection }
}
