import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { AdditiveBlending, BackSide, CanvasTexture, Color, DoubleSide, Group, InstancedMesh, Material, Mesh, MeshBasicMaterial, Object3D, Points, Quaternion, Vector3 } from 'three'
import { engine, type Enemy, type Seed } from '../game/engine'

const Y = new Vector3(0, 1, 0)
const NEG_Y = new Vector3(0, -1, 0)
const tmpV = new Vector3()
const tmpQ = new Quaternion()
const tmpColor = new Color()
const dummy = new Object3D()
const lensColors = { bloom: '#ffd59a', focus: '#a9edff', aurora: '#c7a5ff' }

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const w = Math.max(0, width)
  const h = Math.max(0, height)
  const r = Math.max(0, Math.min(radius, w / 2, h / 2))
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function vec(a: { x: number; y: number; z: number }) { return new Vector3(a.x, a.y, a.z) }

export function Rod({ start, end, radius = 0.04, color = '#806b51', metalness = 0.1 }: {
  start: [number, number, number]; end: [number, number, number]; radius?: number; color?: string; metalness?: number
}) {
  const data = useMemo(() => {
    const a = new Vector3(...start)
    const b = new Vector3(...end)
    const direction = b.clone().sub(a)
    return { position: a.add(b).multiplyScalar(0.5), length: direction.length(), quaternion: new Quaternion().setFromUnitVectors(Y, direction.normalize()) }
  }, [start, end])
  return <mesh position={data.position} quaternion={data.quaternion} castShadow>
    <cylinderGeometry args={[radius, radius, data.length, 12]} />
    <meshStandardMaterial color={color} metalness={metalness} roughness={0.38} />
  </mesh>
}

function makeWoodTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512; canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#493629'; ctx.fillRect(0, 0, 512, 512)
  let seed = 43
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (let i = 0; i < 95; i++) {
    const y = random() * 512
    ctx.strokeStyle = `rgba(${90 + random() * 40},${59 + random() * 25},${35 + random() * 18},${0.12 + random() * 0.2})`
    ctx.lineWidth = 0.5 + random() * 2
    ctx.beginPath(); ctx.moveTo(0, y)
    for (let x = 0; x <= 512; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.025 + i) * (2 + random() * 3))
    ctx.stroke()
  }
  for (let i = 0; i < 9; i++) {
    const x = random() * 512, y = random() * 512
    ctx.strokeStyle = 'rgba(25,15,10,.25)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.ellipse(x, y, 12 + random() * 22, 3 + random() * 6, 0, 0, Math.PI * 2); ctx.stroke()
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(2.4, 1.5)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function DeskAndRoom() {
  const wood = useMemo(makeWoodTexture, [])
  const snow = useRef<Mesh>(null)
  useFrame(() => {
    if (snow.current) (snow.current.material as THREE.MeshStandardMaterial).color.lerp(tmpColor.set(engine.snapshot.phase === 'intro' ? '#aaa79e' : '#bed3d5'), 0.035)
  })
  return <group>
    <mesh position={[0, -0.25, 0]} receiveShadow castShadow>
      <boxGeometry args={[8, 0.38, 5.5]} />
      <meshStandardMaterial map={wood} color="#8a6b51" roughness={0.72} metalness={0.02} />
    </mesh>
    <mesh position={[0, -0.045, 0]} receiveShadow>
      <boxGeometry args={[7.85, 0.035, 5.35]} />
      <meshStandardMaterial map={wood} color="#9a795b" roughness={0.62} />
    </mesh>
    {[[-3.5, -2.05, -2.25], [3.5, -2.05, -2.25], [-3.5, -2.05, 2.25], [3.5, -2.05, 2.25]].map((p, i) => <mesh key={i} position={p as [number, number, number]} castShadow>
      <boxGeometry args={[0.28, 3.5, 0.28]} /><meshStandardMaterial map={wood} color="#5c4433" roughness={0.8} />
    </mesh>)}
    <mesh ref={snow} position={[0, 0.015, 0]} receiveShadow>
      <cylinderGeometry args={[2.72, 2.75, 0.075, 96]} />
      <meshStandardMaterial color="#bed3d5" roughness={0.84} metalness={0.03} />
    </mesh>
    <mesh position={[0, -0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[2.72, 2.79, 96]} />
      <meshStandardMaterial color="#7d8f8e" metalness={0.35} roughness={0.48} />
    </mesh>
    <group position={[2.95, 0.22, 1.42]} rotation={[0, -0.25, 0]}>
      <mesh castShadow><cylinderGeometry args={[0.27, 0.23, 0.45, 32, 1, true]} /><meshStandardMaterial color="#a8b4aa" roughness={0.35} side={DoubleSide} /></mesh>
      <mesh position={[0, -0.21, 0]}><cylinderGeometry args={[0.23, 0.23, 0.035, 32]} /><meshStandardMaterial color="#8f9e94" roughness={0.4} /></mesh>
      <mesh position={[0.27, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.17, 0.045, 10, 24, Math.PI * 1.65]} /><meshStandardMaterial color="#a8b4aa" roughness={0.35} /></mesh>
      <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.225, 0.225, 0.015, 32]} /><meshStandardMaterial color="#39271e" roughness={0.25} /></mesh>
    </group>
    <group position={[2.6, 0.05, -1.45]} rotation={[0, 0.18, 0]}>
      <mesh castShadow><boxGeometry args={[1.35, 0.09, 0.9]} /><meshStandardMaterial color="#283f43" roughness={0.72} /></mesh>
      <mesh position={[0, 0.055, 0]}><boxGeometry args={[1.28, 0.055, 0.85]} /><meshStandardMaterial color="#d1c9ae" roughness={0.92} /></mesh>
      <mesh position={[0, 0.09, 0]}><boxGeometry args={[1.34, 0.025, 0.9]} /><meshStandardMaterial color="#35565a" roughness={0.7} /></mesh>
      {[-0.25, -0.08, 0.09, 0.26].map((z, i) => <mesh key={i} position={[0.1, 0.105, z]}><boxGeometry args={[0.72 - i * 0.09, 0.003, 0.008]} /><meshBasicMaterial color="#82918a" /></mesh>)}
    </group>
    <Rod start={[1.45, 0.11, -1.65]} end={[2.15, 0.11, -1.85]} radius={0.025} color="#c68b45" />
    <group position={[1.65, 2.45, -4.05]}>
      <mesh><boxGeometry args={[2.65, 2.5, 0.12]} /><meshStandardMaterial color="#332b2b" roughness={0.9} /></mesh>
      <mesh position={[0, 0, 0.07]}><planeGeometry args={[2.35, 2.2]} /><meshStandardMaterial color="#102636" emissive="#142c42" emissiveIntensity={0.35} roughness={0.3} /></mesh>
      <mesh position={[0.65, 0.55, 0.09]}><circleGeometry args={[0.28, 40]} /><meshBasicMaterial color="#d6e2d5" /></mesh>
      <mesh position={[0, 0, 0.11]}><boxGeometry args={[0.075, 2.3, 0.08]} /><meshStandardMaterial color="#5d5046" roughness={0.8} /></mesh>
      <mesh position={[0, 0, 0.11]}><boxGeometry args={[2.45, 0.075, 0.08]} /><meshStandardMaterial color="#5d5046" roughness={0.8} /></mesh>
      {[[-0.7, 0.55], [-0.45, -0.4], [0.45, -0.65], [0.85, -0.1], [-0.9, -0.75]].map(([x, y], i) => <mesh key={i} position={[x, y, 0.1]}><circleGeometry args={[0.012 + (i % 2) * 0.008, 8]} /><meshBasicMaterial color="#d4edf2" /></mesh>)}
    </group>
    <mesh position={[0, 2, -4.18]} receiveShadow><boxGeometry args={[12, 7, 0.2]} /><meshStandardMaterial color="#27292a" roughness={0.96} /></mesh>
    <mesh position={[0, -3.85, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><meshStandardMaterial color="#242322" roughness={0.95} /></mesh>
  </group>
}

export function Lamp() {
  const shade = useRef<Group>(null)
  const bulb = useRef<Mesh>(null)
  const point = useRef<THREE.PointLight>(null)
  const source = engine.source
  useFrame(() => {
    const s = engine.snapshot
    if (shade.current) {
      const direction = vec(s.target).sub(vec(source)).normalize()
      shade.current.quaternion.slerp(tmpQ.setFromUnitVectors(NEG_Y, direction), 0.2)
    }
    if (bulb.current) {
      const mat = bulb.current.material as THREE.MeshStandardMaterial
      mat.emissiveIntensity = s.active ? 1.8 : s.phase === 'intro' ? 0.05 : 0.38
    }
    if (point.current) point.current.intensity = s.active ? 3.2 : s.phase === 'intro' ? 0 : 0.3
  })
  return <group>
    <mesh position={[source.x - 0.25, 0.11, source.z]} castShadow receiveShadow>
      <cylinderGeometry args={[0.58, 0.64, 0.2, 48]} /><meshStandardMaterial color="#183f3b" metalness={0.45} roughness={0.3} />
    </mesh>
    <mesh position={[source.x - 0.25, 0.22, source.z]}><cylinderGeometry args={[0.42, 0.5, 0.055, 48]} /><meshStandardMaterial color="#b28a4d" metalness={0.8} roughness={0.28} /></mesh>
    <mesh position={[source.x + 0.1, 0.25, source.z + 0.12]}><cylinderGeometry args={[0.075, 0.075, 0.055, 20]} /><meshStandardMaterial color="#d3b373" metalness={0.75} roughness={0.25} /></mesh>
    <Rod start={[source.x - 0.25, 0.22, source.z]} end={[source.x - 0.48, 1.42, source.z - 0.04]} radius={0.055} color="#a9854d" metalness={0.85} />
    <Rod start={[source.x - 0.03, 0.22, source.z]} end={[source.x - 0.26, 1.42, source.z - 0.04]} radius={0.035} color="#274e47" metalness={0.55} />
    <mesh position={[source.x - 0.37, 1.43, source.z - 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.15, 0.15, 0.24, 24]} /><meshStandardMaterial color="#b18b50" metalness={0.82} roughness={0.27} /></mesh>
    <mesh position={[source.x - 0.37, 1.43, source.z + 0.09]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.065, 0.065, 0.035, 20]} /><meshStandardMaterial color="#d2bd8a" metalness={0.9} roughness={0.2} /></mesh>
    <Rod start={[source.x - 0.46, 1.5, source.z - 0.04]} end={[source.x - 0.05, 2.66, source.z]} radius={0.055} color="#a9854d" metalness={0.85} />
    <Rod start={[source.x - 0.22, 1.43, source.z - 0.04]} end={[source.x + 0.16, 2.57, source.z]} radius={0.035} color="#274e47" metalness={0.55} />
    <group ref={shade} position={[source.x, source.y, source.z]}>
      <mesh castShadow><coneGeometry args={[0.49, 0.66, 48, 1, true]} /><meshStandardMaterial color="#1d5149" metalness={0.48} roughness={0.26} side={DoubleSide} /></mesh>
      <mesh scale={0.96}><coneGeometry args={[0.49, 0.66, 48, 1, true]} /><meshStandardMaterial color="#efe2bd" emissive="#ffdca0" emissiveIntensity={0.12} roughness={0.52} side={BackSide} /></mesh>
      <mesh position={[0, -0.325, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.47, 0.022, 10, 48]} /><meshStandardMaterial color="#c09a59" metalness={0.82} roughness={0.24} /></mesh>
      <mesh ref={bulb} position={[0, -0.22, 0]}><sphereGeometry args={[0.13, 24, 16]} /><meshStandardMaterial color="#fff0c9" emissive="#ffd48a" emissiveIntensity={0.1} roughness={0.22} /></mesh>
      <pointLight ref={point} position={[0, -0.32, 0]} color="#ffd5a0" distance={5.5} decay={2} intensity={0} />
    </group>
    <mesh position={[source.x - 0.48, 0.035, source.z + 0.48]} rotation={[-Math.PI / 2, 0, 0.3]}><planeGeometry args={[0.65, 0.18]} /><meshStandardMaterial color="#d4c9a6" roughness={0.9} /></mesh>
  </group>
}

export function LightBeam() {
  const cone = useRef<Mesh>(null)
  const inner = useRef<Mesh>(null)
  const spot = useRef<THREE.SpotLight>(null)
  const target = useRef<Object3D>(null)
  const pool = useRef<Mesh>(null)
  useFrame(() => {
    const s = engine.snapshot
    const source = vec(engine.source)
    const aim = vec(s.target)
    const direction = aim.clone().sub(source)
    const length = Math.max(0.2, direction.length())
    direction.normalize()
    const midpoint = source.clone().addScaledVector(direction, length * 0.5)
    const quaternion = new Quaternion().setFromUnitVectors(NEG_Y, direction)
    const radius = engine.beamRadius()
    for (const mesh of [cone.current, inner.current]) {
      if (!mesh) continue
      mesh.visible = s.active
      mesh.position.copy(midpoint)
      mesh.quaternion.copy(quaternion)
    }
    if (cone.current) cone.current.scale.set(radius, length, radius)
    if (inner.current) inner.current.scale.set(radius * 0.46, length * 0.99, radius * 0.46)
    const color = lensColors[s.lens]
    if (cone.current) (cone.current.material as MeshBasicMaterial).color.set(color)
    if (inner.current) (inner.current.material as MeshBasicMaterial).color.set(color)
    if (spot.current && target.current) {
      spot.current.intensity = s.active ? 24 : 0
      spot.current.color.set(color)
      spot.current.angle = Math.atan(radius / length)
      target.current.position.copy(aim)
      spot.current.target = target.current
    }
    if (pool.current) {
      pool.current.visible = s.active && aim.y < 0.35
      pool.current.position.set(aim.x, 0.075, aim.z)
      pool.current.scale.setScalar(radius)
      ;(pool.current.material as MeshBasicMaterial).color.set(color)
    }
  })
  return <group>
    <mesh ref={cone} renderOrder={3}><coneGeometry args={[1, 1, 48, 1, true]} /><meshBasicMaterial color="#ffd59a" transparent opacity={0.055} depthWrite={false} side={DoubleSide} blending={AdditiveBlending} /></mesh>
    <mesh ref={inner} renderOrder={4}><coneGeometry args={[1, 1, 32, 1, true]} /><meshBasicMaterial color="#ffe8bd" transparent opacity={0.035} depthWrite={false} side={DoubleSide} blending={AdditiveBlending} /></mesh>
    <spotLight ref={spot} position={[engine.source.x, engine.source.y, engine.source.z]} intensity={0} distance={8} decay={1.7} penumbra={0.72} castShadow={false} />
    <object3D ref={target} />
    <mesh ref={pool} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><ringGeometry args={[0.82, 1, 48]} /><meshBasicMaterial color="#ffd59a" transparent opacity={0.48} depthWrite={false} blending={AdditiveBlending} /></mesh>
  </group>
}

function Pine({ lit }: { lit: boolean }) {
  return <group>
    <mesh position={[0, 0.27, 0]} castShadow><cylinderGeometry args={[0.075, 0.105, 0.55, 9]} /><meshStandardMaterial color="#594638" roughness={0.95} /></mesh>
    {[[0.48, 0.43, 0.55], [0.76, 0.34, 0.48], [1.01, 0.25, 0.4]].map(([y, r, h], i) => <group key={i}>
      <mesh position={[0, y, 0]} castShadow><coneGeometry args={[r, h, 11]} /><meshStandardMaterial color={lit ? '#245f52' : '#41504d'} roughness={0.85} /></mesh>
      <mesh position={[0, y + h * 0.23, 0]}><coneGeometry args={[r * 0.8, h * 0.45, 11]} /><meshStandardMaterial color={lit ? '#d5e6df' : '#899492'} roughness={0.9} /></mesh>
    </group>)}
    {lit && [[0.22, 0.52, 0.1], [-0.18, 0.73, 0.16], [0.1, 0.9, -0.12]].map((p, i) => <mesh key={i} position={p as [number, number, number]}><sphereGeometry args={[0.035, 10, 8]} /><meshStandardMaterial color={i === 1 ? '#9edff0' : '#f4c679'} emissive={i === 1 ? '#5db5cc' : '#d99b42'} emissiveIntensity={0.8} /></mesh>)}
  </group>
}

function Cabin({ lit }: { lit: boolean }) {
  return <group>
    <mesh position={[0, 0.28, 0]} castShadow><boxGeometry args={[0.67, 0.54, 0.58]} /><meshStandardMaterial color={lit ? '#8b5e42' : '#555553'} roughness={0.9} /></mesh>
    {[0.09, 0.25, 0.41].map((y, i) => <mesh key={i} position={[0, y, 0.302]}><boxGeometry args={[0.69, 0.018, 0.018]} /><meshStandardMaterial color="#4d392f" roughness={1} /></mesh>)}
    <mesh position={[0, 0.67, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[0.58, 0.42, 4]} /><meshStandardMaterial color="#374a4b" roughness={0.8} /></mesh>
    <mesh position={[0, 0.75, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[0.51, 0.27, 4]} /><meshStandardMaterial color="#cfddda" roughness={0.95} /></mesh>
    <mesh position={[0.2, 0.85, -0.1]}><boxGeometry args={[0.11, 0.36, 0.11]} /><meshStandardMaterial color="#604b41" roughness={0.9} /></mesh>
    <mesh position={[-0.18, 0.3, 0.298]}><planeGeometry args={[0.19, 0.22]} /><meshStandardMaterial color={lit ? '#ffd88c' : '#273133'} emissive={lit ? '#ffbd5c' : '#000000'} emissiveIntensity={lit ? 1.15 : 0} /></mesh>
    <mesh position={[-0.18, 0.3, 0.305]}><boxGeometry args={[0.018, 0.23, 0.01]} /><meshBasicMaterial color="#6b4b32" /></mesh>
    <mesh position={[-0.18, 0.3, 0.305]}><boxGeometry args={[0.2, 0.018, 0.01]} /><meshBasicMaterial color="#6b4b32" /></mesh>
    <mesh position={[0.19, 0.22, 0.3]}><planeGeometry args={[0.18, 0.4]} /><meshStandardMaterial color="#49372d" roughness={0.85} /></mesh>
    <mesh position={[0.235, 0.22, 0.315]}><sphereGeometry args={[0.018, 8, 6]} /><meshStandardMaterial color="#c5a361" metalness={0.7} /></mesh>
  </group>
}

function Bloom({ lit }: { lit: boolean }) {
  return <group>
    <Rod start={[0, 0, 0]} end={[0, 0.68, 0]} radius={0.025} color={lit ? '#4e8b69' : '#53615c'} />
    <Rod start={[0, 0.25, 0]} end={[0.22, 0.46, 0]} radius={0.015} color={lit ? '#4e8b69' : '#53615c'} />
    <mesh position={[-0.1, 0.3, 0]} rotation={[0, 0, -0.6]}><sphereGeometry args={[0.12, 12, 8]} /><meshStandardMaterial color={lit ? '#5d9975' : '#59645f'} roughness={0.8} /></mesh>
    <group position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[Math.cos(i / 7 * Math.PI * 2) * 0.16, Math.sin(i / 7 * Math.PI * 2) * 0.16, 0]} scale={[1, 1.6, 0.45]}><sphereGeometry args={[0.105, 14, 10]} /><meshStandardMaterial color={lit ? (i % 2 ? '#a9dbe0' : '#d4c2e8') : '#717b7b'} emissive={lit ? '#648ca0' : '#000000'} emissiveIntensity={lit ? 0.22 : 0} roughness={0.58} /></mesh>)}
      <mesh position={[0, 0, 0.05]}><sphereGeometry args={[0.105, 16, 12]} /><meshStandardMaterial color={lit ? '#ffe09b' : '#6f7168'} emissive={lit ? '#d8a34f' : '#000000'} emissiveIntensity={lit ? 0.75 : 0} /></mesh>
    </group>
  </group>
}

