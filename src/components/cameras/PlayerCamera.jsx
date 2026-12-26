import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import {
  getPlayerCameraEvents,
  getPlayerCameraState,
} from "../../utils/playerCameraHelpers";

const CAMERA_DISTANCE = 400;
const CAMERA_HEIGHT = 150;
const CAMERA_LOOK_AHEAD = 500;

export default function PlayerCamera({
  players,
  selectedPlayerIndex,
  cameraEvents,
  frameIndex,
  enabled,
  ball,
}) {
  const { camera } = useThree();
  const targetPosition = useRef(new THREE.Vector3());
  const targetLookAt = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    if (!enabled) return;

    const player = players?.find(
      (item) => item.playerIndex === selectedPlayerIndex,
    );

    if (!player?.position || !player?.rotation) return;

    const rotation = player.rotation;

    const quaternion = new THREE.Quaternion(
      -rotation.x,
      -rotation.z,
      -rotation.y,
      rotation.w,
    );

    // Calculate the car's forward direction.
    const forward = new THREE.Vector3(1, 0, 0)
      .applyQuaternion(quaternion)
      .normalize();

    const carPosition = new THREE.Vector3(
      player.position.x,
      player.position.z,
      player.position.y,
    );

    // Calculate the camera position behind the car.
    const cameraOffset = forward.clone().multiplyScalar(-CAMERA_DISTANCE);

    cameraOffset.y += CAMERA_HEIGHT;

    targetPosition.current.copy(carPosition).add(cameraOffset);

    // Find the selected player's recorded camera state.
    const playerEvents = getPlayerCameraEvents(cameraEvents, player.identity);

    const cameraState = getPlayerCameraState(playerEvents, frameIndex);

    if (cameraState?.ball_cam_active && ball?.position) {
      targetLookAt.current.set(
        ball.position.x,
        ball.position.z,
        ball.position.y,
      );
    } else {
      targetLookAt.current
        .copy(carPosition)
        .add(forward.multiplyScalar(CAMERA_LOOK_AHEAD));
    }

    // Smooth movement using elapsed time rather than a fixed amount.
    const smoothing = 1 - Math.exp(-15 * delta);

    camera.position.lerp(targetPosition.current, smoothing);

    camera.lookAt(targetLookAt.current);
  });

  return null;
}
