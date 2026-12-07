import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, Color, Group, Mesh, MeshPhysicalMaterial, Vector3 } from 'three'
import type { SystemId, SystemScore } from '../../engine/types.ts'
import { systemForMesh } from './meshMap.ts'
import type { Layer } from './sceneParts.tsx'

interface Props {
  scores: SystemScore[]
  selected: SystemId | null
  hovered: SystemId | null
  isolate: boolean
  layers: Record<Layer, boolean>
  skinOpacity: number
  xray: boolean
  onHover: (system: SystemId | null) => void
  onSelect: (system: SystemId | null) => void
}

const statusColors = [new Color('#E8283A'), new Color('#F5A524'), new Color('#6FA8FF'), new Color('#2ECC8F')]
const unmatchedColor = new Color('#596070')

export function GlbBody({ scores, selected, hovered, isolate, layers, skinOpacity, xray, onHover, onSelect }: Props) {
  // useGLTF enables Draco support through drei's decoder setup when needed.
  const { scene } = useGLTF('/models/body.glb')
  const model = useMemo(() => {
    const clone = scene.clone(true)
    const box = new Box3().setFromObject(clone)
    const size = box.getSize(new Vector3())
    const center = box.getCenter(new Vector3())
    const scale = 1.8 / Math.max(size.y, 0.001)
    const root = new Group()
    clone.traverse((object) => {
      if (!(object instanceof Mesh)) return
      const system = systemForMesh(object.name)
      const skin = /skin|torso_skin|surface/i.test(object.name)
      object.userData.system = system
      object.userData.layer = skin ? 'skin' : system === 'neural' ? 'nerves' : system === 'muscular' ? 'muscular' : system === 'skeletal' ? 'skeletal' : 'organs'
      object.userData.baseMaterial = true
      const originals = Array.isArray(object.material) ? object.material : [object.material]
      object.material = originals.map((source) => {
        const material = source.clone() as MeshPhysicalMaterial
        material.transparent = true
        material.userData.baseColor = material.color.clone()
        return material
      })
    })
    clone.position.set(-center.x, -box.min.y, -center.z)
    clone.scale.setScalar(scale)
    root.add(clone)
    const rows: { name: string; system: string }[] = []
    const meshes: Mesh[] = []
    clone.traverse((object) => {
      if (object instanceof Mesh) {
        meshes.push(object)
        rows.push({ name: object.name || '(unnamed mesh)', system: String(object.userData.system ?? 'unmatched') })
      }
    })
    root.userData.bodyverseMeshes = meshes
    console.info('[BODYVERSE] GLB mesh mapping')
    console.table(rows)
    const unmatched = rows.filter(({ system }) => system === 'unmatched')
    if (unmatched.length) console.warn(`[BODYVERSE] Unmatched GLB meshes: ${unmatched.map(({ name }) => name).join(', ')}`)
    return root
  }, [scene])

  useFrame((_, delta) => {
    const meshes = model.userData.bodyverseMeshes as Mesh[]
    meshes.forEach((object) => {
      const system = object.userData.system as SystemId | null
      const layer = object.userData.layer as Layer
      const score = scores.find((entry) => entry.id === system)?.score ?? 0
      const dim = isolate && selected !== null && system !== selected && system !== hovered
      const target = system ? statusColors[score < 40 ? 0 : score < 60 ? 1 : score < 80 ? 2 : 3] : unmatchedColor
      object.visible = layers[layer]
      const mats = Array.isArray(object.material) ? object.material : [object.material]
      mats.forEach((raw) => {
        const material = raw as MeshPhysicalMaterial
        const skinColor = material.userData.baseColor as Color
        material.color.lerp(layer === 'skin' ? (xray ? unmatchedColor : skinColor) : target, Math.min(1, delta * 4))
        material.emissive.lerp(layer === 'skin' ? unmatchedColor : target, Math.min(1, delta * 3))
        material.emissiveIntensity += ((system === selected || system === hovered ? 0.65 : score / 100 * 0.25) - material.emissiveIntensity) * Math.min(1, delta * 4)
        const targetOpacity = layer === 'skin' ? (xray ? 0.055 : skinOpacity) * (dim ? 0.25 : 1) : dim ? 0.25 : 1
        material.opacity += (targetOpacity - material.opacity) * Math.min(1, delta * 4)
        material.transparent = targetOpacity < 1
        material.depthWrite = targetOpacity >= 1
      })
    })
  })

  return <primitive object={model} dispose={null}
    onPointerOver={(event: { object: { userData: Record<string, unknown> }; stopPropagation: () => void }) => {
      event.stopPropagation()
      const id = event.object.userData.system as SystemId | null
      if (id) onHover(id)
    }}
    onPointerOut={() => onHover(null)}
    onClick={(event: { object: { userData: Record<string, unknown> }; stopPropagation: () => void }) => {
      event.stopPropagation()
      const id = event.object.userData.system as SystemId | null
      if (id) onSelect(id)
    }}
  />
}