function Pond({ lit }: { lit: boolean }) {
  return <group>
    <mesh position={[0, 0.04, 0]}><cylinderGeometry args={[0.57, 0.62, 0.08, 40]} /><meshStandardMaterial color={lit ? '#76b7c5' : '#59686c'} metalness={0.25} roughness={lit ? 0.16 : 0.7} transparent opacity={0.92} /></mesh>
    <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.45, 0.56, 40]} /><meshStandardMaterial color="#d4e2dd" roughness={0.85} /></mesh>
    {[[0.12, 0.11, 0.05], [-0.2, 0.11, 0.12], [0.04, 0.11, -0.22]].map((p, i) => <mesh key={i} position={p as [number, number, number]} rotation={[-Math.PI / 2, 0, i]}><ringGeometry args={[0.06 + i * 0.025, 0.067 + i * 0.025, 24, 1, 0, Math.PI * 1.4]} /><meshBasicMaterial color={lit ? '#d9f5f2' : '#879294'} transparent opacity={0.7} /></mesh>)}
    {lit && <mesh position={[0, 0.28, 0]}><octahedronGeometry args={[0.065, 0]} /><meshStandardMaterial color="#d7f7ff" emissive="#73c9dd" emissiveIntensity={0.85} /></mesh>}
  </group>
}

