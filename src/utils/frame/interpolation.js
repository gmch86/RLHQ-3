import * as THREE from "three";

import { getFrameCount, getGameFrame, getPlayerFrame } from "./frameHelpers";

// ==========================================
// VECTOR INTERPOLATION
// ==========================================

export function interpolatePosition(a, b, alpha) {
  if (!a || !b) return a ?? b ?? null;

  return {
    x: THREE.MathUtils.lerp(a.x, b.x, alpha),
    y: THREE.MathUtils.lerp(a.y, b.y, alpha),
    z: THREE.MathUtils.lerp(a.z, b.z, alpha),
  };
}

// ==========================================
// ROTATION INTERPOLATION
// ==========================================

export function interpolateRotation(a, b, alpha) {
  if (!a || !b) return a ?? b ?? null;

  const rotationA = new THREE.Quaternion(a.x, a.y, a.z, a.w);
  const rotationB = new THREE.Quaternion(b.x, b.y, b.z, b.w);

  rotationA.slerp(rotationB, alpha);

  return {
    x: rotationA.x,
    y: rotationA.y,
    z: rotationA.z,
    w: rotationA.w,
  };
}

// ==========================================
// INTERPOLATED PLAYER FRAME
// ==========================================

export function getInterpolatedPlayerFrame(player, frameIndex) {
  const frames = player?.[1]?.frames;

  if (
    !Array.isArray(frames) ||
    frames.length === 0 ||
    !Number.isFinite(frameIndex)
  ) {
    return null;
  }

  const safeIndex = THREE.MathUtils.clamp(frameIndex, 0, frames.length - 1);

  const lowerIndex = Math.floor(safeIndex);
  const upperIndex = Math.min(lowerIndex + 1, frames.length - 1);
  const alpha = safeIndex - lowerIndex;

  const lowerFrame = getPlayerFrame(player, lowerIndex);
  const upperFrame = getPlayerFrame(player, upperIndex);

  if (!lowerFrame || !upperFrame) {
    return lowerFrame ?? upperFrame ?? null;
  }

  const lowerBody = lowerFrame.Data?.rigid_body;
  const upperBody = upperFrame.Data?.rigid_body;

  if (!lowerBody || !upperBody) return lowerFrame;

  return {
    ...lowerFrame,
    Data: {
      ...lowerFrame.Data,
      rigid_body: {
        ...lowerBody,

        location: interpolatePosition(
          lowerBody.location,
          upperBody.location,
          alpha,
        ),

        rotation: interpolateRotation(
          lowerBody.rotation,
          upperBody.rotation,
          alpha,
        ),

        linear_velocity: interpolatePosition(
          lowerBody.linear_velocity,
          upperBody.linear_velocity,
          alpha,
        ),

        angular_velocity: interpolatePosition(
          lowerBody.angular_velocity,
          upperBody.angular_velocity,
          alpha,
        ),
      },
    },
  };
}

// ==========================================
// FRAME BOUNDS
// ==========================================

export function clampFrameIndex(replay, frameIndex) {
  const frameCount = getFrameCount(replay);

  if (frameCount === 0 || !Number.isFinite(frameIndex)) {
    return 0;
  }

  return THREE.MathUtils.clamp(frameIndex, 0, frameCount - 1);
}

// ==========================================
// INTERPOLATED GAME FRAME
// ==========================================

export function getInterpolatedGameFrame(replay, framePosition) {
  const frameCount = getFrameCount(replay);

  if (frameCount === 0) return null;

  const safePosition = clampFrameIndex(replay, framePosition);

  const lowerIndex = Math.floor(safePosition);
  const upperIndex = Math.min(lowerIndex + 1, frameCount - 1);

  const alpha = safePosition - lowerIndex;

  const lowerFrame = getGameFrame(replay, lowerIndex);

  if (lowerIndex === upperIndex || alpha === 0) {
    return lowerFrame;
  }

  const upperFrame = getGameFrame(replay, upperIndex);

  const upperPlayers = new Map(
    upperFrame.players.map((player) => [player.playerIndex, player]),
  );

  const players = lowerFrame.players.map((player) => {
    const nextPlayer = upperPlayers.get(player.playerIndex);

    if (!nextPlayer) return player;

    return {
      ...player,

      position: interpolatePosition(
        player.position,
        nextPlayer.position,
        alpha,
      ),

      rotation: interpolateRotation(
        player.rotation,
        nextPlayer.rotation,
        alpha,
      ),

      boost: THREE.MathUtils.lerp(
        player.boost ?? 0,
        nextPlayer.boost ?? 0,
        alpha,
      ),
    };
  });

  let ball = lowerFrame.ball;

  if (lowerFrame.ball && upperFrame.ball) {
    ball = {
      ...lowerFrame.ball,

      position: interpolatePosition(
        lowerFrame.ball.position,
        upperFrame.ball.position,
        alpha,
      ),

      rotation: interpolateRotation(
        lowerFrame.ball.rotation,
        upperFrame.ball.rotation,
        alpha,
      ),
    };
  }

  return {
    ...lowerFrame,
    index: safePosition,
    players,
    ball,
  };
}
