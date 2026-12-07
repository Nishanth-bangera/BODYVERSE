import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import { Activity, Bone, Brain, HeartPulse, Layers3, RotateCcw, Wind, X } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Color, Vector3 } from 'three'
import type { SystemId, SystemScore, BodyState } from '../../engine/types.ts'
import { SYSTEMS } from '../../engine/simulate.ts'
import { BodySVG } from '../Body/BodySVG'
import { scoreColor } from '../Body/SystemRegion'
import { GlbBody } from './GlbBody.tsx'
import { ProceduralBody } from './ProceduralBody.tsx'
import type { Layer } from './sceneParts.tsx'

interface Props {
  scores: SystemScore[]
  selectedSystem: SystemId | null
  state: BodyState
  previewLabel?: string | null
  onSelect: (id: SystemId | null) => void
}

type Preset = 'Front' | 'Back' | 'Left' | 'Right' | 'Top'
const systemsIcons = { neural: Brain, cardio: HeartPulse, resp: Wind, muscular: Activity, skeletal: Bone, digestive: Layers3 }
const layerNames: Record<Layer, string> = { skin: 'Skin', muscular: 'Muscles', skeletal: 'Skeleton', organs: 'Organs', nerves: 'Nerves' }
const layerDefaults: Record<Layer, boolean> = { skin: true, muscular: true, skeletal: true, organs: true, nerves: true }

function BodyErrorBoundary({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return <Boundary fallback={fallback}>{children}</Boundary>
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(_error: Error, _info: ErrorInfo) { /* SVG fallback is displayed below. */ }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function FloorAndParticles({ particles }: { particles: boolean }) {
  const glowUniforms = useMemo(() => ({ glowColor: { value: new Color('#19415d') } }), [])
  const positions = useMemo(() => {
    const data = new Float32Array(180 * 3)
    for (let i = 0; i < 180; i++) {
      const angle = Math.random() * Math.PI * 2
      const radius = 1.2 + Math.random() * 1.8
      data[i * 3] = Math.cos(angle) * radius
      data[i * 3 + 1] = -0.6 + Math.random() * 2.7
      data[i * 3 + 2] = Math.sin(angle) * radius
    }
    return data
  }, [])
  const points = useRef<{ rotation: { y: number } }>(null)
  useFrame((_, delta) => { if (points.current && particles) points.current.rotation.y += delta * 0.018 })
  return <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.92, 0]} receiveShadow={false}>
      <circleGeometry args={[1.2, 64]} />
      <shaderMaterial transparent depthWrite={false} uniforms={glowUniforms}
        vertexShader="varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }"
        fragmentShader="uniform vec3 glowColor; varying vec2 vUv; void main(){ float d = distance(vUv, vec2(0.5)); float a = (1.0 - smoothstep(0.02, 0.5, d)) * 0.38; gl_FragColor = vec4(glowColor, a); }" />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.91, 0]}>
      <torusGeometry args={[1.18, 0.012, 8, 96]} />
      <meshStandardMaterial color="#32c8e3" emissive="#1ca8c7" emissiveIntensity={1.3} />
    </mesh>
    {particles && <points ref={points as never}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial color="#70cde5" size={0.012} transparent opacity={0.55} sizeAttenuation />
    </points>}
  </>
}

function QualityMonitor({ onLow }: { onLow: () => void }) {
  const stats = useRef({ elapsed: 0, frames: 0, lowSeconds: 0, reported: false })
  useFrame((_, delta) => {
    const current = stats.current
    current.elapsed += delta
    current.frames += 1
    if (current.elapsed < 1) return
    const fps = current.frames / current.elapsed
    current.lowSeconds = fps < 30 ? current.lowSeconds + current.elapsed : 0
    if (current.lowSeconds >= 3 && !current.reported) {
      current.reported = true
      onLow()
    }
    current.elapsed = 0
    current.frames = 0
  })
  return null
}

