'use client'

import { useEffect, useRef } from 'react'

import globeConfig from '@/lib/globe/config.json'

const GLB_URL = '/lab/net-globe.glb'
const SPIN_RATE = globeConfig.slowSpinPerMs
const START_SPIN = globeConfig.spin
const TILT = globeConfig.tilt
const DRAG_DECAY = 0.92
const DRAG_SENS = 0.005
const CAMERA_FOV_DEG = 32
/** Margin on bounding-sphere fit (~55–60% of the smaller viewport axis). */
const FIT_MARGIN = 1.6

function fitCameraDistance(
  radius: number,
  aspect: number,
  vFovDeg: number,
  margin: number,
): number {
  const vFov = (vFovDeg * Math.PI) / 180
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect)
  const limitingFov = Math.min(vFov, hFov)
  return (radius / Math.sin(limitingFov / 2)) * margin
}

export default function NetGlobe3DViewer() {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let raf = 0
    let renderer: import('three').WebGLRenderer | null = null
    let resizeObserver: ResizeObserver | null = null
    let fitCamera: (() => void) | null = null

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let autoSpin = START_SPIN
    let dragYaw = 0
    let dragPitch = 0
    let pointerId: number | null = null
    let lastX = 0
    let lastY = 0
    let lastT = performance.now()
    let removePointerHandlers: (() => void) | null = null

    void (async () => {
      const mount = host
      const THREE = await import('three')
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
      if (disposed || !mount) return

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, 1, 0.1, 200)
      let boundsRadius = 0

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setClearColor(0x000000, 0)
      renderer.domElement.className = 'block h-full w-full max-h-full max-w-full'
      mount.appendChild(renderer.domElement)

      const ambient = new THREE.AmbientLight(0xffffff, 0.55)
      const key = new THREE.DirectionalLight(0xffffff, 0.85)
      key.position.set(2.5, 3, 4)
      scene.add(ambient, key)

      const tiltGroup = new THREE.Group()
      const spinGroup = new THREE.Group()
      const content = new THREE.Group()
      tiltGroup.add(spinGroup)
      spinGroup.add(content)
      scene.add(tiltGroup)

      tiltGroup.rotation.x = TILT
      spinGroup.rotation.y = START_SPIN


      function placeCamera() {
        if (!renderer || boundsRadius <= 0) return
        const w = mount.clientWidth
        const h = mount.clientHeight
        if (w < 1 || h < 1) return
        const aspect = w / h
        const distance = fitCameraDistance(boundsRadius, aspect, CAMERA_FOV_DEG, FIT_MARGIN)
        camera.aspect = aspect
        camera.position.set(0, 0, distance)
        camera.near = Math.max(0.01, distance / 50)
        camera.far = distance * 50
        camera.updateProjectionMatrix()
        camera.lookAt(0, 0, 0)
      }

      fitCamera = () => {
        if (!renderer) return
        const w = mount.clientWidth
        const h = mount.clientHeight
        if (w < 1 || h < 1) return
        renderer.setSize(w, h, false)
        placeCamera()
      }

      const loader = new GLTFLoader()
      loader.load(
        GLB_URL,
        (gltf) => {
          if (disposed) return
          const root = gltf.scene
          root.rotation.x = -Math.PI / 2
          const boundsProbe = new THREE.Group()
          boundsProbe.add(root)
          const box = new THREE.Box3().setFromObject(boundsProbe)
          const center = box.getCenter(new THREE.Vector3())
          const size = box.getSize(new THREE.Vector3())
          root.position.sub(center)
          boundsRadius = Math.max(size.x, size.y, size.z) / 2
          boundsProbe.remove(root)
          content.add(root)
          fitCamera?.()
        },
        undefined,
        (err) => {
          console.error('Net globe GLB failed to load', err)
        },
      )

      resizeObserver = new ResizeObserver(() => fitCamera?.())
      resizeObserver.observe(mount)
      fitCamera()

      function onPointerDown(e: PointerEvent) {
        if (pointerId !== null) return
        pointerId = e.pointerId
        lastX = e.clientX
        lastY = e.clientY
        mount.setPointerCapture(e.pointerId)
      }

      function onPointerMove(e: PointerEvent) {
        if (pointerId !== e.pointerId) return
        const dx = e.clientX - lastX
        const dy = e.clientY - lastY
        lastX = e.clientX
        lastY = e.clientY
        dragYaw += dx * DRAG_SENS
        dragPitch += dy * DRAG_SENS
      }

      function onPointerUp(e: PointerEvent) {
        if (pointerId !== e.pointerId) return
        pointerId = null
        try {
          mount.releasePointerCapture(e.pointerId)
        } catch {
          /* already released */
        }
      }

      mount.addEventListener('pointerdown', onPointerDown)
      mount.addEventListener('pointermove', onPointerMove)
      mount.addEventListener('pointerup', onPointerUp)
      mount.addEventListener('pointercancel', onPointerUp)

      function tick(now: number) {
        raf = requestAnimationFrame(tick)
        const dt = now - lastT
        lastT = now

        if (!reduced) {
          autoSpin += dt * SPIN_RATE
        }

        dragYaw *= DRAG_DECAY
        dragPitch *= DRAG_DECAY
        if (Math.abs(dragYaw) < 1e-5) dragYaw = 0
        if (Math.abs(dragPitch) < 1e-5) dragPitch = 0

        spinGroup.rotation.y = autoSpin + dragYaw
        tiltGroup.rotation.x = TILT + dragPitch

        renderer?.render(scene, camera)
      }

      raf = requestAnimationFrame(tick)

      removePointerHandlers = () => {
        mount.removeEventListener('pointerdown', onPointerDown)
        mount.removeEventListener('pointermove', onPointerMove)
        mount.removeEventListener('pointerup', onPointerUp)
        mount.removeEventListener('pointercancel', onPointerUp)
      }
    })()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      removePointerHandlers?.()
      resizeObserver?.disconnect()
      if (renderer) {
        renderer.dispose()
        renderer.domElement.remove()
        renderer = null
      }
    }
  }, [])

  return (
    <div
      ref={hostRef}
      className="net-globe-3d-stage h-full min-h-0 w-full min-w-0 touch-none overflow-hidden"
      role="img"
      aria-hidden
    />
  )
}