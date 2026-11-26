import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, MeshDistortMaterial } from '@react-three/drei'

function Sculpture() {
  const { viewport } = useThree()
  const wide = viewport.width > 6
  const group = useRef(), ring1 = useRef(), ring2 = useRef()
  useFrame((s, dt) => {
    group.current.rotation.y += (s.pointer.x * 0.6 - group.current.rotation.y) * 0.05
    group.current.rotation.x += (-s.pointer.y * 0.4 - group.current.rotation.x) * 0.05
    ring1.current.rotation.z += dt * 0.25
    ring2.current.rotation.x += dt * 0.18
  })
  return (
    <group ref={group} position={wide ? [viewport.width * 0.24, 0, 0] : [0, viewport.height * 0.2, 0]} scale={wide ? 1 : 0.7}>
      <Float speed={1.6} rotationIntensity={0.5} floatIntensity={1.2}>
        <mesh>
          <icosahedronGeometry args={[1.25, 12]} />
          <MeshDistortMaterial color="#5a67ff" emissive="#1b2280" emissiveIntensity={0.55} roughness={0.18} metalness={0.35} distort={0.38} speed={1.6} />
        </mesh>
        <mesh ref={ring1} rotation={[1.2, 0, 0]}>
          <torusGeometry args={[2.05, 0.012, 16, 160]} />
          <meshBasicMaterial color="#38d5ff" />
        </mesh>
        <mesh ref={ring2} rotation={[0.3, 0.8, 0]}>
          <torusGeometry args={[2.5, 0.008, 16, 160]} />
          <meshBasicMaterial color="#9a6bff" />
        </mesh>
      </Float>
    </group>
  )
}

function Particles({ count }) {
  const ref = useRef()
  const pos = useMemo(() => {
    const a = new Float32Array(count * 3)
    for (let i = 0; i < a.length; i++) a[i] = (Math.random() - 0.5) * 12
    return a
  }, [count])
  useFrame((s, dt) => { ref.current.rotation.y += dt * 0.025; ref.current.rotation.x = s.pointer.y * 0.08 })
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" array={pos} count={count} itemSize={3} /></bufferGeometry>
      <pointsMaterial size={0.025} color="#9fb0ff" transparent opacity={0.7} sizeAttenuation depthWrite={false} />
    </points>
  )
}

export default function Hero3D({ lite }) {
  return (
    <Canvas dpr={[1, lite ? 1.25 : 1.75]} camera={{ position: [0, 0, 6], fov: 45 }} gl={{ antialias: !lite, powerPreference: 'high-performance' }}>
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 5, 3]} intensity={3.5} color="#8ea2ff" />
      <pointLight position={[-4, -2, 2]} intensity={30} color="#38d5ff" />
      <pointLight position={[3, -3, -2]} intensity={20} color="#9a6bff" />
      <Sculpture />
      <Particles count={lite ? 350 : 900} />
    </Canvas>
  )
}