function Orrery({ lit }: { lit: boolean }) {
  const rings = useRef<Group>(null)
  useFrame((_, dt) => { if (rings.current && lit) rings.current.rotation.y += dt * 0.5 })
  return <group>
    <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.3, 0.38, 0.25, 24]} /><meshStandardMaterial color="#796849" metalness={0.6} roughness={0.4} /></mesh>
    <Rod start={[0, 0.2, 0]} end={[0, 0.75, 0]} radius={0.025} color="#b3955d" metalness={0.8} />
    <group ref={rings} position={[0, 0.7, 0]}>
      <mesh><sphereGeometry args={[0.13, 20, 14]} /><meshStandardMaterial color={lit ? '#ffd384' : '#6d6d63'} emissive={lit ? '#d89b3e' : '#000000'} emissiveIntensity={lit ? 0.9 : 0} /></mesh>
      <mesh rotation={[Math.PI / 2.8, 0.2, 0]}><torusGeometry args={[0.35, 0.015, 8, 48]} /><meshStandardMaterial color="#b79a62" metalness={0.75} roughness={0.32} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0.6]}><torusGeometry args={[0.5, 0.012, 8, 48]} /><meshStandardMaterial color="#9b865e" metalness={0.7} roughness={0.38} /></mesh>
      <mesh position={[0.34, 0.08, 0]}><sphereGeometry args={[0.07, 14, 10]} /><meshStandardMaterial color={lit ? '#8ed4d6' : '#606a6b'} roughness={0.45} /></mesh>
      <mesh position={[-0.42, -0.12, 0.15]}><sphereGeometry args={[0.055, 14, 10]} /><meshStandardMaterial color={lit ? '#c0a7dc' : '#68656c'} roughness={0.45} /></mesh>
    </group>
  </group>
}

