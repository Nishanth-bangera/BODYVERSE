import { AlertTriangle, ArrowDown, ArrowUpRight, Brain, Dna, Heart, Moon, RotateCcw, Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { BodySVG } from './components/Body/BodySVG'
import { SystemDetail } from './components/Body/SystemDetail'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { LifestyleInputPanel } from './components/InputPanel/LifestyleInputPanel'
import { CauseEffectGraph } from './components/Graph/CauseEffectGraph'
import { InsightCards } from './components/Insights/InsightCards'
import { TimeMachine } from './components/Time/TimeMachine'
import { WhatIf } from './components/Time/WhatIf'
import { TimelineChartLoader } from './components/Time/TimelineChartLoader'
import { useBodyStore } from './store/useBodyStore'
import { PersonalProfile } from './pages/Profile/PersonalProfile.tsx'
import { ActivityPage } from './pages/Activity/ActivityPage.tsx'
import { NutritionPage } from './pages/Nutrition/NutritionPage.tsx'
import { HabitsPage } from './pages/Habits/HabitsPage.tsx'
import { MentorChat } from './components/Mentor/MentorChat.tsx'

const BodyScene = lazy(() => import('./components/Body3D/BodyScene'))

function BodySceneGate({ scores, selectedSystem, state, onSelect, previewLabel }: {
  scores: ReturnType<typeof useBodyStore.getState>['result']['scores']
  selectedSystem: ReturnType<typeof useBodyStore.getState>['selectedSystem']
  state: ReturnType<typeof useBodyStore.getState>['result']['state']
  onSelect: (id: ReturnType<typeof useBodyStore.getState>['selectedSystem']) => void
  previewLabel?: string | null
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [nearViewport, setNearViewport] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (!('IntersectionObserver' in window)) { setNearViewport(true); return }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNearViewport(true); observer.disconnect() }
    }, { rootMargin: '240px 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return <div ref={ref} className="body3d-gate">
    {nearViewport
      ? <Suspense fallback={<BodySVG scores={scores} selectedSystem={selectedSystem} onSelect={onSelect} />}>
          <BodyScene scores={scores} selectedSystem={selectedSystem} state={state} previewLabel={previewLabel} onSelect={onSelect} />
        </Suspense>
      : <BodySVG scores={scores} selectedSystem={selectedSystem} onSelect={onSelect} />}
  </div>
}

const systems = [
  { name: 'Neural', icon: Brain, color: 'violet' },
  { name: 'Cardio', icon: Heart, color: 'rose' },
  { name: 'Whole body', icon: Dna, color: 'cyan' },
]

const normalizeRoute = (pathname: string) => {
  const normalized = pathname.replace(/\/+$/, '')
  return normalized || '/'
}

function App() {
  const [route, setRoute] = useState(() => normalizeRoute(window.location.pathname))
  useEffect(() => { const sync = () => setRoute(normalizeRoute(window.location.pathname)); window.addEventListener('popstate', sync); return () => window.removeEventListener('popstate', sync) }, [])
  const result = useBodyStore((state) => state.result)
  const visualizationPreview = useBodyStore((state) => state.visualizationPreview)
  const visualizationLabel = useBodyStore((state) => state.visualizationLabel)
  const selectedSystem = useBodyStore((state) => state.selectedSystem)
  const profileName = useBodyStore((state) => state.profileName)
  const simulationError = useBodyStore((state) => state.simulationError)
  const selectSystem = useBodyStore((state) => state.selectSystem)
  const resetInputs = useBodyStore((state) => state.resetInputs)
  const bodyResult = visualizationPreview ?? result
  const selectedScore = selectedSystem ? bodyResult.scores.find(({ id }) => id === selectedSystem) : undefined

  const navigateToSection = (sectionId: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    const section = document.getElementById(sectionId)
    if (!section) return

    section.scrollIntoView({ behavior: 'smooth', block: sectionId === 'top' ? 'start' : 'center' })
    section.focus({ preventScroll: true })
    window.history.replaceState(null, '', `#${sectionId}`)
  }
  const navigate = (path: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    const normalizedPath = normalizeRoute(path)
    window.history.pushState(null, '', normalizedPath)
    setRoute(normalizedPath)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const clearData = () => { if (window.confirm('Clear saved profile, activity, food diary, habits, and targets from this browser?')) useBodyStore.getState().clearUserData() }
  const page = route === '/profile' ? <PersonalProfile /> : route === '/activity' ? <ActivityPage /> : route === '/nutrition' ? <NutritionPage /> : route === '/habits' ? <HabitsPage /> : route === '/time-machine' ? <section className="app-page"><header className="page-heading"><span className="dashboard-kicker">BODYVERSE / SIMULATION</span><h1>Time Machine</h1><p>Explore a repeated-input projection and compare a what-if scenario.</p></header><div className="time-tools-grid"><TimeMachine /><WhatIf /></div><TimelineChartLoader /></section> : null

  return (
    <main className="page-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <a className="brand" href="/" onClick={navigate('/')} aria-label="BODYVERSE home">
          <span className="brand-mark"><Dna size={19} /></span>
          <span>BODY<span className="brand-accent">VERSE</span></span>
        </a>
        <div className="header-note"><span className="live-dot" /> A NEW WAY TO KNOW YOURSELF</div>
        <a className="top-link" href={route === '/' ? '#dashboard' : '/'} onClick={route === '/' ? navigateToSection('dashboard') : navigate('/')}>Explore the experience <ArrowUpRight size={15} /></a>
      </header>

      <nav className="app-nav" aria-label="Main navigation">{[['Overview','/'],['Personal Profile','/profile'],['Physical Activity','/activity'],['Food & Nutrition','/nutrition'],['Lifestyle Habits','/habits'],['Time Machine','/time-machine']].map(([name,path])=><a key={path} href={path} aria-current={route===path?'page':undefined} onClick={navigate(path)}>{name}</a>)}<button type="button" onClick={clearData}>Clear Data</button></nav>

      {page ? <><ErrorBoundary key={route} title="This BODYVERSE page could not render" message="Retry the page. Your saved data remains in this browser." resetLabel="Retry">{page}</ErrorBoundary><footer className="footer"><span>BODYVERSE <i>© 2026</i></span><span className="wellness-note">A wellness simulation for learning and reflection — not medical advice.</span><span className="footer-mark">BUILT AROUND YOU ✳</span></footer></> : <>

      <section className="hero" id="top">
        <motion.div className="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
          <div className="eyebrow"><Sparkles size={14} /> YOUR LIFE, IN A NEW LIGHT</div>
          <h1>Understand your body.<br /><span>Transform your lifestyle.</span></h1>
          <p className="hero-description">Your everyday choices tell a story. BODYVERSE helps you see how they connect to the systems that make you, you.</p>
          <a className="primary-button" href="#dashboard" onClick={navigateToSection('dashboard')}>Explore your body <ArrowUpRight size={17} /></a>
          <div className="hero-caption"><span className="caption-line" /> A personal view of your body's interconnected systems</div>
        </motion.div>

        <motion.div className="preview-card" id="preview" tabIndex={-1} aria-label="BODYVERSE digital twin preview" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.12 }}>
          <div className="preview-topline"><span>BODYVERSE / 001</span><span className="preview-status"><i /> DIGITAL TWIN PREVIEW</span></div>
          <div className="body-stage">
            <div className="orbit orbit-a" /><div className="orbit orbit-b" />
            <div className="stage-grid" />
            <svg className="human-figure" viewBox="0 0 220 390" role="img" aria-label="Abstract human outline preview">
              <defs>
                <linearGradient id="silhouette" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a5a2ff" /><stop offset=".52" stopColor="#67d8ed" /><stop offset="1" stopColor="#9a73ff" /></linearGradient>
                <filter id="glow"><feGaussianBlur stdDeviation="5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
              </defs>
              <g fill="none" stroke="url(#silhouette)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" filter="url(#glow)" opacity=".9">
                <circle cx="110" cy="42" r="25" fill="#9288ff" fillOpacity=".1" />
                <path d="M93 71 Q110 78 127 71 L138 89 Q151 97 158 119 L168 171 Q170 181 162 184 Q155 186 151 177 L140 136 L143 194 Q144 204 137 214 L130 244 L137 319 Q138 332 129 333 Q120 334 118 322 L108 265 L99 322 Q97 334 88 333 Q79 332 81 319 L88 244 L81 214 Q75 204 77 194 L80 136 L68 177 Q65 186 58 184 Q50 181 52 171 L63 119 Q69 97 82 89 Z" fill="#8a8afd" fillOpacity=".055" />
                <path d="M110 73 L110 226 M86 117 Q110 128 134 117 M84 141 Q110 151 136 141 M88 191 Q110 198 132 191 M90 224 Q110 232 130 224" opacity=".62" />
                <path d="M90 105 Q78 120 89 143 Q97 153 107 143 L107 112 Q101 102 90 105Z" fill="#867cff" fillOpacity=".12" />
                <path d="M130 105 Q142 120 131 143 Q123 153 113 143 L113 112 Q119 102 130 105Z" fill="#64d9ee" fillOpacity=".1" />
                <path d="M108 154 C94 143 89 161 110 177 C131 161 126 143 112 154 L110 157Z" fill="#ff668f" fillOpacity=".5" stroke="#ff88aa" />
                <path d="M92 242 L89 315 M128 242 L131 315" opacity=".6" />
              </g>
              <circle cx="110" cy="42" r="4" fill="#b5a5ff"><animate attributeName="opacity" values=".4;1;.4" dur="2.5s" repeatCount="indefinite" /></circle>
              <circle cx="110" cy="162" r="4" fill="#ff8da9"><animate attributeName="r" values="3;6;3" dur="1.8s" repeatCount="indefinite" /></circle>
            </svg>
            <div className="system-tag tag-brain"><span className="tag-dot violet" /> Neural <small>—</small></div>
            <div className="system-tag tag-heart"><span className="tag-dot rose" /> Cardio <small>—</small></div>
            <div className="system-tag tag-body"><span className="tag-dot cyan" /> Connected systems</div>
            <div className="stage-note"><Moon size={13} /> Every choice leaves a trace</div>
          </div>
          <div className="preview-footer"><span>THE DIGITAL TWIN</span><span>COMING INTO FOCUS <ArrowDown size={13} /></span></div>
        </motion.div>
      </section>

      <section className="signal-strip" aria-label="What BODYVERSE explores">
        <div className="strip-intro"><span>ONE BODY. MANY CONNECTIONS.</span><p>See the bigger picture behind the everyday.</p></div>
        {systems.map(({ name, icon: Icon, color }, index) => (
          <div className="system-pill" key={name}>
            <span className={`pill-icon ${color}`}><Icon size={16} /></span>
            <span className="pill-index">0{index + 1}</span>
            {name}
          </div>
        ))}
      </section>

      <section className="dashboard-section" id="dashboard" tabIndex={-1} aria-label="Interactive BODYVERSE digital twin">
        <div className="dashboard-titlebar">
          <div><span className="dashboard-kicker">YOUR PERSONAL BODY MODEL</span><h2>Digital Twin <span> / </span> Overview</h2></div>
          <div className="persona-badge"><span className="persona-avatar">BV</span><span><strong>Active profile</strong><small>{profileName}</small></span><i /></div>
        </div>

        {simulationError && (
          <div className="simulation-error-banner" role="alert">
            <AlertTriangle size={16} />
            <span>{simulationError}</span>
            <button type="button" onClick={resetInputs}><RotateCcw size={13} /> Reset Inputs</button>
          </div>
        )}

        <ErrorBoundary
          title="Digital Twin dashboard could not render"
          message="An unexpected error interrupted the simulation view. Reset inputs to restore the dashboard."
          resetLabel="Reset simulation"
          onReset={resetInputs}
        >
          <div className="dashboard-grid">
            <LifestyleInputPanel />
            <BodySceneGate scores={bodyResult.scores} selectedSystem={selectedSystem} state={bodyResult.state} previewLabel={visualizationLabel} onSelect={selectSystem} />
            <SystemDetail systemId={selectedSystem ?? 'neural'} score={selectedScore} input={result.input} />
          </div>
          <CauseEffectGraph input={result.input} state={bodyResult.state} score={selectedScore} />
          <InsightCards />
          <div className="time-tools-grid"><TimeMachine /><WhatIf /></div>
          <TimelineChartLoader />
        </ErrorBoundary>

        <p className="dashboard-disclaimer">BODYVERSE uses simplified rules for education and reflection. Scores are illustrative, not medical measurements or advice.</p>
      </section>

      <footer className="footer">
        <span>BODYVERSE <i>© 2026</i></span>
        <span className="wellness-note">A wellness simulation for learning and reflection — not medical advice.</span>
        <span className="footer-mark">BUILT AROUND YOU <span>✳</span></span>
      </footer>
      </>}
      <MentorChat />
    </main>
  )
}

export default App
