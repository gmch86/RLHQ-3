import * as THREE from "three";
import { createGoalRimGeometry } from "./arenaGeometry";
import { ARENA_COLORS, ARENA_MATERIALS } from "./arenaColors";

export default function ArenaWalls({ geometry }) {
  const goalRimGeometry = createGoalRimGeometry();

  return (
    <group>
      {/* Arena wall panels */}
      <mesh geometry={geometry}>
        <meshStandardMaterial
          color={ARENA_COLORS.walls}
          side={THREE.DoubleSide}
          transparent
          opacity={ARENA_MATERIALS.wallOpacity}
          metalness={0.5}
          roughness={0.4}
          depthWrite={false}
        />
      </mesh>

      {/* Goal rim outlines */}
      <lineSegments geometry={goalRimGeometry}>
        <lineBasicMaterial color={ARENA_COLORS.goalRims} toneMapped={false} />
      </lineSegments>
    </group>
  );
}
