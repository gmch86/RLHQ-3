// ==========================================
// REPLAY FRAME ACCESS
// ==========================================

// Get all the frame data from a replay.
export function getFrameData(replay) {
  return replay.frame_data;
}

// Get the total number of frames in a replay.
export function getFrameCount(replay) {
  return replay.frame_data.metadata_frames.length;
}

// Get the metadata for a particular frame.
export function getFrameMetadata(replay, frameIndex) {
  return replay.frame_data.metadata_frames[frameIndex];
}

// Get a complete snapshot of the game at a particular frame.
export function getGameFrame(replay, frameIndex) {
  const metadata = getFrameMetadata(replay, frameIndex);
  const ballFrame = getBallFrame(replay, frameIndex);

  // Only include players whose frame contains valid data.
  const players = getPlayers(replay)
    .map((player, playerIndex) => {
      const frame = getPlayerFrame(player, frameIndex);

      // Some player frames may not contain usable data.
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

// Get all players in a replay.
export function getPlayers(replay) {
  return replay.frame_data.players;
}

// Get a player's identity information.
export function getPlayerIdentity(player) {
  return player[0];
}

// Get a player's Epic Games account ID.
export function getPlayerId(player) {
  const identity = getPlayerIdentity(player);

  if (identity?.Epic) return identity.Epic;
  if (identity?.PlayStation) return identity.PlayStation.online_id;

  return null;
}

// Get a player's name at a particular frame.
export function getPlayerName(frame) {
  return frame?.Data?.player_name ?? "Unknown";
}

// Get a player's team.
export function getPlayerTeam(frame) {
  return frame?.Data?.team ?? null;
}

// Get a player's frame at a particular point in the replay.
export function getPlayerFrame(player, frameIndex) {
  return player[1].frames[frameIndex];
}

// ==========================================
// BALL ACCESS
// ==========================================

// Get the ball's frame at a particular point in the replay.
export function getBallFrame(replay, frameIndex) {
  return replay.frame_data.ball_data.frames[frameIndex];
}

// ==========================================
// POSITION, ROTATION AND PHYSICS
// ==========================================

// Get the position of a car or the ball.
export function getPosData(frame) {
  return frame.Data.rigid_body.location;
}

// Get the rotation of a car or the ball.
export function getRotationData(frame) {
  return frame.Data.rigid_body.rotation;
}

// Get linear velocity.
export function getLinearVelocity(frame) {
  return frame.Data.rigid_body.linear_velocity;
}

// Get angular velocity.
export function getAngularVelocity(frame) {
  return frame.Data.rigid_body.angular_velocity;
}

// Check whether a physics object is sleeping.
export function isSleeping(frame) {
  return frame.Data.rigid_body.sleeping;
}

// ==========================================
// PLAYER GAMEPLAY DATA
// ==========================================

// Get the player's boost amount.
export function getBoostAmount(frame) {
  return frame.Data.boost_amount;
}

// Check whether boost is active.
export function isBoostActive(frame) {
  return frame.Data.boost_active;
}

// Check whether the player is jumping.
export function isJumping(frame) {
  return frame.Data.jump_active;
}

// Check whether the player is double jumping.
export function isDoubleJumping(frame) {
  return frame.Data.double_jump_active;
}

// Check whether the player is dodging.
export function isDodging(frame) {
  return frame.Data.dodge_active;
}

// Check whether the player is powersliding.
export function isPowersliding(frame) {
  return frame.Data.powerslide_active;
}

// Get the player's camera settings.
export function getCameraData(frame) {
  return frame.Data.camera;
}

// ==========================================
// GAME TIMING
// ==========================================

// Get the time associated with a particular frame.
export function getFrameTime(replay, frameIndex) {
  return getFrameMetadata(replay, frameIndex).time;
}

// Get the remaining match time at a particular frame.
export function getSecondsRemaining(replay, frameIndex) {
  return getFrameMetadata(replay, frameIndex).seconds_remaining;
}
