import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import WelcomeModal from './WelcomeModal'
import { ROUTES, NOT_FOUND, canonicalUrl } from './routeMeta'

const BOSS_ROUTE    = '/boss-finder'
const Home          = lazy(() => import('./Home'))
const GuessTheItem  = lazy(() => import('./GuessTheItem'))
const BossFinder    = lazy(() => import('./BossFinder'))
const ColorMatch    = lazy(() => import('./ColorMatch'))
const BossGuide     = lazy(() => import('./BossGuide'))
const PastPuzzles   = lazy(() => import('./PastPuzzles'))
const PrivacyPolicy = lazy(() => import('./PrivacyPolicy'))
const About         = lazy(() => import('./About'))
const NotFound      = lazy(() => import('./NotFound'))

// Keeps the title and canonical right when moving between pages in the app;
// the build writes the same values into each page's HTML.
function PageMeta() {
  const { pathname } = useLocation()
  useEffect(() => {
    const path = pathname.replace(/(.)\/+$/, '$1')
    document.title = (ROUTES[path] ?? NOT_FOUND).title
    if (ROUTES[path]) {
      document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonicalUrl(path))
    }
  }, [pathname])
  return null
}

export function AppRoutes() {
  return (
    <>
      <PageMeta />
      <WelcomeModal />
      <Routes>
        <Route path="/" element={<Suspense fallback={null}><Home /></Suspense>} />
        <Route path="/guess-the-item" element={<Suspense fallback={null}><GuessTheItem /></Suspense>} />
        <Route
          path={BOSS_ROUTE}
          element={<Suspense fallback={null}><BossFinder /></Suspense>}
        />
        <Route path="/color-match" element={<Suspense fallback={null}><ColorMatch /></Suspense>} />
        <Route path="/boss-guide" element={<Suspense fallback={null}><BossGuide /></Suspense>} />
        <Route path="/past-puzzles" element={<Suspense fallback={null}><PastPuzzles /></Suspense>} />
        <Route path="/privacy" element={<Suspense fallback={null}><PrivacyPolicy /></Suspense>} />
        <Route path="/about" element={<Suspense fallback={null}><About /></Suspense>} />
        <Route path="*" element={<Suspense fallback={null}><NotFound /></Suspense>} />
      </Routes>
    </>
  )
}

function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>
}

export default App
