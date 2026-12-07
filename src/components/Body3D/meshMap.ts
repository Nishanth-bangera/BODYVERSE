import type { SystemId } from '../../engine/types.ts'

export const meshMap: Record<SystemId, RegExp[]> = {
  neural: [/brain/i, /nerve/i, /spinal/i, /cerebr/i],
  cardio: [/heart/i, /aorta/i, /artery/i, /vein/i, /vessel/i],
  resp: [/lung/i, /trachea/i, /bronch/i, /diaphragm/i],
  muscular: [/muscle/i, /biceps/i, /triceps/i, /quadri/i, /glute/i, /pector/i, /deltoid/i, /abdominis/i],
  skeletal: [/bone/i, /skull/i, /spine|vertebra/i, /rib/i, /femur/i, /pelvis/i, /humerus/i, /tibia/i],
  digestive: [/stomach/i, /intestin/i, /liver/i, /colon/i, /pancrea/i, /esophag/i],
}

export const systemForMesh = (name: string): SystemId | null => {
  for (const [system, matchers] of Object.entries(meshMap) as [SystemId, RegExp[]][]) {
    if (matchers.some((matcher) => matcher.test(name))) return system
  }
  return null
}
