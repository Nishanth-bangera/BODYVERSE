import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useBodyStore } from '../../store/useBodyStore.ts'
import { ErrorBoundary } from '../common/ErrorBoundary'

const DeferredChart = lazy(() => import('./TimelineChart').then(({ TimelineChart }) => ({ default: TimelineChart })))

export function TimelineChartLoader() {
  const sectionRef = useRef<HTMLDivElement>(null)
  const [shouldLoad, setShouldLoad] = useState(false)
  const resetInputs = useBodyStore((state) => state.resetInputs)

  useEffect(() => {
    const element = sectionRef.current
    if (!element) return
    if (!('IntersectionObserver' in window)) {
      setShouldLoad(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true)
          observer.disconnect()
        }
      },
      { rootMargin: '320px 0px' },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={sectionRef} className="timeline-loader">
      {shouldLoad ? (
        <ErrorBoundary
          title="Unable to render system timeline"
          message="The trajectory chart encountered an unexpected error. Retry or reset your inputs."
          resetLabel="Reset & retry"
          onReset={resetInputs}
        >
          <Suspense fallback={<div className="chart-loading" role="status">Loading system timeline…</div>}>
            <DeferredChart />
          </Suspense>
        </ErrorBoundary>
      ) : (
        <div className="chart-loading" aria-label="System timeline loads when you scroll to this section">
          System timeline will load here.
        </div>
      )}
    </div>
  )
}
