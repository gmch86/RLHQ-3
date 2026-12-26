import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// Easily adjustable settings
const EXPLOSION_SIZE = 600;
const EXPLOSION_DURATION = 1.2;
const PARTICLE_COUNT = 35;
const REPLAY_FPS = 30;

// Generate consistent particle directions.
const particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
  const angle = i * 2.39996;
  const height = 1 - (2 * (i + 0.5)) / PARTICLE_COUNT;
  const radius = Math.sqrt(1 - height * height);

  return {
    direction: [Math.cos(angle) * radius, height, Math.sin(angle) * radius],
    size: 0.08 + (i % 5) * 0.025,
    speed: 0.6 + (i % 7) * 0.1,
  };
});

export default function DemolitionExplosion({
  position,
  frameIndex,
  demolitionFrame,
}) {
  const explosionRef = useRef();
  const coreRef = useRef();
  const ringRef = useRef();
  const particleRefs = useRef([]);

  useFrame(() => {
    if (!explosionRef.current) return;

    const elapsed = (frameIndex - demolitionFrame) / REPLAY_FPS;
    const progress = elapsed / EXPLOSION_DURATION;

    if (progress < 0 || progress >= 1) {
      explosionRef.current.visible = false;
      return;
    }

    explosionRef.current.visible = true;

    const expansion = 1 - Math.pow(1 - progress, 3);

    if (coreRef.current) {
      const scale = EXPLOSION_SIZE * expansion;
      coreRef.current.scale.setScalar(scale);

      coreRef.current.material.opacity = 1 - progress;
    }

    if (ringRef.current) {
      ringRef.current.scale.setScalar(EXPLOSION_SIZE * expansion * 1.5);

      ringRef.current.material.opacity = 1 - progress;
    }

    particles.forEach((particle, index) => {
      const mesh = particleRefs.current[index];

      if (!mesh) return;

      const distance = EXPLOSION_SIZE * expansion * particle.speed;

      mesh.position.set(
        particle.direction[0] * distance,
        particle.direction[1] * distance,
        particle.direction[2] * distance,
      );

      mesh.scale.setScalar(EXPLOSION_SIZE * particle.size * (1 - progress));

      mesh.material.opacity = 1 - progress;
    });
  });

  if (!position) return null;

  return (
    <group
      ref={explosionRef}
      position={[position.x, position.z, position.y]}
      visible={false}
    >
      {/* Bright central fireball */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshBasicMaterial
          color="#ff8a00"
          transparent
          opacity={1}
          depthWrite={false}
        />
      </mesh>

      {/* Expanding shockwave */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.85, 1, 48]} />
        <meshBasicMaterial
          color="#fff0a0"
          transparent
          opacity={1}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Explosion debris */}
      {particles.map((particle, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            particleRefs.current[index] = mesh;
          }}
        >
          <icosahedronGeometry args={[1, 0]} />
          <meshBasicMaterial
            color={index % 2 === 0 ? "#ffcc33" : "#ff4400"}
            transparent
            opacity={1}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
