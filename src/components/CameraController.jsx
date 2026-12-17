import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { STEM } from '../utils/petalCoordinates'

const DEG = Math.PI / 180
const FLOWER_HEAD = new THREE.Vector3(STEM.P3.x, STEM.P3.y + 0.45, STEM.P3.z)

/**
 * Scripted cinematography while the flower grows (values tweened by the master timeline),
 * then hands over to mouse/touch orbit + zoom centered on the flower head.
 */
export default function CameraController({ cam, uniforms, free }) {
  const { camera, size } = useThree()
  const controls = useRef()
  const target = useRef(new THREE.Vector3(0, 1, 0))
  const retargeting = useRef(false)
  const curve = useMemo(() => new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  const view = useMemo(() => new URLSearchParams(window.location.search).get('view')?.split(',').map(Number), [])

  useFrame((_, dt) => {
    if (free) {
      if (retargeting.current && controls.current) {
        const k = 1 - Math.exp(-3.6 * Math.min(dt, 0.05))
        controls.current.target.lerp(FLOWER_HEAD, k)
        controls.current.update()
        if (controls.current.target.distanceTo(FLOWER_HEAD) < 0.02) {
          controls.current.target.copy(FLOWER_HEAD)
          controls.current.update()
          retargeting.current = false
        }
      }
      if (camera.position.y < 0.4) camera.position.y = 0.4
      return
    }
    if (view) Object.assign(cam, { radius: view[0], az: view[1], el: view[2], ty: view[3], follow: 0 })
    // follow the bud as the stem lifts it; keep the whole sculpture in frame on any aspect
    curve.getPoint(uniforms.uGrow.value, tmp)
    tmp.y += 0.3 + 0.5 * uniforms.uBudScale.value
    const fixed = new THREE.Vector3(0, cam.ty, 0)
    target.current.copy(fixed).lerp(tmp, cam.follow)
    const aspect = size.width / size.height
    const r = cam.radius / Math.min(1, aspect * 0.95)
    const az = cam.az * DEG, el = cam.el * DEG
    camera.position.set(
      target.current.x + r * Math.cos(el) * Math.sin(az),
      Math.max(0.25, target.current.y + r * Math.sin(el)),
      target.current.z + r * Math.cos(el) * Math.cos(az)
    )
    camera.lookAt(target.current)
  })

  useEffect(() => {
    if (free && controls.current) {
      controls.current.target.copy(target.current)
      controls.current.update()
      retargeting.current = true
    } else {
      retargeting.current = false
    }
  }, [free])

  return (
    <OrbitControls
      ref={controls}
      enabled={free}
      enableDamping
      dampingFactor={0.06}
      autoRotate={free}
      autoRotateSpeed={0.35}
      minDistance={0.9}
      maxDistance={32}
      maxPolarAngle={Math.PI * 0.62}
      enablePan
      screenSpacePanning
      zoomSpeed={1.1}
    />
  )
}
