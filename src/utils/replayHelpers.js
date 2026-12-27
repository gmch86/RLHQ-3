// ==========================================
// FRAME HELPERS
// ==========================================

export {
  getFrameData,
  getFrameCount,
  getFrameMetadata,
  getPlayers,
  getPlayerFrame,
  getBallFrame,
  getFrameTime,
  getSecondsRemaining,
  getGameFrame,
} from "./frame/frameHelpers";

export {
  getInterpolatedGameFrame,
  getInterpolatedPlayerFrame,
  interpolatePosition,
  interpolateRotation,
  clampFrameIndex,
} from "./frame/interpolation";

// ==========================================
// PLAYER IDENTITY
// ==========================================

export {
  getPlayerIdentity,
  getPlayerId,
  getPlayerName,
  getPlayerTeam,
  getPlayerMatchData,
  getIdentityIdentifiers,
  getIdentityNames,
  identitiesMatch,
} from "./player/playerIdentity";

// ==========================================
// PLAYER HELPERS
// ==========================================

export {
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
} from "./player/playerHelpers";

// Preserve the original function names used elsewhere in RLHQ.
export {
  getPlayerPosition as getPosData,
  getPlayerRotation as getRotationData,
  getPlayerLinearVelocity as getLinearVelocity,
  getPlayerAngularVelocity as getAngularVelocity,
  getPlayerBoost as getBoostAmount,
  isPlayerBoosting as isBoostActive,
  isPlayerSleeping as isSleeping,
  isPlayerJumping as isJumping,
  isPlayerDoubleJumping as isDoubleJumping,
  isPlayerDodging as isDodging,
  isPlayerPowersliding as isPowersliding,
  getPlayerCamera as getCameraData,
} from "./player/playerHelpers";

// ==========================================
// PLAYER EVENTS
// ==========================================

export {
  getPlayerEventStats,
  getPlayerGoals,
  getPlayerLiveStats,
  getPlayerDemolitionStats,
} from "./player/playerEvents";

// ==========================================
// PLAYER STATISTICS
// ==========================================

export {
  getMatchStat,
  getPlayerMatchStats,
  getPlayerAverageSpeedKmh,
  getPlayerStats,
} from "./player/playerStats";

// ==========================================
// CAR HELPERS
// ==========================================

export { isDemolitionVictim } from "./car/carHelpers";

// ==========================================
// BOOST PAD HELPERS
// ==========================================

export { getAvailableBoostPads } from "./arena/boostPadHelpers";

// ==========================================
// TEAM STATISTICS
// ==========================================

export function getTeamGoals(replay, team, frameIndex) {
  if (team !== 0 && team !== 1) return 0;

  const events = replay?.goal_events ?? [];

  let latestEvent = null;

  for (const event of events) {
    if (!Number.isFinite(event?.frame)) continue;
    if (event.frame > frameIndex) continue;

    if (!latestEvent || event.frame >= latestEvent.frame) {
      latestEvent = event;
    }
  }

  if (!latestEvent) return 0;

  return team === 0
    ? (latestEvent.team_zero_score ?? 0)
    : (latestEvent.team_one_score ?? 0);
}
