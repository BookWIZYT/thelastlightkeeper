import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { DefaultXRController, DefaultXRHand, XR, XROrigin, createXRStore, useXR, useXRInputSourceEvent, useXRInputSourceState } from '@react-three/xr'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Group, Plane, Ray, Raycaster, Vector2, Vector3 } from 'three'
import { engine, type InputState } from '../game/engine'
import { useEngineSnapshot } from '../game/useEngine'
import { BossView, DeskAndRoom, Enemies, Lamp, LightBeam, SeedView, Snow, WonderParticles, XRStatusPanel } from './models'
import { GraphicsMessage } from '../components/GraphicsFallback'

export const xrStore = createXRStore()
const groundPlane = new Plane(new Vector3(0, 1, 0), -0.07)
const localRay = new Ray()
const tempPoint = new Vector3()
const tempOrigin = new Vector3()
const tempDirection = new Vector3()
const tempQuaternion = new THREE.Quaternion()

function aimAtEntityOrGround(ray: Ray, output: Vector3) {
  let bestDistance = Infinity
  let found = false
  const s = engine.snapshot
  if (s.boss) {
    tempPoint.set(s.boss.position.x, s.boss.position.y, s.boss.position.z)
    const along = tempPoint.clone().sub(ray.origin).dot(ray.direction)
    if (along > 0 && ray.distanceSqToPoint(tempPoint) < 0.9 * 0.9) {
      output.copy(tempPoint)
      bestDistance = along
      found = true
    }
  }
  for (const enemy of s.enemies) {
    tempPoint.set(enemy.position.x, enemy.position.y, enemy.position.z)
    const along = tempPoint.clone().sub(ray.origin).dot(ray.direction)
    if (along > 0 && along < bestDistance && ray.distanceSqToPoint(tempPoint) < 0.48 * 0.48) {
      output.copy(tempPoint)
      bestDistance = along
      found = true
    }
  }
  if (!found) {
    if (!ray.intersectPlane(groundPlane, output)) output.copy(ray.origin).addScaledVector(ray.direction, 4)
    const radial = Math.hypot(output.x, output.z)
    if (radial > 3.45) {
      output.x *= 3.45 / radial
      output.z *= 3.45 / radial
    }
    output.y = 0.07
  }
  return output
}

function GameInput({ root, presenting }: { root: React.RefObject<Group | null>; presenting: boolean }) {
  const { gl, camera } = useThree()
  const pointer = useRef(new Vector2(0, 0))
  const mouseDown = useRef(false)
  const spaceDown = useRef(false)
  const selectDown = useRef(false)
  const squeezeDown = useRef(false)
  const raycaster = useRef(new Raycaster())
  const aim = useRef(new Vector3(0, 0.07, 0))
  const right = useXRInputSourceState('controller', 'right')
  const left = useXRInputSourceState('controller', 'left')
  const rightHand = useXRInputSourceState('hand', 'right')
  const leftHand = useXRInputSourceState('hand', 'left')
  useXRInputSourceEvent('all', 'selectstart', () => {
    if (presenting) {
      const phase = engine.snapshot.phase
      if (phase === 'chapterComplete') { engine.continueStory(); selectDown.current = false; return }
      if (phase === 'victory') { engine.startEndless(); selectDown.current = false; return }
      if (phase === 'gameover') { engine.retryChapter(); selectDown.current = false; return }
      if (phase === 'intro') { engine.startStory(); selectDown.current = false; return }
    }
    selectDown.current = true
  }, [presenting])
  useXRInputSourceEvent('all', 'selectend', () => { selectDown.current = false }, [])
  useXRInputSourceEvent('all', 'select', () => { selectDown.current = false }, [])

  useEffect(() => {
    const element = gl.domElement
    const move = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect()
      pointer.current.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1)
    }
    const down = (event: PointerEvent) => {
      if (event.button === 0) { mouseDown.current = true; move(event) }
    }
    const up = () => { mouseDown.current = false }
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      engine.setFocus(engine.snapshot.focus + Math.sign(event.deltaY) * 0.07)
    }
    const keyDown = (event: KeyboardEvent) => {
      if (event.code === 'Space') { spaceDown.current = true; event.preventDefault() }
      if (event.repeat) return
      if (event.code === 'Digit1') engine.setLens('bloom')
      if (event.code === 'Digit2') engine.setLens('focus')
      if (event.code === 'Digit3') engine.setLens('aurora')
      if (event.code === 'KeyQ' || event.code === 'KeyE') engine.cycleLens()
      if (event.code === 'Escape' || event.code === 'KeyP') engine.setPaused(!engine.snapshot.paused)
    }
    const keyUp = (event: KeyboardEvent) => { if (event.code === 'Space') spaceDown.current = false }
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    element.addEventListener('pointerleave', up)
    element.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    return () => {
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      element.removeEventListener('pointerleave', up)
      element.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
    }
  }, [gl])

  useFrame((_, delta) => {
    let active = false
    if (presenting) {
      const controller = right || left
      const hand = rightHand || leftHand
      const object = controller?.object || hand?.object
      if (object && root.current) {
        object.getWorldPosition(tempOrigin)
        object.getWorldQuaternion(tempQuaternion)
        tempDirection.set(0, 0, -1).applyQuaternion(tempQuaternion).normalize()
        root.current.updateWorldMatrix(true, false)
        const inverse = root.current.matrixWorld.clone().invert()
        tempOrigin.applyMatrix4(inverse)
        tempDirection.transformDirection(inverse)
        localRay.set(tempOrigin, tempDirection)
        aimAtEntityOrGround(localRay, aim.current)
      }
      const rightTrigger = right?.gamepad['xr-standard-trigger']?.button || 0
      const leftTrigger = left?.gamepad['xr-standard-trigger']?.button || 0
      active = rightTrigger > 0.12 || leftTrigger > 0.12 || selectDown.current
      const squeeze = (right?.gamepad['xr-standard-squeeze']?.button || 0) > 0.65 || (left?.gamepad['xr-standard-squeeze']?.button || 0) > 0.65
      if (squeeze && !squeezeDown.current) engine.cycleLens()
      squeezeDown.current = squeeze
      const stick = right?.gamepad['xr-standard-thumbstick'] || left?.gamepad['xr-standard-thumbstick']
      if (stick?.yAxis && Math.abs(stick.yAxis) > 0.15) engine.setFocus(engine.snapshot.focus - stick.yAxis * delta * 0.65)
    } else {
      raycaster.current.setFromCamera(pointer.current, camera)
      aimAtEntityOrGround(raycaster.current.ray, aim.current)
      active = mouseDown.current || spaceDown.current
    }
    const input: InputState = {
      active,
      target: { x: aim.current.x, y: aim.current.y, z: aim.current.z },
    }
    engine.update(delta, input)
  })
  return null
}

