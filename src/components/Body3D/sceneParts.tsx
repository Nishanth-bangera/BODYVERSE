import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CapsuleGeometry, Color, Mesh, MeshPhysicalMaterial, SphereGeometry, TubeGeometry } from 'three'
import type { CatmullRomCurve3, Euler, Vector3Tuple } from 'three'
import type { BodyState, SystemId, SystemScore } from '../../engine/types.ts'

export type Layer = 'skin' | 'muscular' | 'skeletal' | 'organs' | 'nerves'
export interface ScenePartProps {
  scores: SystemScore[]
  selected: SystemId | null
  hovered: SystemId | null
  layers: Record<Layer, boolean>
  skinOpacity: number
  xray: boolean
  isolate: boolean
  state: BodyState
  reduced: boolean
  onHover: (system: SystemId | null) => void
  onSelect: (system: SystemId | null) => void
}

interface PartProps extends ScenePartProps {
  system: SystemId
  category: Layer
  position?: Vector3Tuple
  rotation?: Euler | [number, number, number]
  scale?: Vector3Tuple
  geometry?: 'sphere' | 'capsule'
  tube?: CatmullRomCurve3
  radius?: number
  color: string
  opacity?: number
  pulse?: boolean
  animation?: 'breath' | 'peristalsis' | 'nerve'
}

function scoreColor(score: number) {
  if (score < 40) return '#E8283A'
  if (score < 60) return '#F5A524'
  if (score < 80) return '#6FA8FF'
  return '#2ECC8F'
}

export function BodyPart(props: PartProps) {
  const { system, category, position, rotation, scale, geometry = 'sphere', tube, radius = 0.025, color, opacity = 1, pulse = false, animation,
    scores, selected, hovered, layers, skinOpacity, xray, isolate, state, reduced, onHover, onSelect } = props
  const meshRef = useRef<Mesh>(null)
  const score = scores.find(({ id }) => id === system)?.score ?? 0
  const colorRef = useRef(new Color(color))
  const baseColor = useMemo(() => new Color(color), [color])
  const xrayColor = useMemo(() => new Color('#2d8fca'), [])
  const targetRef = useRef(new Color(scoreColor(score)))
  targetRef.current.set(scoreColor(score))
  const mat = useMemo(() => new MeshPhysicalMaterial({
    color,
    roughness: category === 'skin' ? 0.2 : 0.38,
    metalness: category === 'skeletal' ? 0.25 : 0.08,
    transmission: category === 'skin' ? 0.18 : 0,
    transparent: category === 'skin' || opacity < 1,
    opacity: category === 'skin' ? opacity : 1,
    thickness: 0.3,
    emissive: color,
    emissiveIntensity: 0.11,
    depthWrite: category !== 'skin',
  }), [color, category, opacity])
  const geo = useMemo(() => tube
    ? new TubeGeometry(tube, 48, radius, 8, false)
    : geometry === 'capsule'
      ? new CapsuleGeometry(0.5, 1, 5, 10)
      : new SphereGeometry(1, 20, 16), [tube, radius, geometry])

  useFrame((_, delta) => {
    const mesh = meshRef.current
    if (!mesh) return
    const active = selected === system || hovered === system
    const dimmed = isolate && selected !== null && !active
    const categoryVisible = layers[category]
    const skinTarget = category === 'skin' ? (xray ? 0.055 : skinOpacity) : 1
    const targetOpacity = category === 'skin' ? skinTarget * (dimmed ? 0.25 : 1) : (dimmed ? 0.25 : 1)
    const material = mesh.material as MeshPhysicalMaterial
    const blend = 1 - Math.exp(-delta * 5)
    colorRef.current.copy(baseColor).lerp(targetRef.current, blend)
    material.color.lerp(category === 'skin' ? baseColor : targetRef.current, blend)
    material.emissive.lerp(category === 'skin' ? (xray ? xrayColor : baseColor) : targetRef.current, blend)
    const fatigueBoost = category === 'muscular' ? state.muscleFatigue / 100 * 0.22 : 0
    const neuralPulse = animation === 'nerve' ? (Math.sin(performance.now() * (score < 40 ? 0.004 : 0.009)) > 0.45 ? 0.45 : 0.04) : 0
    material.emissiveIntensity += ((active ? 0.8 : 0.12 + score / 100 * 0.26 + fatigueBoost + neuralPulse) - material.emissiveIntensity) * blend
    material.opacity += (targetOpacity - material.opacity) * blend
    material.transparent = category === 'skin' || targetOpacity < 1
    material.depthWrite = !material.transparent
    mesh.visible = categoryVisible
    if (pulse && scale) {
      const bpm = 62 + (100 - score) * 0.55
      const irregular = score < 40 ? Math.sin(performance.now() * 0.03) * 0.08 : 0
      const beat = 1 + Math.sin(performance.now() / (60000 / bpm + irregular) * Math.PI * 2) * (reduced ? 0.004 : 0.035)
      mesh.scale.set(scale[0] * beat, scale[1] * beat, scale[2] * beat)
    }
    if ((animation === 'breath' || animation === 'peristalsis') && scale) {
      const rate = animation === 'breath' ? 0.0015 + (100 - score) * 0.000006 : 0.002 + (100 - score) * 0.000012
      const amplitude = animation === 'breath' ? 0.035 : 0.018
      const wave = 1 + Math.sin(performance.now() * rate) * amplitude
      mesh.scale.set(scale[0] * wave, scale[1] * (animation === 'breath' ? wave : 1), scale[2] * wave)
    }
  })

  const handlePointerOver = (event: { stopPropagation: () => void }) => { event.stopPropagation(); onHover(system) }
  const handleClick = (event: { stopPropagation: () => void }) => { event.stopPropagation(); onSelect(system) }

  return (
    <mesh
      ref={meshRef}
      name={`${system}-${category}`}
      userData={{ system }}
      position={position}
      rotation={rotation}
      scale={scale}
      geometry={geo}
      material={mat}
      onPointerOver={handlePointerOver}
      onPointerOut={() => onHover(null)}
      onClick={handleClick}
    />
  )
}
