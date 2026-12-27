import * as THREE from "three";

import OctaneModel from "./OctaneModel";
import PlayerLabel from "../players/PlayerLabel";

export default function Car3D({ player }) {
  if (!player?.position || !player?.rotation) return null;

  const { x, y, z } = player.position;
  const rotation = player.rotation;

  const quaternion = new THREE.Quaternion(
    -rotation.x,
    -rotation.z,
    -rotation.y,
    rotation.w,
  );

  const FORWARD_OFFSET = 13.88;
  const HEIGHT_OFFSET = 20.75;

  return (
    // This group follows the car's position only.
    <group position={[x, z, y]}>
      {/* Car model: inherits the car's rotation */}
      <group quaternion={quaternion}>
        <group position={[FORWARD_OFFSET, HEIGHT_OFFSET, 0]} scale={1.5}>
          <OctaneModel team={player.team} />
        </group>
      </group>

      {/* Label: follows position, but not car rotation */}
      <PlayerLabel
        mode="3d"
        name={player.name}
        boost={player.boost}
        offsetX={0}
        offsetY={HEIGHT_OFFSET + 150}
        offsetZ={0}
        nameSize={60}
        nameOffsetY={8}
        barOffsetY={0}
        barWidth={150}
        barHeight={12}
        textColor="white"
        outlineColor="black"
        outlineWidth={3}
        barColor="#ff9d00"
        barBackground="#374151"
      />
    </group>
  );
}