function CameraMotion({ selected, preset, reduced, controlsRef }: {
  selected: SystemId | null; preset: Preset; reduced: boolean; controlsRef: React.RefObject<{ target: Vector3; update: () => void; autoRotate: boolean } | null>
}) {
  const { camera } = useThree()
  const targetPosition = useRef(new Vector3(0, 0.24, 4.8))
  const targetLook = useRef(new Vector3(0, 0.25, 0))
  const animating = useRef(true)
  useEffect(() => {
    const focuses: Record<SystemId, [number, number, number, number]> = {
      neural: [0, 1.17, 3.0, 1.2], cardio: [0, 0.79, 2.8, 0.82], resp: [0, 0.93, 3.1, 0.94], muscular: [0, 0.25, 3.8, 0.25], skeletal: [0, 0.25, 4.8, 0.25], digestive: [0, 0.54, 2.9, 0.53],
    }
    const [x, y, z, lookY] = selected ? focuses[selected] : [0, 0.24, 4.8, 0.25]
    const offsets: Record<Preset, [number, number, number]> = { Front: [0, 0, 0], Back: [0, 0, -1], Left: [-1, 0, 0], Right: [1, 0, 0], Top: [0, 1, 0] }
    const [ox, oy, oz] = offsets[preset]
    const distance = Math.hypot(x, y - lookY, z)
    targetLook.current.set(x, lookY, 0)
    targetPosition.current.set(x + ox * distance, lookY + oy * distance, oz * distance)
    animating.current = true
  }, [selected, preset])
  useFrame((_, delta) => {
    const controls = controlsRef.current
    if (!animating.current) {
      if (controls) {
        controls.target.x = Math.max(-1.1, Math.min(1.1, controls.target.x))
        controls.target.y = Math.max(-0.35, Math.min(1.55, controls.target.y))
        controls.target.z = Math.max(-0.7, Math.min(0.7, controls.target.z))
      }
      return
    }
    const blend = 1 - Math.exp(-delta * (reduced ? 2.2 : 3.8))
    camera.position.lerp(targetPosition.current, blend)
    if (controls) {
      controls.target.lerp(targetLook.current, blend)
      controls.target.x = Math.max(-1.1, Math.min(1.1, controls.target.x))
      controls.target.y = Math.max(-0.35, Math.min(1.55, controls.target.y))
      controls.update()
      if (camera.position.distanceToSquared(targetPosition.current) < 0.0004 && controls.target.distanceToSquared(targetLook.current) < 0.0004) animating.current = false
    }
  })
  return null
}

function SceneContents({ props, layers, skinOpacity, xray, isolate, hovered, onHover, preset, reduced, controlsRef, hasModel, autoRotate, lowQuality, onLow, selectionChanged }: {
  props: Props; layers: Record<Layer, boolean>; skinOpacity: number; xray: boolean; isolate: boolean; hovered: SystemId | null;
  onHover: (id: SystemId | null) => void; preset: Preset; reduced: boolean; autoRotate: boolean; lowQuality: boolean; onLow: () => void; selectionChanged: boolean;
  controlsRef: React.RefObject<{ target: Vector3; update: () => void; autoRotate: boolean } | null>; hasModel: boolean
}) {
  const { selectedSystem, onSelect, scores, state } = props
  return <>
    <ambientLight intensity={1.25} />
    <directionalLight position={[3, 4, 4]} intensity={2.2} color="#e6edff" />
    <directionalLight position={[-3, 2, -3]} intensity={2.5} color="#E8283A" />
    <directionalLight position={[-3, 1, 4]} intensity={1.25} color="#55c4ee" />
    <FloorAndParticles particles={!reduced && !lowQuality} />
    <QualityMonitor onLow={onLow} />
    <Suspense fallback={<Html center><div className="body3d-loading">Loading body model…</div></Html>}>
      {hasModel
        ? <GlbBody scores={scores} selected={selectedSystem} hovered={hovered} isolate={isolate} layers={layers} skinOpacity={skinOpacity} xray={xray} onHover={onHover} onSelect={onSelect} />
        : <ProceduralBody scores={scores} selected={selectedSystem} hovered={hovered} layers={layers} skinOpacity={skinOpacity} xray={xray} isolate={isolate} state={state} reduced={reduced} onHover={onHover} onSelect={onSelect} />}
    </Suspense>
    <OrbitControls ref={controlsRef as never} makeDefault enableDamping dampingFactor={0.08} enablePan screenSpacePanning
      minDistance={2.1} maxDistance={7.3} minPolarAngle={0.12} maxPolarAngle={Math.PI - 0.12} rotateSpeed={0.55}
      autoRotate={!reduced && autoRotate} autoRotateSpeed={0.32} />
    <CameraMotion selected={selectionChanged ? selectedSystem : null} preset={preset} reduced={reduced} controlsRef={controlsRef} />
  </>
}