export function SeedView({ seed }: { seed: Seed }) {
  const group = useRef<Group>(null)
  const halo = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const current = engine.snapshot.seeds[seed.id]
    if (!current || !group.current) return
    const unlocked = current.chapter <= engine.snapshot.chapter || engine.snapshot.mode === 'endless'
    group.current.visible = unlocked
    const g = Math.max(0.04, current.growth)
    const targetScale = current.alive ? 1 : 0.18 + g * 0.82
    group.current.scale.lerp(tmpV.set(targetScale, Math.max(0.06, g), targetScale), 0.12)
    group.current.rotation.y = current.rotation
    if (halo.current) {
      halo.current.visible = current.alive
      halo.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2 + seed.id) * 0.08)
      halo.current.rotation.z += 0.002
    }
  })
  return <group position={[seed.position.x, seed.position.y, seed.position.z]}>
    <group ref={group}>
      {seed.kind === 'pine' && <Pine lit={seed.alive} />}
      {seed.kind === 'cabin' && <Cabin lit={seed.alive} />}
      {seed.kind === 'bloom' && <Bloom lit={seed.alive} />}
      {seed.kind === 'pond' && <Pond lit={seed.alive} />}
      {seed.kind === 'orrery' && <Orrery lit={seed.alive} />}
    </group>
    <mesh ref={halo} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.36, 0.38, 40]} /><meshBasicMaterial color="#f4d598" transparent opacity={0.34} depthWrite={false} blending={AdditiveBlending} /></mesh>
  </group>
}

function setLink(mesh: Mesh | null, from: Vector3, to: Vector3) {
  if (!mesh) return
  const direction = to.clone().sub(from)
  mesh.position.copy(from).add(to).multiplyScalar(0.5)
  mesh.scale.set(1, direction.length(), 1)
  mesh.quaternion.setFromUnitVectors(Y, direction.normalize())
}

function EnemyTelegraph({ id }: { id: number }) {
  const link = useRef<Mesh>(null)
  const ring = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const enemy = engine.snapshot.enemies.find(item => item.id === id)
    const visible = !!enemy && enemy.kind === 'siphon' && enemy.charge > 0.03
    if (link.current) {
      link.current.visible = visible
      if (enemy && visible) {
        const seed = engine.snapshot.seeds[enemy.targetSeed]
        setLink(link.current, vec(enemy.position), seed ? vec(seed.position).add(new Vector3(0, 0.35, 0)) : vec(engine.source))
        ;(link.current.material as MeshBasicMaterial).opacity = 0.1 + enemy.charge * 0.35
      }
    }
    if (ring.current && enemy) {
      ring.current.visible = visible
      ring.current.position.set(enemy.position.x, 0.09, enemy.position.z)
      ring.current.scale.setScalar(0.55 + enemy.charge * 0.65 + Math.sin(clock.elapsedTime * 12) * 0.04)
    }
  })
  return <group>
    <mesh ref={link}><cylinderGeometry args={[0.018, 0.018, 1, 8]} /><meshBasicMaterial color="#d46b93" transparent opacity={0.2} depthWrite={false} blending={AdditiveBlending} /></mesh>
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.88, 1, 40]} /><meshBasicMaterial color="#e781a4" transparent opacity={0.65} depthWrite={false} /></mesh>
  </group>
}

