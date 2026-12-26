import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import * as THREE from "three";

import OctaneModel from "./OctaneModel";

export default function Car({ player }) {
  const textRef = useRef();

  // Keep the player name readable as the camera moves.
  useFrame(({ camera }) => {
    if (!textRef.current) return;

    const cameraDistance = camera.position.length();
    const scale = Math.max(2, cameraDistance / 4000);

    textRef.current.scale.setScalar(scale);
  });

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
    <group position={[x, z, y]} quaternion={quaternion}>
      <group position={[FORWARD_OFFSET, HEIGHT_OFFSET, 0]} scale={1.4}>
        <OctaneModel />
      </group>

      <Billboard position={[FORWARD_OFFSET, HEIGHT_OFFSET + 55, 0]}>
        <Text
          ref={textRef}
          fontSize={60}
          color="white"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={3}
          outlineColor="black"
        >
          {player.name}
        </Text>
      </Billboard>
    </group>
  );
}
