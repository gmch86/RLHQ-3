import { useMemo } from "react";
import * as THREE from "three";

import { ARENA_COLORS, ARENA_MATERIALS } from "./arenaColors";

const MARKING_HEIGHT = 12;

export default function ArenaFloor({ outline }) {
  // Create the floor geometry once.
  const floorGeometry = useMemo(() => {
    const floorShape = new THREE.Shape();

    floorShape.moveTo(outline[0][0], -outline[0][1]);

    for (let i = 1; i < outline.length; i++) {
      floorShape.lineTo(outline[i][0], -outline[i][1]);
    }

    floorShape.closePath();

    return new THREE.ShapeGeometry(floorShape);
  }, [outline]);

  // Create the perimeter geometry once.
  const outlineGeometry = useMemo(() => {
    const outlinePoints = outline.map(
      ([x, z]) => new THREE.Vector3(x, MARKING_HEIGHT, z),
    );

    return new THREE.BufferGeometry().setFromPoints(outlinePoints);
  }, [outline]);

  return (
    <group>
      {/* Arena floor */}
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

      {/* Perimeter */}
      <lineLoop geometry={outlineGeometry} renderOrder={10}>
        <lineBasicMaterial
          color={ARENA_COLORS.perimeter}
          toneMapped={false}
          depthTest={false}
          depthWrite={false}
        />
      </lineLoop>

      {/* Centre markings */}
      <group position={[0, MARKING_HEIGHT, 0]}>
        {/* Centre line */}
        <mesh>
          <boxGeometry args={[8192, 4, 12]} />
          <meshBasicMaterial
            color={ARENA_COLORS.centreMarkings}
            toneMapped={false}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
            polygonOffsetUnits={-2}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Centre circle */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={10}>
          <ringGeometry args={[1014, 1034, 128]} />
          <meshBasicMaterial
            color={ARENA_COLORS.centreMarkings}
            side={THREE.DoubleSide}
            toneMapped={false}
            depthTest={false}
            depthWrite={false}
          />
        </mesh>

        {/* Inner circle accent */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={11}>
          <ringGeometry args={[1005, 1010, 128]} />
          <meshBasicMaterial
            color={ARENA_COLORS.centreAccent}
            side={THREE.DoubleSide}
            toneMapped={false}
            depthTest={false}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