function EnemyView({ enemy }: { enemy: Enemy }) {
  const group = useRef<Group>(null)
  const wingL = useRef<Mesh>(null)
  const wingR = useRef<Mesh>(null)
  const ringA = useRef<Mesh>(null)
  const ringB = useRef<Mesh>(null)
  const shellMaterials = useRef<Material[]>([])
  useFrame(({ clock }) => {
    const current = engine.snapshot.enemies.find(item => item.id === id)
    if (!current || !group.current) { if (group.current) group.current.visible = false; return }
    group.current.visible = true
    group.current.position.copy(vec(current.position))
    group.current.rotation.y = Math.atan2(current.velocity.x, current.velocity.z) + current.age * (current.kind === 'siphon' ? 0.6 : 0.08)
    const pulse = 1 + current.charge * 0.22 + Math.sin(clock.elapsedTime * 5 + current.seed) * 0.025
    group.current.scale.setScalar(pulse)
    if (current.kind === 'moth') {
      const flap = Math.sin(current.age * 19) * 0.65
      if (wingL.current) wingL.current.rotation.y = -0.35 + flap
      if (wingR.current) wingR.current.rotation.y = 0.35 - flap
    }
    if (ringA.current) { ringA.current.rotation.x += 0.015; ringA.current.rotation.y += 0.02 }
    if (ringB.current) { ringB.current.rotation.x -= 0.018; ringB.current.rotation.z += 0.012 }
    if (current.kind === 'stalker') {
      const opacity = 0.1 + current.revealed * 0.78
      shellMaterials.current.forEach(material => { if ('opacity' in material) (material as MeshBasicMaterial).opacity = opacity })
    }
  })
  const id = enemy.id
  return <group ref={group}>
    {enemy.kind === 'moth' && <group>
      <mesh scale={[0.7, 1.15, 0.7]} castShadow><dodecahedronGeometry args={[0.19, 0]} /><meshStandardMaterial color="#251d36" emissive="#392951" emissiveIntensity={0.35} roughness={0.42} metalness={0.2} /></mesh>
      <mesh ref={wingL} position={[-0.22, 0.02, 0]} rotation={[0.2, -0.35, 0.25]}><sphereGeometry args={[0.25, 16, 10]} /><meshStandardMaterial color="#4e3d64" transparent opacity={0.82} roughness={0.6} side={DoubleSide} /></mesh>
      <mesh ref={wingR} position={[0.22, 0.02, 0]} rotation={[-0.2, 0.35, -0.25]}><sphereGeometry args={[0.25, 16, 10]} /><meshStandardMaterial color="#4e3d64" transparent opacity={0.82} roughness={0.6} side={DoubleSide} /></mesh>
      <mesh position={[0, 0.05, 0.16]}><sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color="#d195cf" emissive="#aa5b9d" emissiveIntensity={0.9} /></mesh>
    </group>}
    {enemy.kind === 'siphon' && <group>
      <mesh><octahedronGeometry args={[0.24, 1]} /><meshStandardMaterial color="#2e233d" emissive="#7b365c" emissiveIntensity={0.45} metalness={0.55} roughness={0.3} /></mesh>
      <mesh ref={ringA}><torusGeometry args={[0.36, 0.035, 8, 32]} /><meshStandardMaterial color="#825773" metalness={0.7} roughness={0.32} /></mesh>
      <mesh ref={ringB} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.31, 0.025, 8, 32]} /><meshStandardMaterial color="#5f496e" metalness={0.65} roughness={0.38} /></mesh>
      {[0, 1, 2].map(i => <mesh key={i} position={[Math.cos(i * 2.094) * 0.3, -0.31, Math.sin(i * 2.094) * 0.3]} rotation={[0, 0, Math.cos(i * 2.094) * 0.35]}><coneGeometry args={[0.055, 0.42, 7]} /><meshStandardMaterial color="#3d304b" metalness={0.4} roughness={0.48} /></mesh>)}
      <mesh position={[0, 0, 0.21]}><sphereGeometry args={[0.07, 12, 10]} /><meshStandardMaterial color="#e288a8" emissive="#bb537f" emissiveIntensity={0.8 + enemy.charge * 0.4} /></mesh>
    </group>}
    {enemy.kind === 'stalker' && <group>
      <mesh><icosahedronGeometry args={[0.32, 0]} /><meshBasicMaterial ref={material => { if (material) shellMaterials.current[0] = material }} color="#6f5b91" transparent opacity={0.8} wireframe /></mesh>
      <mesh scale={[0.65, 1.2, 0.65]}><octahedronGeometry args={[0.25, 0]} /><meshStandardMaterial ref={material => { if (material) shellMaterials.current[1] = material }} color="#30283f" emissive="#5d467a" emissiveIntensity={0.4} transparent opacity={0.8} roughness={0.45} /></mesh>
      {[0, 1, 2, 3].map(i => <mesh key={i} position={[Math.cos(i * Math.PI / 2) * 0.28, -0.22, Math.sin(i * Math.PI / 2) * 0.28]} rotation={[Math.sin(i * Math.PI / 2) * 0.65, 0, Math.cos(i * Math.PI / 2) * 0.65]}><coneGeometry args={[0.06, 0.48, 6]} /><meshStandardMaterial color="#3f3452" roughness={0.5} metalness={0.3} /></mesh>)}
      <mesh position={[0, 0.03, 0.21]}><sphereGeometry args={[0.055, 10, 8]} /><meshStandardMaterial color={enemy.charge > 0.5 ? '#f2b4d5' : '#a98ac7'} emissive="#8b5aa4" emissiveIntensity={0.9} /></mesh>
    </group>}
  </group>
}

function AuroraArc({ id }: { id: number }) {
  const link = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const s = engine.snapshot
    const enemy = s.enemies.find(item => item.id === id)
    if (!link.current) return
    if (!enemy || s.lens !== 'aurora' || !s.active || engine.lightAt(enemy.position, { active: s.active, target: s.target }) < 0.08) {
      link.current.visible = false
      return
    }
    let neighbor: Enemy | undefined
    let nearest = 1.45
    for (const other of s.enemies) {
      if (other.id === id) continue
      const d = Math.hypot(other.position.x - enemy.position.x, other.position.y - enemy.position.y, other.position.z - enemy.position.z)
      if (d < nearest) { nearest = d; neighbor = other }
    }
    link.current.visible = !!neighbor
    if (neighbor) {
      const from = vec(enemy.position)
      const to = vec(neighbor.position)
      to.y += Math.sin(clock.elapsedTime * 24 + id) * 0.08
      setLink(link.current, from, to)
      ;(link.current.material as MeshBasicMaterial).opacity = 0.28 + Math.sin(clock.elapsedTime * 31 + id) * 0.12
    }
  })
  return <mesh ref={link} visible={false}><cylinderGeometry args={[0.012, 0.025, 1, 6]} /><meshBasicMaterial color="#c5a5ff" transparent opacity={0.35} depthWrite={false} /></mesh>
}

