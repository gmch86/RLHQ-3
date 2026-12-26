import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

// Elevated starting camera position.
const CAMERA_OFFSET = new THREE.Vector3(0, 2800, 3600);
const LOOK_HEIGHT = 100;
const FOLLOW_SPEED = 5;

export default function BroadcastCamera({
  players,
  selectedPlayerIndex,
  enabled,
}) {
  const { camera, controls } = useThree();
  const wasEnabled = useRef(false);

  useFrame((_, delta) => {
    if (!enabled) {
      wasEnabled.current = false;
      return;
    }

    const player = players?.find(
      (item) => item.playerIndex === selectedPlayerIndex,
    );

    if (!player?.position || !controls) return;

    // Convert replay coordinates into Three.js coordinates.
    const playerPosition = new THREE.Vector3(
      player.position.x,
      player.position.z,
      player.position.y,
    );

    const desiredTarget = playerPosition.clone();
    desiredTarget.y += LOOK_HEIGHT;

    // Initialise the camera when Broadcast Cam is switched on.
    if (!wasEnabled.current) {
      camera.position.copy(playerPosition).add(CAMERA_OFFSET);
      controls.target.copy(desiredTarget);
      controls.update();

      wasEnabled.current = true;
      return;
    }

    // Move the camera's target smoothly towards the player.
    const smoothing = 1 - Math.exp(-FOLLOW_SPEED * delta);

    const movement = desiredTarget
      .sub(controls.target)
      .multiplyScalar(smoothing);

    // Move both camera and target by the same amount.
    // This preserves the camera's manually chosen angle.
    camera.position.add(movement);
    controls.target.add(movement);

    controls.update();
  });

  return null;
}
