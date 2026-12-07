import { useBodyStore } from '../../store/useBodyStore.ts'
import { BodyMeasurements } from './BodyMeasurements.tsx'

export function PersonalProfile() {
  const profile = useBodyStore((s) => s.profile); const save = useBodyStore((s) => s.setProfile)
  return <Page title="Personal Profile" intro="Your measurements are private to this browser and do not change body-system scores."><form className="data-form profile-form" onSubmit={(e) => e.preventDefault()}>
    <Field label="Age" value={profile.age} min={1} max={120} suffix="years" onChange={(age) => save({ ...profile, age })}/><Field label="Height" value={profile.heightCm} min={40} max={250} suffix="cm" onChange={(heightCm) => save({ ...profile, heightCm })}/><Field label="Weight" value={profile.weightKg} min={2} max={400} suffix="kg" onChange={(weightKg) => save({ ...profile, weightKg })}/>
    <label>Gender <select value={profile.gender ?? ''} onChange={(e) => save({ ...profile, gender: (e.target.value || null) as typeof profile.gender })}><option value="">Not specified</option>{['female','male','non-binary','self-describe','prefer-not-to-say'].map((x) => <option key={x} value={x}>{x.replaceAll('-', ' ')}</option>)}</select></label>
  </form><BodyMeasurements/></Page>
}
function Field({label,value,min,max,suffix,onChange}:{label:string;value:number|null;min:number;max:number;suffix:string;onChange:(v:number|null)=>void}) { return <label>{label}<div className="input-with-unit"><input type="number" min={min} max={max} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}/><span>{suffix}</span></div></label> }
export function Page({title,intro,children}:{title:string;intro:string;children:React.ReactNode}) { return <section className="app-page"><header className="page-heading"><span className="dashboard-kicker">BODYVERSE / PERSONAL MODEL</span><h1>{title}</h1><p>{intro}</p></header>{children}</section> }