function CameraRig({ presenting }: { presenting: boolean }) {
  const { camera } = useThree()
  const pointer = useRef(new Vector2())
  useEffect(() => {
    const move = (event: PointerEvent) => pointer.current.set(event.clientX / window.innerWidth * 2 - 1, event.clientY / window.innerHeight * 2 - 1)
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])
  useFrame(() => {
    if (presenting) return
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, 5.15 + pointer.current.x * 0.2, 0.025)
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, 4.25 - pointer.current.y * 0.12, 0.025)
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, 6.55, 0.025)
    camera.lookAt(0, 0.4, 0)
  })
  return null
}

function World() {
  const snapshot = useEngineSnapshot()
  const presenting = useXR(state => state.session !== undefined)
  const root = useRef<Group>(null)
  useFrame(() => {
    if (!root.current) return
    const scale = presenting ? 0.5 : 1
    root.current.scale.lerp(new Vector3(scale, scale, scale), 0.12)
    root.current.position.lerp(presenting ? new Vector3(0, 0.85, -1.6) : new Vector3(0, 0, 0), 0.12)
  })
  return <>
    <CameraRig presenting={presenting} />
    <XROrigin />
    <DefaultXRController />
    <DefaultXRHand />
    <group ref={root}>
      <DeskAndRoom />
      <Lamp />
      <LightBeam />
      {snapshot.seeds.map(seed => <SeedView key={seed.id} seed={seed} />)}
      <Enemies />
      <BossView />
      <WonderParticles />
      <Snow />
      <XRStatusPanel visible={presenting && snapshot.phase !== 'intro'} />
      <GameInput root={root} presenting={presenting} />
    </group>
  </>
}

function GraphicsGuard({ onChange }: { onChange: (message: string) => void }) {
  const { gl } = useThree()
  useEffect(() => {
    const canvas = gl.domElement
    const lost = (event: Event) => {
      event.preventDefault()
      onChange('The browser interrupted the graphics context. This can happen when a device runs low on GPU memory or another 3D tab takes control of the graphics card.')
    }
    const restored = () => onChange('')
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [gl, onChange])
  return null
}

export function Experience() {
  const [graphicsError, setGraphicsError] = useState('')
  const [compatibility] = useState(() => {
    try { return localStorage.getItem('lightkeeper-compatibility') === 'true' } catch { return false }
  })
  const [webGLAvailable] = useState(() => {
    try {
      const testCanvas = document.createElement('canvas')
      return !!testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false })
    } catch { return false }
  })
  if (!webGLAvailable) return <GraphicsMessage title="WebGL 2 is unavailable." detail="This experience needs hardware-accelerated WebGL 2. Enable graphics acceleration in your browser, close other 3D tabs, or open it in the current Meta Quest Browser." />
  return <div className="relative h-full w-full">
    <Canvas
      shadows={!compatibility}
      dpr={compatibility ? 1 : [1, 1.35]}
      camera={{ position: [5.15, 4.25, 6.55], fov: 44, near: 0.05, far: 70 }}
      gl={{ antialias: !compatibility, alpha: false, powerPreference: 'default', stencil: false }}
      fallback={<GraphicsMessage title="The 3D canvas couldn’t be created." detail="The browser did not provide a usable graphics context. Compatibility mode reduces rendering pressure; immersive play still requires WebXR support." />}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 0.92
        gl.outputColorSpace = THREE.SRGBColorSpace
        gl.shadowMap.type = THREE.PCFSoftShadowMap
      }}
    >
      <GraphicsGuard onChange={setGraphicsError} />
      <XR store={xrStore}>
        <color attach="background" args={['#101c20']} />
        <fog attach="fog" args={['#101c20', 10, 25]} />
        <ambientLight intensity={0.68} color="#b9c9c5" />
        <hemisphereLight args={['#b8d4dc', '#382d27', 0.8]} />
        <directionalLight position={[3.5, 7, 4]} intensity={1.6} color="#d7e4dc" castShadow={!compatibility} shadow-mapSize={compatibility ? [512, 512] : [1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-0.0004} />
        <directionalLight position={[-4, 3, -2]} intensity={0.55} color="#668fa5" />
        <World />
      </XR>
    </Canvas>
    {graphicsError && <GraphicsMessage title="The graphics context was interrupted." detail={graphicsError} />}
  </div>
}
