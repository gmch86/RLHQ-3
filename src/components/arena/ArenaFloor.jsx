import * as THREE from "three";

export default function ArenaFloor({ outline }) {
  const floorShape = new THREE.Shape();

  floorShape.moveTo(outline[0][0], -outline[0][1]);

  for (let i = 1; i < outline.length; i++) {
    floorShape.lineTo(outline[i][0], -outline[i][1]);
  }

  floorShape.closePath();

  const floorGeometry = new THREE.ShapeGeometry(floorShape);

  return (
    <group>
      <mesh
        geometry={floorGeometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -5, 0]}
      >
        <meshStandardMaterial color="#247a43" side={THREE.DoubleSide} />
      </mesh>

      <group position={[0, 2, 0]}>
        <mesh>
          <boxGeometry args={[8192, 8, 20]} />
          <meshBasicMaterial color="white" />
        </mesh>

        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1014, 1034, 128]} />
          <meshBasicMaterial color="white" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}
