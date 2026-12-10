'use client'

import { useEffect, useRef } from 'react'

import globeConfig from '@/lib/globe/config.json'

const GLB_URL = '/lab/net-globe.glb'
const SPIN_RATE = globeConfig.slowSpinPerMs
const START_SPIN = globeConfig.spin
const TILT = globeConfig.tilt
const DRAG_DECAY = 0.92
const DRAG_SENS = 0.005

export default function NetGlobe3DViewer() {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let raf = 0
    let renderer: import('three').WebGLRenderer | null = null
    let resizeObserver: ResizeObserver | null = null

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
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20)
      camera.position.set(0, 0, 4.2)

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setClearColor(0x000000, 0)
      mount.appendChild(renderer.domElement)

      const ambient = new THREE.AmbientLight(0xffffff, 0.55)
      const key = new THREE.DirectionalLight(0xffffff, 0.85)
      key.position.set(2.5, 3, 4)
      scene.add(ambient, key)

      const tiltGroup = new THREE.Group()
      const spinGroup = new THREE.Group()
      tiltGroup.add(spinGroup)
      scene.add(tiltGroup)

      tiltGroup.rotation.x = TILT
      spinGroup.rotation.y = START_SPIN

      const loader = new GLTFLoader()
      loader.load(
        GLB_URL,
        (gltf) => {
          if (disposed) return
          const root = gltf.scene
          root.rotation.x = -Math.PI / 2
          spinGroup.add(root)
        },
        undefined,
        (err) => {
          console.error('Net globe GLB failed to load', err)
        },
      )

      function fit() {
        if (!renderer) return
        const w = mount.clientWidth
        const h = mount.clientHeight
        if (w < 1 || h < 1) return
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }

      resizeObserver = new ResizeObserver(fit)
      resizeObserver.observe(mount)
      fit()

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
      className="net-globe-3d-stage aspect-square w-[min(60vmin,100%)] max-w-full touch-none"
      role="img"
      aria-hidden
    />
  )
}