import { useMemo } from 'react'
import { CatmullRomCurve3, Vector3 } from 'three'
import type { BodyState, SystemId, SystemScore } from '../../engine/types.ts'
import { BodyPart } from './sceneParts.tsx'

interface Props {
  scores: SystemScore[]
  selected: SystemId | null
  hovered: SystemId | null
  layers: Record<'skin' | 'muscular' | 'skeletal' | 'organs' | 'nerves', boolean>
  skinOpacity: number
  xray: boolean
  isolate: boolean
  state: BodyState
  reduced: boolean
  onHover: (system: SystemId | null) => void
  onSelect: (system: SystemId | null) => void
}

const curve = (...points: [number, number, number][]) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)))

export function ProceduralBody(props: Props) {
  const { layers, xray, skinOpacity, state } = props
  const selected = props.selected
  const connections = useMemo(() => {
    if (!selected) return []
    const anchors: Record<SystemId, [number, number, number]> = {
      neural: [0, 1.42, 0.14], cardio: [0.03, 0.83, 0.18], resp: [0, 0.96, 0.12],
      muscular: [0.16, 0.5, 0.13], skeletal: [0, 0.03, 0], digestive: [-0.05, 0.56, 0.13],
    }
    return (Object.keys(anchors) as SystemId[]).filter((system) => system !== selected).map((system, index) => {
      const start = anchors[selected]
      const end = anchors[system]
      const middle: [number, number, number] = [(start[0] + end[0]) / 2 + (index % 2 ? 0.045 : -0.045), (start[1] + end[1]) / 2, 0.22]
      return { system, path: curve(start, middle, end) }
    })
  }, [selected])
  const intestine = useMemo(() => {
    const points: Vector3[] = []
    for (let i = 0; i <= 50; i++) {
      const t = i / 50
      points.push(new Vector3(-0.24 + Math.sin(t * Math.PI * 8) * 0.13, 0.48 - t * 0.42, 0.18 + Math.cos(t * Math.PI * 8) * 0.11))
    }
    return new CatmullRomCurve3(points)
  }, [])
  const spine = useMemo(() => {
    const slouch = state.spineLoad / 100
    return curve([slouch * 0.07, 1.24, -0.05], [slouch * 0.04, 0.93, -0.07], [slouch * 0.02, 0.55, -0.1], [0, 0.2, -0.12], [0, -0.15, -0.08])
  }, [state.spineLoad])
  const nerveLeft = useMemo(() => curve([0, 1.34, 0.1], [-0.11, 1.16, 0.1], [-0.33, 0.9, 0.12], [-0.48, 0.42, 0.1], [-0.48, -0.27, 0.08]), [])
  const nerveRight = useMemo(() => curve([0, 1.34, 0.1], [0.11, 1.16, 0.1], [0.33, 0.9, 0.12], [0.48, 0.42, 0.1], [0.48, -0.27, 0.08]), [])
  return (
    <group position={[0, -0.03, 0]}>
      {/* Translucent silhouette shell */}
      {layers.skin && <group>
        <BodyPart system="neural" category="skin" position={[state.spineLoad * 0.0007, 1.42, state.spineLoad * 0.0005]} rotation={[state.spineLoad * 0.001, 0, -state.spineLoad * 0.0008]} scale={[0.17, 0.2, 0.15]} geometry="sphere" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
        <BodyPart system="neural" category="skin" position={[0, 1.18, 0]} scale={[0.09, 0.13, 0.09]} geometry="sphere" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
        <BodyPart system="cardio" category="skin" position={[0, 0.74, 0]} scale={[0.29, 0.39, 0.15]} geometry="capsule" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
        <BodyPart system="digestive" category="skin" position={[0, 0.3, 0]} scale={[0.22, 0.2, 0.14]} geometry="sphere" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
        {[-1, 1].map((side) => <group key={`limb-${side}`}>
          <BodyPart system="muscular" category="skin" position={[side * 0.37, 0.75, 0]} scale={[0.095, 0.29, 0.09]} geometry="capsule" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
          <BodyPart system="muscular" category="skin" position={[side * 0.49, 0.35, 0]} scale={[0.07, 0.25, 0.07]} geometry="capsule" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
          <BodyPart system="muscular" category="skin" position={[side * 0.5, 0.12, 0.015]} scale={[0.065, 0.105, 0.035]} geometry="sphere" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
          <BodyPart system="skeletal" category="skin" position={[side * 0.19, -0.08, 0]} scale={[0.12, 0.36, 0.105]} geometry="capsule" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
          <BodyPart system="skeletal" category="skin" position={[side * 0.19, -0.48, 0]} scale={[0.085, 0.29, 0.085]} geometry="capsule" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
          <BodyPart system="muscular" category="skin" position={[side * 0.19, -0.81, 0.07]} scale={[0.1, 0.08, 0.2]} geometry="sphere" color={xray ? '#62c9ff' : '#8ba9ff'} opacity={xray ? 0.055 : skinOpacity} {...props} />
        </group>)}
      </group>}

      {/* Skeleton: skull, rib cage, spine, pelvis and long bones */}
      {layers.skeletal && <group>
        <BodyPart system="skeletal" category="skeletal" position={[0, 1.42, 0]} scale={[0.125, 0.15, 0.12]} geometry="sphere" color="#d8d6c7" {...props} />
        {[-1, 1].map((s) => <BodyPart key={`jaw-${s}`} system="skeletal" category="skeletal" position={[s * 0.045, 1.36, 0.075]} scale={[0.04, 0.055, 0.035]} geometry="sphere" color="#d8d6c7" {...props} />)}
        {Array.from({ length: 8 }, (_, i) => {
          const y = 1.03 - i * 0.085
          const width = 0.18 + Math.sin((i / 8) * Math.PI) * 0.09
          return <group key={`rib-${i}`}>
            <BodyPart system="skeletal" category="skeletal" position={[0, y, 0]} scale={[0.027, 0.027, 0.035]} geometry="sphere" color="#d8d6c7" {...props} />
            {[-1, 1].map((s) => <BodyPart key={s} system="skeletal" category="skeletal" position={[s * width * 0.52, y - 0.015, 0]} rotation={[0, 0, s * -0.12]} scale={[width, 0.017, 0.018]} geometry="capsule" color="#d8d6c7" {...props} />)}
          </group>
        })}
        <BodyPart system="skeletal" category="skeletal" tube={spine} radius={0.028} color="#e1dfd1" {...props} />
        {[-1, 1].map((s) => <group key={`bone-${s}`}>
          <BodyPart system="skeletal" category="skeletal" position={[s * 0.18, 0.83, 0]} rotation={[0, 0, s * -0.55]} scale={[0.035, 0.3, 0.035]} geometry="capsule" color="#d8d6c7" {...props} />
          <BodyPart system="skeletal" category="skeletal" position={[s * 0.43, 0.38, 0]} rotation={[0, 0, s * -0.14]} scale={[0.03, 0.27, 0.03]} geometry="capsule" color="#d8d6c7" {...props} />
          <BodyPart system="skeletal" category="skeletal" position={[s * 0.17, -0.09, 0]} rotation={[0, 0, s * -0.05]} scale={[0.045, 0.36, 0.045]} geometry="capsule" color="#d8d6c7" {...props} />
          <BodyPart system="skeletal" category="skeletal" position={[s * 0.19, -0.49, 0]} scale={[0.033, 0.3, 0.033]} geometry="capsule" color="#d8d6c7" {...props} />
        </group>)}
        <BodyPart system="skeletal" category="skeletal" position={[0, 0.22, 0]} scale={[0.21, 0.1, 0.11]} geometry="sphere" color="#d8d6c7" {...props} />
      </group>}

      {/* Internal systems */}
      {layers.nerves && <group>
        <BodyPart system="neural" category="nerves" position={[0, 1.43, 0.02]} scale={[0.095, 0.085, 0.09]} geometry="sphere" color="#d27bff" animation="nerve" {...props} />
        <BodyPart system="neural" category="nerves" position={[-0.045, 1.44, 0.055]} scale={[0.052, 0.07, 0.06]} geometry="sphere" color="#eb9aff" animation="nerve" {...props} />
        <BodyPart system="neural" category="nerves" tube={spine} radius={0.012} color="#d27bff" animation="nerve" {...props} />
        <BodyPart system="neural" category="nerves" tube={nerveLeft} radius={0.009} color="#b977ff" animation="nerve" {...props} />
        <BodyPart system="neural" category="nerves" tube={nerveRight} radius={0.009} color="#b977ff" animation="nerve" {...props} />
      </group>}
      {layers.organs && <group>
        <BodyPart system="resp" category="organs" position={[-0.105, 0.91, 0.09]} scale={[0.105, 0.21, 0.075]} geometry="sphere" color="#65c7e8" animation="breath" {...props} />
        <BodyPart system="resp" category="organs" position={[0.105, 0.91, 0.09]} scale={[0.105, 0.21, 0.075]} geometry="sphere" color="#65c7e8" animation="breath" {...props} />
        <BodyPart system="resp" category="organs" position={[0, 1.13, 0.09]} scale={[0.027, 0.18, 0.027]} geometry="capsule" color="#87e2f5" {...props} />
        <BodyPart system="cardio" category="organs" position={[0.025, 0.83, 0.16]} scale={[0.085, 0.1, 0.075]} geometry="sphere" color="#ee4055" pulse {...props} />
        <BodyPart system="cardio" category="organs" tube={curve([0.02, 0.86, 0.14], [0.05, 1.02, 0.12], [0.02, 1.15, 0.1])} radius={0.024} color="#e84755" {...props} />
        <BodyPart system="digestive" category="organs" position={[-0.11, 0.61, 0.08]} rotation={[0, 0, -0.3]} scale={[0.15, 0.095, 0.065]} geometry="sphere" color="#9c73ff" {...props} />
        <BodyPart system="digestive" category="organs" position={[0.11, 0.62, 0.08]} rotation={[0, 0, 0.2]} scale={[0.16, 0.09, 0.06]} geometry="sphere" color="#c09045" {...props} />
        <BodyPart system="digestive" category="organs" tube={intestine} radius={0.019} color="#ec9c55" animation="peristalsis" {...props} />
      </group>}

      {/* Muscles */}
      {layers.muscular && <group>
        {[-1, 1].map((s) => <group key={`muscle-${s}`}>
          <BodyPart system="muscular" category="muscular" position={[s * 0.13, 0.91, 0.12]} rotation={[0, 0, s * -0.18]} scale={[0.12, 0.09, 0.05]} geometry="capsule" color="#d76876" {...props} />
          <BodyPart system="muscular" category="muscular" position={[s * 0.14, 0.75, 0.14]} scale={[0.06, 0.12, 0.045]} geometry="capsule" color="#c85568" {...props} />
          <BodyPart system="muscular" category="muscular" position={[s * 0.37, 0.74, 0.02]} rotation={[0, 0, s * -0.3]} scale={[0.07, 0.21, 0.055]} geometry="capsule" color="#d16473" {...props} />
          <BodyPart system="muscular" category="muscular" position={[s * 0.49, 0.39, 0.02]} rotation={[0, 0, s * -0.1]} scale={[0.05, 0.19, 0.045]} geometry="capsule" color="#bd5365" {...props} />
          <BodyPart system="muscular" category="muscular" position={[s * 0.16, -0.08, 0.09]} scale={[0.085, 0.27, 0.07]} geometry="capsule" color="#d76876" {...props} />
          <BodyPart system="muscular" category="muscular" position={[s * 0.18, -0.49, 0.04]} scale={[0.055, 0.21, 0.05]} geometry="capsule" color="#bd5365" {...props} />
        </group>)}
        {Array.from({ length: 4 }, (_, i) => <BodyPart key={`abs-${i}`} system="muscular" category="muscular" position={[0, 0.65 - i * 0.08, 0.15]} scale={[0.075, 0.035, 0.035]} geometry="capsule" color="#c95d6e" {...props} />)}
      </group>}
      {layers.nerves && connections.map(({ system, path }) => <BodyPart key={`link-${selected}-${system}`} system={selected ?? system} category="nerves" tube={path} radius={0.005} color="#61d9ed" animation="nerve" {...props} />)}
    </group>
  )
}
