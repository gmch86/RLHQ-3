import * as THREE from "three";

// ==========================================
// REPLAY FRAME ACCESS
// ==========================================

export function getFrameData(replay) {
  return replay.frame_data;
}

export function getFrameCount(replay) {
  return replay.frame_data.metadata_frames.length;
}

export function getFrameMetadata(replay, frameIndex) {
  return replay.frame_data.metadata_frames[frameIndex];
}

export function getGameFrame(replay, frameIndex) {
  const metadata = getFrameMetadata(replay, frameIndex);
  const ballFrame = getBallFrame(replay, frameIndex);

  const players = getPlayers(replay)
    .map((player, playerIndex) => {
      const frame = getPlayerFrame(player, frameIndex);

      if (!frame?.Data?.rigid_body) {
        return null;
      }

      return {
        id: getPlayerId(player),
        identity: player[0],
        playerIndex,
        name: getPlayerName(frame),
        team: getPlayerTeam(frame),

        position: getPosData(frame),
        rotation: getRotationData(frame),
        sleeping: isSleeping(frame),

        linearVelocity: getLinearVelocity(frame),
        angularVelocity: getAngularVelocity(frame),

        boost: getBoostAmount(frame),
        boostActive: isBoostActive(frame),

        jumping: isJumping(frame),
        doubleJumping: isDoubleJumping(frame),
        dodging: isDodging(frame),
        powersliding: isPowersliding(frame),

        camera: getCameraData(frame),
      };
    })
    .filter(Boolean);

  return {
    index: frameIndex,
    time: metadata.time,
    secondsRemaining: metadata.seconds_remaining,

    ball: ballFrame?.Data?.rigid_body
      ? {
          position: getPosData(ballFrame),
          rotation: getRotationData(ballFrame),
          sleeping: isSleeping(ballFrame),
          linearVelocity: getLinearVelocity(ballFrame),
          angularVelocity: getAngularVelocity(ballFrame),
        }
      : null,

    players,
  };
}

// ==========================================
// PLAYER ACCESS
// ==========================================

export function getPlayers(replay) {
  return replay.frame_data.players;
}

export function getPlayerIdentity(player) {
  return player[0];
}

export function getPlayerId(player) {
  const identity = getPlayerIdentity(player);

  if (identity?.Epic) return identity.Epic;
  if (identity?.PlayStation) return identity.PlayStation.online_id;

  return null;
}

export function getPlayerName(frame) {
  return frame?.Data?.player_name ?? "Unknown";
}

export function getPlayerTeam(frame) {
  return frame?.Data?.team ?? null;
}

export function getPlayerFrame(player, frameIndex) {
  return player[1].frames[frameIndex];
}

// ==========================================
// BALL ACCESS
// ==========================================

export function getBallFrame(replay, frameIndex) {
  return replay.frame_data.ball_data.frames[frameIndex];
}

// ==========================================
// POSITION, ROTATION AND PHYSICS
// ==========================================

export function getPosData(frame) {
  return frame.Data.rigid_body.location;
}

export function getRotationData(frame) {
  return frame.Data.rigid_body.rotation;
}

export function getLinearVelocity(frame) {
  return frame.Data.rigid_body.linear_velocity;
}

export function getAngularVelocity(frame) {
  return frame.Data.rigid_body.angular_velocity;
}

export function isSleeping(frame) {
  return frame.Data.rigid_body.sleeping;
}

// ==========================================
// PLAYER GAMEPLAY DATA
// ==========================================

export function getBoostAmount(frame) {
  return frame.Data.boost_amount;
}

export function isBoostActive(frame) {
  return frame.Data.boost_active;
}

export function isJumping(frame) {
  return frame.Data.jump_active;
}

export function isDoubleJumping(frame) {
  return frame.Data.double_jump_active;
}

export function isDodging(frame) {
  return frame.Data.dodge_active;
}

export function isPowersliding(frame) {
  return frame.Data.powerslide_active;
}

export function getCameraData(frame) {
  return frame.Data.camera;
}

// ==========================================
// GAME TIMING
// ==========================================

export function getFrameTime(replay, frameIndex) {
  return getFrameMetadata(replay, frameIndex).time;
}

export function getSecondsRemaining(replay, frameIndex) {
  return getFrameMetadata(replay, frameIndex).seconds_remaining;
}

// ==========================================
// FRAME INTERPOLATION
// ==========================================

// Smoothly interpolate between two positions.
function interpolatePosition(a, b, alpha) {
  if (!a || !b) return a ?? b;

  return {
    x: THREE.MathUtils.lerp(a.x, b.x, alpha),
    y: THREE.MathUtils.lerp(a.y, b.y, alpha),
    z: THREE.MathUtils.lerp(a.z, b.z, alpha),
  };
}

// Smoothly interpolate between two rotations.
function interpolateRotation(a, b, alpha) {
  if (!a || !b) return a ?? b;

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

// Interpolate a complete game snapshot between recorded frames.
export function getInterpolatedGameFrame(replay, framePosition) {
  const frameCount = getFrameCount(replay);

  const safePosition = THREE.MathUtils.clamp(framePosition, 0, frameCount - 1);

  const lowerIndex = Math.floor(safePosition);
  const upperIndex = Math.min(lowerIndex + 1, frameCount - 1);
  const alpha = safePosition - lowerIndex;

  const lowerFrame = getGameFrame(replay, lowerIndex);

  if (lowerIndex === upperIndex || alpha === 0) {
    return lowerFrame;
  }

  const upperFrame = getGameFrame(replay, upperIndex);

  // Match players by their original replay index.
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
    };
  });

  // Interpolate the ball as well.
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
