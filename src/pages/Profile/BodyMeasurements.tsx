import { useBodyStore } from '../../store/useBodyStore.ts'

export function BodyMeasurements() {
  const { heightCm, weightKg, age } = useBodyStore((s) => s.profile)
  const bmi = heightCm && weightKg ? weightKg / (heightCm / 100) ** 2 : null
  return <div className="summary-grid"><article className="summary-card"><span>HEIGHT</span><strong>{heightCm ? `${heightCm} cm` : '—'}</strong></article><article className="summary-card"><span>WEIGHT</span><strong>{weightKg ? `${weightKg} kg` : '—'}</strong></article><article className="summary-card"><span>BMI · DESCRIPTIVE</span><strong>{bmi ? bmi.toFixed(2) : '—'}</strong><small>{age !== null && age < 18 ? 'Adult BMI categories are not applied under age 18.' : 'Basic measurement only; not a diagnosis.'}</small></article></div>
}
