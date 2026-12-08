import { ref, computed, watch, nextTick } from 'vue'

const currentPath = ref(window.location.hash || '#/')

window.addEventListener('hashchange', () => {
  currentPath.value = window.location.hash
})

const ROUTE_META = {
  HomePage: {
    title: 'CoolTab — Fast, Minimal New Tab Extension for Chrome, Chromebook & Firefox',
    description:
      'CoolTab is a free, open-source, ultra-lightweight New Tab extension for Chrome, Chromebooks, Edge, Brave, and Firefox with draggable widgets, wallpapers, weather, clocks, and stocks.',
    robots: 'index, follow',
  },
  StylePage: {
    title: 'Community Styles Gallery — CoolTab New Tab Extension',
    description:
      'Browse and apply community-designed CoolTab layouts, minimal dashboards, and custom new tab themes for Chrome, Chromebook, and Firefox.',
    robots: 'index, follow',
  },
  BenchmarkPage: {
    title: 'Performance Benchmarks — CoolTab vs. Stock New Tab & Competitors',
    description:
      'See real memory usage, load speed, and performance benchmarks comparing CoolTab against default Chrome new tab and popular dashboard extensions.',
    robots: 'index, follow',
  },
  ReleasesPage: {
    title: 'Release Notes & Changelog — CoolTab',
    description:
      'Explore the latest CoolTab releases, performance improvements, new widgets, and bug fixes.',
    robots: 'index, follow',
  },
  UninstallPage: {
    title: 'Uninstall Feedback — CoolTab',
    description: 'Share optional feedback to help improve CoolTab.',
    robots: 'noindex, nofollow',
  },
}

function updateDocumentMeta(componentName) {
  const meta = ROUTE_META[componentName] || ROUTE_META.HomePage
  document.title = meta.title

  const descEl = document.querySelector('meta[name="description"]')
  if (descEl) descEl.setAttribute('content', meta.description)

  const ogTitle = document.querySelector('meta[property="og:title"]')
  if (ogTitle) ogTitle.setAttribute('content', meta.title)

  const ogDesc = document.querySelector('meta[property="og:description"]')
  if (ogDesc) ogDesc.setAttribute('content', meta.description)

  let robotsEl = document.querySelector('meta[name="robots"]')
  if (!robotsEl) {
    robotsEl = document.createElement('meta')
    robotsEl.setAttribute('name', 'robots')
    document.head.appendChild(robotsEl)
  }
  robotsEl.setAttribute('content', meta.robots)
}

const currentComponent = computed(() => {
  const path = currentPath.value.replace('#', '') || '/'
  if (path === '/style') return 'StylePage'
  if (path === '/benchmarks') return 'BenchmarkPage'
  if (path === '/releases') return 'ReleasesPage'
  if (path === '/uninstall') return 'UninstallPage'
  return 'HomePage'
})

watch(
  currentComponent,
  (name) => {
    updateDocumentMeta(name)
  },
  { immediate: true },
)

export function useNavigation() {
  const navigate = (path) => {
    window.location.hash = path
  }

  const scrollToSection = (sectionId) => {
    const go = () => {
      const el = document.getElementById(sectionId)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    if (currentComponent.value !== 'HomePage') {
      window.location.hash = '#/'
      nextTick(() => setTimeout(go, 220))
    } else {
      go()
    }
  }

  return {
    currentPath,
    navigate,
    scrollToSection,
    currentComponent,
  }
}
