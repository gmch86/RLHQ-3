import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

import Arena from "./arena/Arena";
import Ball from "./arena/Ball";
import Cars from "./cars/Cars";
import BoostPads3D from "./arena/boost/BoostPads3D";

// ==========================================
// 3D PITCH VIEW
// ==========================================

export default function Pitch3D({
  frame,
  boostPads,
  boostPadEvents,
  frameIndex,
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "700px",
        userSelect: "none",
      }}
      onDragStart={(event) => event.preventDefault()}
    >
      <Canvas
        camera={{
          position: [0, 9000, 12000],
          fov: 45,
          near: 1,
          far: 30000,
        }}
      >
        <ambientLight intensity={1.5} />

        <directionalLight position={[5000, 10000, 5000]} intensity={2} />

        <Arena />

        <BoostPads3D
          pads={boostPads}
          events={boostPadEvents}
          frameIndex={frameIndex}
        />

        <Ball ball={frame?.ball} />

        <Cars players={frame?.players} />

        <OrbitControls
          makeDefault
          target={[0, 0, 0]}
          minDistance={3000}
          maxDistance={20000}
        />
      </Canvas>
    </div>
  );
}
