import { useMemo } from "react";
import * as THREE from "three";

import { getArenaOutline } from "./arenaGeometry";
import { ARENA_COLORS, ARENA_MATERIALS } from "./arenaColors";

export default function ArenaFloor() {
  const floorGeometry = useMemo(() => {
    const outline = getArenaOutline();
    const floorShape = new THREE.Shape();

    floorShape.moveTo(outline[0][0], -outline[0][1]);

    for (let i = 1; i < outline.length; i++) {
      floorShape.lineTo(outline[i][0], -outline[i][1]);
    }

    floorShape.closePath();

    return new THREE.ShapeGeometry(floorShape);
  }, []);

  return (
    <mesh
      geometry={floorGeometry}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -5, 0]}
    >
      <meshStandardMaterial
        color={ARENA_COLORS.floor}
        roughness={ARENA_MATERIALS.floorRoughness}
        metalness={ARENA_MATERIALS.floorMetalness}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