export function Enemies() {
  const enemies = engine.snapshot.enemies
  return <group>{enemies.map(enemy => <group key={enemy.id}><EnemyView enemy={enemy} />{enemy.kind === 'siphon' && <EnemyTelegraph id={enemy.id} />}<AuroraArc id={enemy.id} /></group>)}</group>
}

export function BossView() {
  const boss = engine.snapshot.boss
  const group = useRef<Group>(null)
  const ring1 = useRef<Mesh>(null)
  const ring2 = useRef<Mesh>(null)
  const shield = useRef<Mesh>(null)
  const targetRing = useRef<Mesh>(null)
  const pulseRing = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const current = engine.snapshot.boss
    if (!current || !group.current) { if (group.current) group.current.visible = false; return }
    group.current.visible = true
    group.current.position.copy(vec(current.position))
    group.current.rotation.y = current.rotation
    if (ring1.current) { ring1.current.rotation.x = clock.elapsedTime * 0.35; ring1.current.rotation.y = current.rotation * 1.8 }
    if (ring2.current) { ring2.current.rotation.y = -clock.elapsedTime * 0.3; ring2.current.rotation.z = current.rotation }
    if (shield.current) {
      shield.current.visible = current.shield > 0
      shield.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2.5) * 0.025)
      ;(shield.current.material as MeshBasicMaterial).opacity = 0.07 + 0.12 * current.shield / current.maxShield
    }
    const charging = current.attack !== 'none'
    const progress = charging ? 1 - current.attackTime / current.attackDuration : 0
    if (targetRing.current) {
      targetRing.current.visible = current.attack === 'snuff'
      const seed = engine.snapshot.seeds[current.attackTarget]
      if (seed) targetRing.current.position.set(seed.position.x, 0.095, seed.position.z)
      targetRing.current.scale.setScalar(1.3 - progress * 0.65 + Math.sin(clock.elapsedTime * 15) * 0.04)
    }
    if (pulseRing.current) {
      pulseRing.current.visible = current.attack === 'pulse'
      pulseRing.current.scale.setScalar(0.5 + progress * 2.1)
      ;(pulseRing.current.material as MeshBasicMaterial).opacity = 0.7 - progress * 0.45
    }
  })
  if (!boss) return null
  return <group>
    <group ref={group}>
      <mesh castShadow><icosahedronGeometry args={[0.48, 2]} /><meshStandardMaterial color="#171724" emissive="#302643" emissiveIntensity={0.38} metalness={0.5} roughness={0.3} /></mesh>
      <mesh position={[0, 0, 0.39]}><sphereGeometry args={[0.2, 24, 18]} /><meshStandardMaterial color="#c2a2d6" emissive="#83549c" emissiveIntensity={1.05} roughness={0.25} /></mesh>
      <mesh position={[0, 0, 0.51]}><sphereGeometry args={[0.075, 18, 12]} /><meshBasicMaterial color="#21162d" /></mesh>
      <mesh ref={ring1}><torusGeometry args={[0.7, 0.04, 10, 64]} /><meshStandardMaterial color="#756080" metalness={0.72} roughness={0.3} /></mesh>
      <mesh ref={ring2} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.86, 0.025, 8, 64]} /><meshStandardMaterial color="#a3866b" metalness={0.75} roughness={0.3} /></mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const angle = i / 8 * Math.PI * 2
        return <mesh key={i} position={[Math.cos(angle) * 0.63, Math.sin(angle * 2) * 0.13, Math.sin(angle) * 0.63]} rotation={[Math.sin(angle) * 1.1, 0, -Math.cos(angle) * 1.1]}><coneGeometry args={[0.075, 0.5, 7]} /><meshStandardMaterial color="#41354e" metalness={0.48} roughness={0.42} /></mesh>
      })}
      <mesh ref={shield}><sphereGeometry args={[0.98, 32, 24]} /><meshBasicMaterial color="#a78bc4" transparent opacity={0.14} wireframe depthWrite={false} /></mesh>
    </group>
    <mesh ref={targetRing} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.48, 0.57, 48]} /><meshBasicMaterial color="#e886ad" transparent opacity={0.8} depthWrite={false} /></mesh>
    <mesh ref={pulseRing} position={[0.25, 0.09, -0.25]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.48, 0.53, 64]} /><meshBasicMaterial color="#b69adb" transparent opacity={0.6} depthWrite={false} blending={AdditiveBlending} /></mesh>
  </group>
}

export function WonderParticles() {
  const mesh = useRef<InstancedMesh>(null)
  useFrame(() => {
    if (!mesh.current) return
    const particles = engine.snapshot.particles
    mesh.current.count = Math.min(260, particles.length)
    for (let i = 0; i < mesh.current.count; i++) {
      const p = particles[i]
      const scale = p.size * Math.min(1, p.life * 3) * (0.5 + p.life / p.maxLife)
      dummy.position.copy(vec(p.position))
      dummy.scale.setScalar(scale)
      dummy.rotation.set(p.life * 2, p.life, 0)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
      mesh.current.setColorAt(i, new Color(p.color))
    }
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  })
  return <instancedMesh ref={mesh} args={[undefined, undefined, 260]} frustumCulled={false}>
    <octahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#ffffff" vertexColors transparent opacity={0.68} depthWrite={false} blending={AdditiveBlending} />
  </instancedMesh>
}

