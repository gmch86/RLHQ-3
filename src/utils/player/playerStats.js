import { getPlayerFrame, getPlayers } from "../frame/frameHelpers";

import {
  getPlayerIdentity,
  getPlayerId,
  getPlayerName,
  getPlayerTeam,
  getPlayerMatchData,
} from "./playerIdentity";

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
} from "./playerHelpers";

import { getPlayerLiveStats, getPlayerDemolitionStats } from "./playerEvents";

// ==========================================
// FINAL MATCH STATISTICS
// ==========================================

function getMatchStatsData(replay, player) {
  const matchData = getPlayerMatchData(replay, player);
  const stats = matchData?.stats;

  if (stats instanceof Map) {
    return stats;
  }

  if (Array.isArray(stats)) {
    return new Map(
      stats.filter((entry) => Array.isArray(entry) && entry.length >= 2),
    );
  }

  return new Map();
}

export function getMatchStat(replay, player, statName) {
  return getMatchStatsData(replay, player).get(statName) ?? 0;
}

export function getPlayerMatchStats(replay, player) {
  const stats = getMatchStatsData(replay, player);

  return {
    goals: stats.get("Goals") ?? 0,
    assists: stats.get("Assists") ?? 0,
    saves: stats.get("Saves") ?? 0,
    shots: stats.get("Shots") ?? 0,
  };
}

// ==========================================
// PERFORMANCE STATISTICS
// ==========================================

// Unreal Units per second × 0.036 = km/h.

export function getPlayerAverageSpeedKmh(player, frameIndex) {
  const frames = player?.[1]?.frames;

  if (
    !Array.isArray(frames) ||
    frames.length === 0 ||
    !Number.isFinite(frameIndex)
  ) {
    return null;
  }

  const lastFrame = Math.min(Math.floor(frameIndex), frames.length - 1);

  if (lastFrame < 0) return null;

  let totalSpeed = 0;
  let validFrameCount = 0;

  for (let i = 0; i <= lastFrame; i++) {
    const velocity = getPlayerLinearVelocity(getPlayerFrame(player, i));

    if (
      !velocity ||
      !Number.isFinite(velocity.x) ||
      !Number.isFinite(velocity.y) ||
      !Number.isFinite(velocity.z)
    ) {
      continue;
    }

    totalSpeed += Math.hypot(velocity.x, velocity.y, velocity.z);

    validFrameCount++;
  }

  if (validFrameCount === 0) return null;

  return (totalSpeed / validFrameCount) * 0.036;
}

// ==========================================
// COMBINED PLAYER STATISTICS
// ==========================================

export function getPlayerStats(replay, player, frameIndex) {
  if (!player) return null;

  const frame = getPlayerFrame(player, frameIndex);

  if (!frame?.Data?.rigid_body) return null;

  const liveStats = getPlayerLiveStats(replay, player, frameIndex);

  const demolitionStats = getPlayerDemolitionStats(replay, player, frameIndex);

  return {
    id: getPlayerId(player),
    identity: getPlayerIdentity(player),
    name: getPlayerName(frame),
    team: getPlayerTeam(frame),
    playerIndex: getPlayers(replay).indexOf(player),

    boost: getPlayerBoost(frame),
    boostActive: isPlayerBoosting(frame),

    position: getPlayerPosition(frame),
    rotation: getPlayerRotation(frame),
    linearVelocity: getPlayerLinearVelocity(frame),
    angularVelocity: getPlayerAngularVelocity(frame),

    averageSpeedKmh: getPlayerAverageSpeedKmh(player, frameIndex),

    sleeping: isPlayerSleeping(frame),
    jumping: isPlayerJumping(frame),
    doubleJumping: isPlayerDoubleJumping(frame),
    dodging: isPlayerDodging(frame),
    powersliding: isPlayerPowersliding(frame),

    camera: getPlayerCamera(frame),

    ...liveStats,

    demolitions: demolitionStats.dealt,
    demolished: demolitionStats.received,
  };
}
