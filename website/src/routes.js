// Every page of the site with its address, title and description.
//
// This is the one place to change that wording. navigation.js applies it while
// the visitor moves around the site, and vite.config.js writes it into each
// page's own HTML file when the site is built.
export const SITE_URL = 'https://iso53.github.io/CoolTab/'

export const routes = [
  {
    path: '/',
    component: 'HomePage',
    title: 'CoolTab - Fast & Customizable New Tab Extension with Widgets',
    description:
      'CoolTab is a free, open-source, privacy oriented, ultra-lightweight New Tab extension for Chrome, Chromebooks, Edge, Brave, and Firefox. Customize draggable widgets, clocks, weather, stocks, quick links, and wallpapers with zero tracking.',
    // Shorter line for the X card. Every other page reuses its description there.
    twitterDescription: 'Free, open-source, ultra-fast New Tab extension with draggable widgets',
    faq: true,
  },
  {
    path: '/style',
    component: 'StylePage',
    title: 'Community Styles Gallery — CoolTab New Tab Extension',
    description:
      'Browse and apply community-designed CoolTab layouts, minimal dashboards, and custom new tab themes for Chrome, Chromebook, and Firefox.',
  },
  {
    path: '/benchmarks',
    component: 'BenchmarkPage',
    title: 'Performance Benchmarks — CoolTab vs. Chrome, Brave and Edge',
    description:
      "CoolTab's load time, freezes on open and idle memory, measured against the built-in new tab pages of Chrome, Brave and Edge.",
  },
  {
    path: '/releases',
    component: 'ReleasesPage',
    title: 'Release Notes & Changelog — CoolTab',
    description: 'Explore the latest CoolTab releases, performance improvements, new widgets, and bug fixes.',
  },
  {
    path: '/uninstall',
    component: 'UninstallPage',
    title: 'Uninstall Feedback — CoolTab',
    description: 'Share optional feedback to help improve CoolTab.',
    noindex: true,
  },
  {
    path: '/feedback',
    component: 'FeedbackPage',
    title: 'Share Feedback — CoolTab',
    description: 'Rate your CoolTab experience and help shape upcoming widgets and features.',
    noindex: true,
  },
]

// pageUrl('/style') -> 'https://iso53.github.io/CoolTab/style/'
export function pageUrl(path) {
  return SITE_URL + (path === '/' ? '' : `${path.slice(1)}/`)
}
