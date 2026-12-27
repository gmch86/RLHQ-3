import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

import Arena from "./Arena";
import Ball from "./Ball";
import Cars from "../cars/Cars";
import BoostPads3D from "./boost/BoostPads3D";
import BroadcastCamControls from "../cameras/BroadcastCamControls";
import BroadcastCamera from "../cameras/BroadcastCamera";
import AutoDirector from "../cameras/AutoDirector";

export default function Pitch3D({
  frame,
  boostPads,
  boostPadEvents,
  frameIndex,
  replayPlayers,
  selectedPlayerIndex,
  setSelectedPlayerIndex,
  broadcastCamEnabled,
  setBroadcastCamEnabled,
  autoDirectorEnabled,
  setAutoDirectorEnabled,
  demolishInfos,
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        userSelect: "none",
      }}
      onDragStart={(event) => event.preventDefault()}
    >
      <BroadcastCamControls
        players={replayPlayers}
        selectedPlayerIndex={selectedPlayerIndex}
        setSelectedPlayerIndex={setSelectedPlayerIndex}
        broadcastCamEnabled={broadcastCamEnabled}
        setBroadcastCamEnabled={setBroadcastCamEnabled}
        autoDirectorEnabled={autoDirectorEnabled}
        setAutoDirectorEnabled={setAutoDirectorEnabled}
      />

      <div
        style={{
          width: "100%",
          flex: 1,
          minHeight: 0,
        }}
      >
        <Canvas
          style={{
            width: "100%",
            height: "100%",
            display: "block",
          }}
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
          <Cars
            mode="3d"
            players={frame?.players}
            demolishInfos={demolishInfos}
            frameIndex={frameIndex}
          />

          <AutoDirector
            frame={frame}
            frameIndex={frameIndex}
            selectedPlayerIndex={selectedPlayerIndex}
            setSelectedPlayerIndex={setSelectedPlayerIndex}
            enabled={autoDirectorEnabled && broadcastCamEnabled}
          />

          <BroadcastCamera
            players={frame?.players}
            selectedPlayerIndex={selectedPlayerIndex}
            enabled={broadcastCamEnabled}
          />

          <OrbitControls
            makeDefault
            enabled={true}
            target={[0, 0, 0]}
            minDistance={3000}
            maxDistance={20000}
          />
        </Canvas>
      </div>
    </div>
  );
}
