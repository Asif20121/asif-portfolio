import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, MeshDistortMaterial } from '@react-three/drei'

const COLORS = ['#4f5bff', '#38d5ff', '#9a6bff']

function Orbiters({ count }) {
  const ref = useRef()
  const items = useMemo(() => Array.from({ length: count }, (_, i) => ({
    a: (i / count) * Math.PI * 2, r: 2.9 + (i % 3) * 0.4, y: ((i * 37) % 10 - 5) * 0.14, s: 0.06 + ((i * 13) % 5) * 0.018, c: COLORS[i % 3]
  })), [count])
  useFrame(({ clock }) => { ref.current.rotation.y = clock.elapsedTime * 0.14 + window.scrollY * 0.002; ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.2) * 0.12 })
  return (
    <group ref={ref}>
      {items.map((it, i) => (
        <mesh key={i} position={[Math.cos(it.a) * it.r, it.y, Math.sin(it.a) * it.r]} rotation={[it.a, it.a * 2, 0]}>
          <boxGeometry args={[it.s * 2, it.s * 2, it.s * 2]} />
          <meshStandardMaterial color={it.c} emissive={it.c} emissiveIntensity={0.7} metalness={0.4} roughness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

function Sculpture({ lite }) {
  const { viewport } = useThree()
  const wide = viewport.width > 6
  const group = useRef(), shell = useRef(), ring1 = useRef(), ring2 = useRef()
  useFrame((s, dt) => {
    group.current.rotation.y += (s.pointer.x * 0.6 - group.current.rotation.y) * 0.05
    group.current.rotation.x += (-s.pointer.y * 0.4 - group.current.rotation.x) * 0.05
    group.current.position.y = (wide ? 0.35 : viewport.height * 0.2) + Math.min(window.scrollY, 900) * 0.0025
    shell.current.rotation.y += dt * 0.15; shell.current.rotation.x += dt * 0.08
    ring1.current.rotation.z += dt * 0.25; ring2.current.rotation.x += dt * 0.18
  })
  return (
    <group ref={group} position={wide ? [viewport.width * 0.22, 0.35, 0] : [0, viewport.height * 0.2, 0]} scale={wide ? 0.92 : 0.68}>
      <Float speed={1.6} rotationIntensity={0.4} floatIntensity={1.1}>
        <mesh>
          <icosahedronGeometry args={[1.2, lite ? 8 : 12]} />
          <MeshDistortMaterial color="#5a67ff" emissive="#1b2280" emissiveIntensity={0.55} roughness={0.18} metalness={0.35} distort={0.38} speed={1.6} />
        </mesh>
        <mesh ref={shell}><icosahedronGeometry args={[1.55, 1]} /><meshBasicMaterial color="#38d5ff" wireframe transparent opacity={0.28} /></mesh>
        <mesh ref={ring1} rotation={[1.2, 0, 0]}><torusGeometry args={[2.15, 0.012, 16, 160]} /><meshBasicMaterial color="#38d5ff" /></mesh>
        <mesh ref={ring2} rotation={[0.3, 0.8, 0]}><torusGeometry args={[2.55, 0.008, 16, 160]} /><meshBasicMaterial color="#9a6bff" /></mesh>
        <Orbiters count={lite ? 10 : 18} />
      </Float>
    </group>
  )
}

function Particles({ count }) {
  const ref = useRef()
  const pos = useMemo(() => { const a = new Float32Array(count * 3); for (let i = 0; i < a.length; i++) a[i] = (Math.random() - 0.5) * 12; return a }, [count])
  useFrame((s, dt) => { ref.current.rotation.y += dt * 0.025; ref.current.rotation.x = s.pointer.y * 0.08 })
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" array={pos} count={count} itemSize={3} /></bufferGeometry>
      <pointsMaterial size={0.025} color="#9fb0ff" transparent opacity={0.7} sizeAttenuation depthWrite={false} />
    </points>
  )
}

export default function Hero3D({ lite }) {
  const box = useRef(), [on, setOn] = useState(true)
  useEffect(() => { const o = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0 }); o.observe(box.current); return () => o.disconnect() }, [])
  return (
    <div ref={box} style={{ width: '100%', height: '100%' }}>
      <Canvas frameloop={on ? 'always' : 'never'} dpr={[1, lite ? 1.25 : 1.75]} camera={{ position: [0, 0, 6.5], fov: 45 }} gl={{ antialias: !lite, powerPreference: 'high-performance' }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[4, 5, 3]} intensity={3.5} color="#8ea2ff" />
        <pointLight position={[-4, -2, 2]} intensity={30} color="#38d5ff" />
        <pointLight position={[3, -3, -2]} intensity={20} color="#9a6bff" />
        <Sculpture lite={lite} />
        <Particles count={lite ? 350 : 900} />
      </Canvas>
    </div>
  )
}
