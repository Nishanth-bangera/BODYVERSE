import { AlertCircle, RotateCcw, Sparkles, X } from 'lucide-react'
import { LifestyleSliders } from './LifestyleSliders'
import { useBodyStore } from '../../store/useBodyStore'

export function LifestyleInputPanel() {
  const input = useBodyStore((state) => state.input)
  const profileName = useBodyStore((state) => state.profileName)
  const inputWarning = useBodyStore((state) => state.inputWarning)
  const setInput = useBodyStore((state) => state.setInput)
  const loadDemoPersona = useBodyStore((state) => state.loadDemoPersona)
  const resetInputs = useBodyStore((state) => state.resetInputs)
  const dismissWarning = useBodyStore((state) => state.dismissWarning)

  const isDemoActive = profileName.startsWith('Rahul')

  return (
    <aside className="input-panel" aria-label="Daily lifestyle inputs">
      <div className="input-panel-head">
        <div>
          <span className="dashboard-kicker">YOUR DAILY SIGNALS</span>
          <h2>Lifestyle inputs</h2>
          <p>Adjust a habit to see how the model responds.</p>
        </div>
      </div>
      <div className="profile-actions">
        <button
          type="button"
          className={`demo-button${isDemoActive ? ' is-active' : ''}`}
          onClick={loadDemoPersona}
          aria-pressed={isDemoActive}
        >
          <Sparkles size={14} /> Load Demo Persona
        </button>
        <button
          type="button"
          className="reset-button"
          onClick={resetInputs}
          aria-label="Reset inputs to balanced defaults"
        >
          <RotateCcw size={14} /> Reset Inputs
        </button>
      </div>
      <div className="profile-current" aria-live="polite">
        <span className="profile-indicator" />
        <span>{profileName}</span>
      </div>
      {inputWarning && (
        <div className="inline-notice" role="status">
          <AlertCircle size={14} />
          <span>{inputWarning}</span>
          <button type="button" onClick={dismissWarning} aria-label="Dismiss input notice">
            <X size={13} />
          </button>
        </div>
      )}
      <LifestyleSliders input={input} onChange={setInput} />
    </aside>
  )
}
