import { Activity, AlertTriangle, Bone, Brain, Heart, HeartPulse, Wind } from 'lucide-react'
import type { CSSProperties } from 'react'
import { SYSTEMS } from '../../engine/simulate'
import type { SystemId, SystemScore } from '../../engine/types'
import { AnimatedNumber } from '../common/AnimatedNumber'
import { SystemRegion, scoreColor } from './SystemRegion'

interface BodySVGProps {
  scores: SystemScore[]
  selectedSystem: SystemId | null
  onSelect: (id: SystemId) => void
}

const icons = {
  neural: Brain,
  cardio: HeartPulse,
  resp: Wind,
  muscular: Activity,
  skeletal: Bone,
  digestive: Heart,
}

export function BodySVG({ scores, selectedSystem, onSelect }: BodySVGProps) {
  const scoreById = new Map(scores.map((score) => [score.id, score]))
  const hasScores = scores.length > 0
  const selectedMeta = selectedSystem ? SYSTEMS.find(({ id }) => id === selectedSystem) : undefined
  const selectedScore = selectedSystem ? scoreById.get(selectedSystem) : undefined

  return (
    <div className="twin-visual">
      <div className="twin-heading">
        <div>
          <span className="dashboard-kicker">LIVE MODEL / TODAY</span>
          <h2>Your body, connected.</h2>
        </div>
        <span className="simulation-indicator">
          <i /> {hasScores ? 'SIMULATION ACTIVE' : 'NO ACTIVE DATA'}
        </span>
      </div>
      <div className="twin-canvas">
        <div className="twin-orbit twin-orbit-one" />
        <div className="twin-orbit twin-orbit-two" />
        {!hasScores ? (
          <div className="twin-empty-state" role="status">
            <AlertTriangle size={20} />
            <strong>Digital twin scores unavailable</strong>
            <p>Reset inputs or load the demo persona to restore your live body-system visualization.</p>
          </div>
        ) : (
          <>
            {selectedMeta && selectedScore && (
              <div
                className="twin-active-badge"
                style={{ '--score-color': scoreColor(selectedScore.score) } as CSSProperties}
                aria-hidden="true"
              >
                <span className="twin-active-dot" />
                <span>{selectedMeta.name}</span>
                <strong><AnimatedNumber value={selectedScore.score} />/100</strong>
              </div>
            )}
            <svg
              className="interactive-body"
              viewBox="0 10 300 520"
              role="group"
              aria-label="Interactive digital twin. Select one of six body systems for its score and contributing lifestyle factors."
            >
              <defs>
                <linearGradient id="bodyOutline" x1="0" y1="0" x2="1" y2="1">
                  <stop stopColor="#9086ef" />
                  <stop offset=".55" stopColor="#63d3e5" />
                  <stop offset="1" stopColor="#a68cff" />
                </linearGradient>
                <filter id="bodyGlow" x="-60%" y="-60%" width="220%" height="220%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <g className="silhouette" fill="rgba(91,105,161,.16)" stroke="url(#bodyOutline)" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
                <circle cx="150" cy="57" r="35" />
                <path d="M137 82 L163 82 L169 111 L131 111Z" />
                <path d="M126 96 Q150 108 174 96 L197 111 Q214 123 220 151 L239 224 Q243 239 231 244 Q220 248 214 234 L197 180 L202 255 Q204 274 190 290 L184 329 L201 475 Q203 491 190 493 Q177 494 174 477 L156 352 L139 477 Q136 494 123 493 Q110 491 112 475 L128 329 L122 290 Q108 274 110 255 L114 180 L96 234 Q90 248 79 244 Q67 239 71 224 L90 151 Q96 123 113 111 Z" />
                <path d="M79 236 Q70 232 65 239 L58 252 Q56 257 61 259 Q64 259 67 253 L64 261 Q63 266 68 267 Q72 267 73 261 L73 264 Q75 268 79 265 L86 246Z M221 236 Q230 232 235 239 L242 252 Q244 257 239 259 Q236 259 233 253 L236 261 Q237 266 232 267 Q228 267 227 261 L227 264 Q225 268 221 265 L214 246Z" />
                <path d="M124 477 Q123 493 115 500 Q104 505 98 514 Q96 520 104 522 L132 521 Q140 519 140 510 L141 480Z M176 477 Q177 493 185 500 Q196 505 202 514 Q204 520 196 522 L168 521 Q160 519 160 510 L159 480Z" />
                <path d="M127 329 Q150 340 173 329 M130 330 L124 370 M170 330 L176 370" fill="none" />
              </g>

              <SystemRegion score={scoreById.get('muscular')} name="Muscular" selected={selectedSystem === 'muscular'} onSelect={() => onSelect('muscular')}>
                <g fill="currentColor" stroke="currentColor" strokeWidth="3" opacity=".46">
                  <path d="M107 130 Q91 146 90 176 L78 220 Q76 228 84 230 Q90 230 94 219 L112 180 L122 191 L120 272 Q135 284 149 274 L149 157 Q130 146 107 130Z" />
                  <path d="M193 130 Q209 146 210 176 L222 220 Q224 228 216 230 Q210 230 206 219 L188 180 L178 191 L180 272 Q165 284 151 274 L151 157 Q170 146 193 130Z" />
                  <path d="M126 290 Q150 300 174 290 L169 352 L150 364 L131 352Z" />
                  <path d="M131 359 L145 364 L137 467 Q135 480 126 479 Q119 478 121 464Z M155 364 L169 359 L179 464 Q181 478 174 479 Q165 480 163 467Z" />
                </g>
              </SystemRegion>

              <SystemRegion score={scoreById.get('skeletal')} name="Skeletal" selected={selectedSystem === 'skeletal'} onSelect={() => onSelect('skeletal')}>
                <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" opacity=".76">
                  <path d="M150 103 L150 292 M124 151 L91 226 M176 151 L209 226 M121 274 L150 290 L179 274 M133 347 L126 464 M167 347 L174 464" />
                  <path d="M127 157 Q150 169 173 157 M122 174 Q150 187 178 174 M120 191 Q150 204 180 191" strokeWidth="3.5" />
                </g>
                <g fill="currentColor" opacity=".76">
                  <circle cx="150" cy="118" r="5" /><circle cx="150" cy="139" r="4" /><circle cx="150" cy="160" r="4" />
                  <circle cx="150" cy="181" r="4" /><circle cx="150" cy="202" r="4" /><circle cx="150" cy="223" r="4" />
                  <circle cx="150" cy="244" r="4" /><circle cx="150" cy="265" r="4" />
                </g>
              </SystemRegion>

              <SystemRegion score={scoreById.get('resp')} name="Respiratory" selected={selectedSystem === 'resp'} onSelect={() => onSelect('resp')}>
                <path d="M144 157 C133 146 122 152 119 165 L116 205 Q116 222 130 222 Q143 222 147 207 L148 170Z M156 157 C167 146 178 152 181 165 L184 205 Q184 222 170 222 Q157 222 153 207 L152 170Z" fill="currentColor" fillOpacity=".42" stroke="currentColor" strokeWidth="2" />
                <path d="M150 133 L150 177 M150 153 L137 169 M150 153 L163 169" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </SystemRegion>

              <SystemRegion score={scoreById.get('digestive')} name="Digestive" selected={selectedSystem === 'digestive'} onSelect={() => onSelect('digestive')}>
                <path d="M135 226 Q150 218 165 226 L168 266 Q165 285 150 286 Q135 285 132 266Z" fill="currentColor" fillOpacity=".38" stroke="currentColor" strokeWidth="2" />
                <path d="M140 239 Q151 246 161 239 M140 250 Q151 257 161 250 M140 261 Q151 268 161 261" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </SystemRegion>

              <SystemRegion score={scoreById.get('cardio')} name="Cardio" selected={selectedSystem === 'cardio'} onSelect={() => onSelect('cardio')}>
                <path d="M150 177 C139 163 125 171 130 186 C133 196 145 204 150 208 C155 204 167 196 170 186 C175 171 161 163 150 177Z" fill="currentColor" stroke="currentColor" strokeWidth="2" filter="url(#bodyGlow)" />
              </SystemRegion>

              <SystemRegion score={scoreById.get('neural')} name="Neural" selected={selectedSystem === 'neural'} onSelect={() => onSelect('neural')}>
                <ellipse cx="150" cy="57" rx="27" ry="28" fill="currentColor" fillOpacity=".44" stroke="currentColor" strokeWidth="2" filter="url(#bodyGlow)" />
                <path d="M138 52 Q142 42 149 51 Q157 42 162 53 Q169 61 159 68 Q151 76 143 67 Q132 63 138 52Z" fill="none" stroke="currentColor" strokeWidth="2" />
              </SystemRegion>
            </svg>
            <div className="body-hint">Select a region to inspect</div>
          </>
        )}
      </div>
      <div className="score-grid" aria-label="Body system scores">
        {SYSTEMS.map(({ id, name }) => {
          const score = scoreById.get(id)
          const numericScore = score && Number.isFinite(score.score) ? score.score : null
          const Icon = icons[id]
          return (
            <button
              type="button"
              className={`score-tile${selectedSystem === id ? ' selected' : ''}`}
              key={id}
              onClick={() => onSelect(id)}
              aria-pressed={selectedSystem === id}
              style={{ '--score-color': numericScore !== null ? scoreColor(numericScore) : '#85879b' } as CSSProperties}
            >
              <span className="score-icon"><Icon size={16} /></span>
              <span className="score-name">{name}</span>
              <strong>{numericScore !== null ? <AnimatedNumber value={numericScore} /> : '—'}<small>/100</small></strong>
            </button>
          )
        })}
      </div>
    </div>
  )
}
