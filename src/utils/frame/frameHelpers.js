import {
  getPlayerPosition,
  getPlayerRotation,
  getPlayerLinearVelocity,
  getPlayerAngularVelocity,
  getPlayerBoost,
  isPlayerBoosting,
  isPlayerSleeping,
  isPlayerJumping,
  isPlayerDoubleJumping,
  isPlayerDodging,
  isPlayerPowersliding,
  getPlayerCamera,
} from "../player/playerHelpers";

// ==========================================
// REPLAY FRAME DATA
// ==========================================

export function getFrameData(replay) {
  return replay?.frame_data ?? null;
}

export function getFrameCount(replay) {
  return getFrameData(replay)?.metadata_frames?.length ?? 0;
}

export function getFrameMetadata(replay, frameIndex) {
  return getFrameData(replay)?.metadata_frames?.[frameIndex] ?? null;
}

// ==========================================
// PLAYER FRAME DATA
// ==========================================

export function getPlayers(replay) {
  return getFrameData(replay)?.players ?? [];
}

export function getPlayerFrame(player, frameIndex) {
  return player?.[1]?.frames?.[frameIndex] ?? null;
}

// ==========================================
// BALL FRAME DATA
// ==========================================

export function getBallFrame(replay, frameIndex) {
  return getFrameData(replay)?.ball_data?.frames?.[frameIndex] ?? null;
}

// ==========================================
// MATCH TIMING
// ==========================================

export function getFrameTime(replay, frameIndex) {
  return getFrameMetadata(replay, frameIndex)?.time ?? null;
}

export function getSecondsRemaining(replay, frameIndex) {
  return getFrameMetadata(replay, frameIndex)?.seconds_remaining ?? null;
}

// ==========================================
// GAME FRAME
// ==========================================

export function getGameFrame(replay, frameIndex) {
  const metadata = getFrameMetadata(replay, frameIndex);
  const ballFrame = getBallFrame(replay, frameIndex);

  const players = getPlayers(replay)
    .map((player, playerIndex) => {
      const frame = getPlayerFrame(player, frameIndex);

      if (!frame?.Data?.rigid_body) return null;

      const identity = player?.[0] ?? null;

      return {
        id:
          identity?.Epic ??
          identity?.PlayStation?.online_id ??
          identity?.Steam?.id ??
          null,

        identity,
        playerIndex,
        name: frame.Data.player_name ?? "Unknown",
        team: frame.Data.team ?? null,

        position: getPlayerPosition(frame),
        rotation: getPlayerRotation(frame),
        sleeping: isPlayerSleeping(frame),

        linearVelocity: getPlayerLinearVelocity(frame),
        angularVelocity: getPlayerAngularVelocity(frame),

        boost: getPlayerBoost(frame),
        boostActive: isPlayerBoosting(frame),

        jumping: isPlayerJumping(frame),
        doubleJumping: isPlayerDoubleJumping(frame),
        dodging: isPlayerDodging(frame),
        powersliding: isPlayerPowersliding(frame),

        camera: getPlayerCamera(frame),
      };
    })
    .filter(Boolean);

  return {
    index: frameIndex,
    time: metadata?.time,
    secondsRemaining: metadata?.seconds_remaining,

    ball: ballFrame?.Data?.rigid_body
      ? {
          position: getPlayerPosition(ballFrame),
          rotation: getPlayerRotation(ballFrame),
          sleeping: isPlayerSleeping(ballFrame),
          linearVelocity: getPlayerLinearVelocity(ballFrame),
          angularVelocity: getPlayerAngularVelocity(ballFrame),
        }
      : null,

    players,
  };
}