export function Snow() {
  const points = useRef<Points>(null)
  const positions = useMemo(() => {
    const data = new Float32Array(420 * 3)
    let seed = 17
    const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647 }
    for (let i = 0; i < 420; i++) {
      data[i * 3] = (random() - 0.5) * 8
      data[i * 3 + 1] = random() * 5
      data[i * 3 + 2] = (random() - 0.5) * 6
    }
    return data
  }, [])
  useFrame((_, dt) => {
    if (!points.current) return
    const attribute = points.current.geometry.attributes.position
    for (let i = 0; i < attribute.count; i++) {
      let y = attribute.getY(i) - dt * (0.1 + (i % 7) * 0.015)
      if (y < 0) y = 4.5
      attribute.setY(i, y)
      attribute.setX(i, attribute.getX(i) + Math.sin(y * 1.7 + i) * dt * 0.012)
    }
    attribute.needsUpdate = true
  })
  return <points ref={points} frustumCulled={false}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
    <pointsMaterial color="#d9eef0" size={0.022} transparent opacity={0.5} depthWrite={false} sizeAttenuation />
  </points>
}

export function XRStatusPanel({ visible }: { visible: boolean }) {
  const canvas = useMemo(() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 360; return c }, [])
  const texture = useMemo(() => { const t = new CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; return t }, [canvas])
  const clock = useRef(0)
  useFrame((_, dt) => {
    if (!visible) return
    clock.current += dt
    if (clock.current < 0.12) return
    clock.current = 0
    const s = engine.snapshot
    const ctx = canvas.getContext('2d')!
    const transition = s.phase === 'chapterComplete' || s.phase === 'victory' || s.phase === 'gameover'
    const title = s.phase === 'victory' ? 'DAWN RETURNS TO THE LITTLE WORLD' : s.phase === 'gameover' ? 'THE LITTLE WORLD WENT DARK' : s.phase === 'chapterComplete' ? 'CHAPTER COMPLETE' : `CHAPTER ${s.mode === 'endless' ? '∞' : s.chapter + 1}  /  ${engine.chapterName.toUpperCase()}`
    const objective = s.phase === 'chapterComplete' ? 'A new lens is ready. Your living world will carry forward.' : s.phase === 'victory' ? 'Story complete — Endless Night is now unlocked.' : s.phase === 'gameover' ? 'Every wonder can be kindled again.' : engine.objective
    const footer = s.phase === 'chapterComplete' ? 'PULL TRIGGER TO UNLOCK THE NEXT LENS AND CONTINUE' : s.phase === 'victory' ? 'PULL TRIGGER TO ENTER ENDLESS NIGHT' : s.phase === 'gameover' ? 'PULL TRIGGER TO RELIGHT THIS CHAPTER' : 'Trigger: shine   ·   Squeeze: change lens   ·   Stick: focus beam'
    ctx.clearRect(0, 0, 1024, 360)
    ctx.fillStyle = 'rgba(8,20,25,.9)'
    ctx.beginPath(); roundedRect(ctx, 8, 8, 1008, 344, 28); ctx.fill()
    ctx.strokeStyle = transition ? 'rgba(232,214,173,.55)' : 'rgba(176,220,214,.35)'; ctx.lineWidth = 3; ctx.stroke()
    ctx.fillStyle = '#e8d6ad'; ctx.font = '600 29px sans-serif'; ctx.fillText(title, 48, 60)
    if (s.boss) {
      const value = s.boss.shield > 0 ? s.boss.shield / s.boss.maxShield : s.boss.hp / s.boss.maxHp
      ctx.fillStyle = '#302a40'; ctx.fillRect(765, 38, 195, 12)
      ctx.fillStyle = s.boss.shield > 0 ? '#c5b3dd' : '#e5a0b6'; ctx.fillRect(765, 38, 195 * value, 12)
    }
    ctx.fillStyle = '#f3f3e8'; ctx.font = '31px sans-serif'
    ctx.fillText(objective.length > 76 ? objective.slice(0, 75) + '…' : objective, 48, 111)
    ctx.font = '22px sans-serif'; ctx.fillStyle = s.boss?.attack !== 'none' && s.boss ? '#efa3ba' : '#a8bcba'
    const message = transition ? '' : s.message
    ctx.fillText(message.length > 88 ? message.slice(0, 87) + '…' : message, 48, 153)
    const bars = [['LAMP', s.energy, '#e7c481'], ['WARMTH', s.warmth, '#83c7bd']] as const
    bars.forEach(([label, value, color], i) => {
      const x = 48 + i * 485
      ctx.fillStyle = '#9cafad'; ctx.font = '22px sans-serif'; ctx.fillText(`${label}  ${Math.ceil(value)}%`, x, 194)
      ctx.fillStyle = '#26383b'; ctx.beginPath(); roundedRect(ctx, x, 210, 435, 20, 10); ctx.fill()
      ctx.fillStyle = color; ctx.beginPath(); roundedRect(ctx, x, 210, 435 * value / 100, 20, 10); ctx.fill()
    })
    ctx.fillStyle = '#c5b3dd'; ctx.font = '600 24px sans-serif'; ctx.fillText(`${s.lens.toUpperCase()} LENS`, 48, 274)
    ctx.fillStyle = '#e7d8b8'; ctx.fillText(`WONDER  ${Math.floor(s.wonder)}`, 690, 274)
    ctx.font = transition ? '600 23px sans-serif' : '22px sans-serif'
    ctx.fillStyle = transition ? '#f0d99e' : '#a8bcba'; ctx.fillText(footer, 48, 323)
    texture.needsUpdate = true
  })
  if (!visible) return null
  return <mesh position={[0, 2.25, -3]} rotation={[-0.12, 0, 0]}>
    <planeGeometry args={[4.4, 1.55]} /><meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
  </mesh>
}