function webGLAvailable() {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch { return false }
}

export default function BodyScene(props: Props) {
  const [layers, setLayers] = useState(layerDefaults)
  const [skinOpacity, setSkinOpacity] = useState(0.18)
  const [xray, setXray] = useState(false)
  const [isolate, setIsolate] = useState(true)
  const [hovered, setHovered] = useState<SystemId | null>(null)
  const [preset, setPreset] = useState<Preset>('Front')
  const [showLayers, setShowLayers] = useState(() => window.innerWidth > 700)
  const [supported, setSupported] = useState<boolean | null>(null)
  const [hasModel, setHasModel] = useState(false)
  const [autoRotate, setAutoRotate] = useState(true)
  const [mobileQuality, setMobileQuality] = useState(false)
  const [selectionChanged, setSelectionChanged] = useState(() => props.selectedSystem !== null && props.selectedSystem !== 'neural')
  const stageRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<{ target: Vector3; update: () => void; autoRotate: boolean } | null>(null)
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reducedMotion = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false, [])
  const active = props.scores.find(({ id }) => id === (hovered ?? props.selectedSystem))
  const activeMeta = SYSTEMS.find(({ id }) => id === (hovered ?? props.selectedSystem))

  useEffect(() => { setSupported(webGLAvailable()) }, [])
  useEffect(() => {
    let cancelled = false
    fetch('/models/body.glb', { method: 'HEAD' }).then((response) => {
      const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''
      const isBinaryModel = contentType.includes('model/gltf-binary') || contentType.includes('application/octet-stream')
      if (!cancelled) setHasModel(response.ok && isBinaryModel)
    }).catch(() => { if (!cancelled) setHasModel(false) })
    return () => { cancelled = true }
  }, [])
  useEffect(() => () => { if (idleTimer.current) clearTimeout(idleTimer.current) }, [])

  const interact = () => {
    setAutoRotate(false)
    if (idleTimer.current) clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => setAutoRotate(true), 8000)
  }
  const setLayer = (layer: Layer) => setLayers((current) => ({ ...current, [layer]: !current[layer] }))
  const resetView = () => { props.onSelect(null); setPreset('Front') }
  const handleSelect = (system: SystemId | null) => {
    setSelectionChanged(system !== null)
    props.onSelect(system)
  }
  const handleHover = (system: SystemId | null) => {
    setHovered(system)
    const canvas = stageRef.current?.querySelector('canvas')
    if (canvas) canvas.style.cursor = system ? 'pointer' : 'grab'
  }
  const fallback = <BodySVG scores={props.scores} selectedSystem={props.selectedSystem} onSelect={props.onSelect} />

  if (supported === false) return fallback

  return <BodyErrorBoundary fallback={fallback}>
    <div className="twin-visual body3d-visual">
      <div className="twin-heading">
          <div><span className="dashboard-kicker">LIVE MODEL / {props.previewLabel ?? 'TODAY'}</span><h2>Your body, connected.</h2></div>
        <span className="simulation-indicator"><i /> {props.previewLabel ? `${props.previewLabel.toUpperCase()}` : props.scores.length ? `${hasModel ? '3D MODEL' : 'PROCEDURAL 3D'} ACTIVE` : 'NO ACTIVE DATA'}</span>
      </div>
      <div ref={stageRef} className="body3d-stage" onPointerDown={interact} onPointerMove={interact}>
        {supported === null ? <div className="body3d-loading">Preparing 3D view…</div> : <Canvas
          dpr={mobileQuality ? 1 : [1, 2]}
          camera={{ fov: 35, position: [0, 0.24, 4.8], near: 0.1, far: 30 }}
          shadows={false}
          gl={{ antialias: !mobileQuality, alpha: true, powerPreference: 'high-performance' }}
          onPointerMissed={() => handleSelect(null)}
          onCreated={({ gl }) => { gl.setClearColor('#0A0A0F', 0) }}
        >
          <SceneContents props={{ ...props, onSelect: handleSelect }} layers={layers} skinOpacity={skinOpacity} xray={xray} isolate={isolate} hovered={hovered} onHover={handleHover} preset={preset} reduced={reducedMotion} controlsRef={controlsRef} hasModel={hasModel} autoRotate={autoRotate} lowQuality={mobileQuality} onLow={() => setMobileQuality(true)} selectionChanged={selectionChanged} />
        </Canvas>}
        <div className="body3d-top-controls" onPointerDown={(event) => event.stopPropagation()}>
          <button type="button" className="body3d-reset" onClick={resetView}><RotateCcw size={13} /> Reset view</button>
          <div className="body3d-presets" role="group" aria-label="Camera view">
            {(['Front', 'Back', 'Left', 'Right', 'Top'] as Preset[]).map((item) => <button key={item} type="button" className={preset === item ? 'active' : ''} onClick={() => { setPreset(item); interact() }}>{item}</button>)}
          </div>
        </div>
        <button type="button" className="body3d-layers-toggle" aria-expanded={showLayers} aria-label={showLayers ? 'Collapse layers panel' : 'Expand layers panel'} onPointerDown={(event) => event.stopPropagation()} onClick={() => setShowLayers((shown) => !shown)}><Layers3 size={16} /></button>
        {showLayers && <div className="body3d-layers" onPointerDown={(event) => event.stopPropagation()}>
          <div className="body3d-layer-title"><strong>LAYERS</strong><button type="button" aria-label="Close layers" onClick={() => setShowLayers(false)}><X size={13} /></button></div>
          <label className="body3d-toggle"><input type="checkbox" checked={layers.skin} onChange={() => setLayer('skin')} /> Skin</label>
          {layers.skin && <label className="body3d-opacity">Opacity <input type="range" min="0" max="100" value={Math.round(skinOpacity * 100)} onChange={(event) => setSkinOpacity(Number(event.currentTarget.value) / 100)} /></label>}
          {(['muscular', 'skeletal', 'organs', 'nerves'] as Layer[]).map((layer) => <label className="body3d-toggle" key={layer}><input type="checkbox" checked={layers[layer]} onChange={() => setLayer(layer)} /> {layerNames[layer]}</label>)}
          <label className="body3d-toggle"><input type="checkbox" checked={xray} onChange={() => setXray((value) => !value)} /> X-ray mode</label>
          <label className="body3d-toggle"><input type="checkbox" checked={isolate} onChange={() => setIsolate((value) => !value)} /> Isolate selected</label>
        </div>}
        {(hovered || props.selectedSystem) && activeMeta && <div className="body3d-tooltip" role="tooltip" style={{ '--score-color': active ? scoreColor(active.score) : '#6FA8FF' } as React.CSSProperties}>
          <strong>{activeMeta.name}</strong><span>{active?.score ?? 0}/100 · {active && active.score < 40 ? 'Critical' : active && active.score < 60 ? 'Strained' : active && active.score < 80 ? 'OK' : 'Thriving'}</span>
        </div>}
        <div className="body3d-hint">Drag to rotate · scroll or pinch to zoom · right-drag to pan</div>
        <div className="body3d-accessible-systems" role="group" aria-label="Select a body system">
          {SYSTEMS.map(({ id, name }) => {
            const Icon = systemsIcons[id]
            const score = props.scores.find((item) => item.id === id)?.score ?? 0
            return <button type="button" key={id} aria-pressed={props.selectedSystem === id} className={props.selectedSystem === id ? 'active' : ''} onClick={() => { props.onSelect(id); interact() }}>
              <Icon size={13} /><span>{name}</span><strong>{score}</strong>
            </button>
          })}
        </div>
      </div>
    </div>
  </BodyErrorBoundary>
}
