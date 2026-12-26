import * as THREE from "three";

// ==========================================
// REPLAY ACCESS
// ==========================================

export function getFrameData(replay) {
  return replay?.frame_data ?? null;
}

export function getFrameCount(replay) {
  return replay?.frame_data?.metadata_frames?.length ?? 0;
}

export function getFrameMetadata(replay, frameIndex) {
  return replay?.frame_data?.metadata_frames?.[frameIndex] ?? null;
}

export function getPlayers(replay) {
  return replay?.frame_data?.players ?? [];
}

export function getPlayerFrame(player, frameIndex) {
  return player?.[1]?.frames?.[frameIndex] ?? null;
}

export function getBallFrame(replay, frameIndex) {
  return replay?.frame_data?.ball_data?.frames?.[frameIndex] ?? null;
}

// ==========================================
// PLAYER IDENTITY
// ==========================================

export function getPlayerIdentity(player) {
  return player?.[0] ?? null;
}

export function getPlayerId(player) {
  const identity = getPlayerIdentity(player);

  if (identity?.Epic) return identity.Epic;
  if (identity?.PlayStation?.online_id) {
    return identity.PlayStation.online_id;
  }
  if (identity?.Steam?.id) return identity.Steam.id;

  return null;
}

export function getPlayerName(frame) {
  return frame?.Data?.player_name ?? "Unknown";
}

export function getPlayerTeam(frame) {
  return frame?.Data?.team ?? null;
}

function getIdentityIdentifiers(identity) {
  if (!identity || typeof identity !== "object") return [];

  const identifiers = [];

  for (const [platform, value] of Object.entries(identity)) {
    if (typeof value === "string" || typeof value === "number") {
      identifiers.push(`${platform}:${String(value).toLowerCase()}`);
      continue;
    }

    if (!value || typeof value !== "object") continue;

    for (const [key, nestedValue] of Object.entries(value)) {
      if (typeof nestedValue !== "string" && typeof nestedValue !== "number") {
        continue;
      }

      if (key.toLowerCase() === "name") continue;

      identifiers.push(
        `${platform}.${key}:${String(nestedValue).toLowerCase()}`,
      );
    }
  }

  return identifiers;
}

function getIdentityNames(identity) {
  if (!identity || typeof identity !== "object") return [];

  const names = [];

  for (const value of Object.values(identity)) {
    if (value && typeof value === "object" && value.name) {
      names.push(String(value.name).toLowerCase());
    }
  }

  return names;
}

function identitiesMatch(first, second) {
  const firstIds = getIdentityIdentifiers(first);
  const secondIds = new Set(getIdentityIdentifiers(second));

  return firstIds.some((id) => secondIds.has(id));
}

// ==========================================
// MATCH PLAYER LOOKUP
// ==========================================

export function getPlayerMatchData(replay, player) {
  if (!replay?.meta || !player) return null;

  const identity = getPlayerIdentity(player);
  const frameName = getPlayerName(getPlayerFrame(player, 0));
  const identityNames = getIdentityNames(identity);

  const playerNames = new Set([frameName.toLowerCase(), ...identityNames]);

  const teams = [replay.meta.team_zero ?? [], replay.meta.team_one ?? []];

  for (const team of teams) {
    for (const matchPlayer of team) {
      if (identitiesMatch(identity, matchPlayer.remote_id)) {
        return matchPlayer;
      }

      const matchNames = [
        matchPlayer.name,
        ...getIdentityNames(matchPlayer.remote_id),
      ]
        .filter(Boolean)
        .map((name) => String(name).toLowerCase());

      if (matchNames.some((name) => playerNames.has(name))) {
        return matchPlayer;
      }
    }
  }

  return null;
}

// ==========================================
// FINAL MATCH STATISTICS
// ==========================================

export function getMatchStat(replay, player, statName) {
  const matchData = getPlayerMatchData(replay, player);
  const stats = matchData?.stats;

  if (stats instanceof Map) {
    return stats.get(statName) ?? 0;
  }

  if (Array.isArray(stats)) {
    return stats.find(([name]) => name === statName)?.[1] ?? 0;
  }

  return 0;
}

export function getPlayerMatchStats(replay, player) {
  return {
    score: getMatchStat(replay, player, "Score"),
    goals: getMatchStat(replay, player, "Goals"),
    assists: getMatchStat(replay, player, "Assists"),
    saves: getMatchStat(replay, player, "Saves"),
    shots: getMatchStat(replay, player, "Shots"),
  };
}

// ==========================================
// LIVE PLAYER STATISTICS
// ==========================================

function eventBelongsToPlayer(replay, eventIdentity, player) {
  if (!eventIdentity || !player) return false;

  const playerIdentity = getPlayerIdentity(player);

  if (identitiesMatch(playerIdentity, eventIdentity)) {
    return true;
  }

  const matchData = getPlayerMatchData(replay, player);

  if (
    matchData?.remote_id &&
    identitiesMatch(matchData.remote_id, eventIdentity)
  ) {
    return true;
  }

  const eventNames = new Set(getIdentityNames(eventIdentity));

  if (eventNames.size === 0) return false;

  const playerName = getPlayerName(getPlayerFrame(player, 0)).toLowerCase();
  const metadataName = matchData?.name?.toLowerCase();

  return (
    eventNames.has(playerName) || (metadataName && eventNames.has(metadataName))
  );
}

export function getPlayerEventStats(replay, player, frameIndex) {
  const events = replay?.player_stat_events ?? [];

  const stats = {
    assists: 0,
    saves: 0,
    shots: 0,
  };

  for (const event of events) {
    if (event.frame > frameIndex) continue;

    if (!eventBelongsToPlayer(replay, event.player, player)) {
      continue;
    }

    switch (event.kind) {
      case "Assist":
        stats.assists++;
        break;

      case "Save":
        stats.saves++;
        break;

      case "Shot":
        stats.shots++;
        break;
    }
  }

  return stats;
}

export function getPlayerGoals(replay, player, frameIndex) {
  const events = replay?.goal_events ?? [];

  return events.filter((event) => {
    return (
      event.frame <= frameIndex &&
      eventBelongsToPlayer(replay, event.player, player)
    );
  }).length;
}

export function getPlayerLiveStats(replay, player, frameIndex) {
  const eventStats = getPlayerEventStats(replay, player, frameIndex);

  return {
    goals: getPlayerGoals(replay, player, frameIndex),
    assists: eventStats.assists,
    saves: eventStats.saves,
    shots: eventStats.shots,
  };
}

// ==========================================
// DEMOLITION STATISTICS
// ==========================================

export function getPlayerDemolitionStats(
  replay,
  player,
  frameIndex = Infinity,
) {
  const demolitions = replay?.demolish_infos ?? [];

  let dealt = 0;
  let received = 0;

  for (const demolition of demolitions) {
    // Don't count demolitions that haven't happened yet.
    if (demolition.frame > frameIndex) continue;

    if (eventBelongsToPlayer(replay, demolition.attacker, player)) {
      dealt++;
    }

    if (eventBelongsToPlayer(replay, demolition.victim, player)) {
      received++;
    }
  }

  return { dealt, received };
}

// ==========================================
// RECONSTRUCTED LIVE SCORE
// ==========================================

// These are the standard Rocket League point values for the
// event types available in the replay data.
//
// IMPORTANT: This cannot reproduce the complete in-game score.
// Other scoring events, such as clears and centers, aren't currently
// accounted for because we haven't established that the replay data
// exposes them in a usable form.

const SCORE_VALUES = {
  goal: 100,
  assist: 50,
  save: 50,
  shot: 10,
  demolition: 20,
};

export function getPlayerScore(replay, player, frameIndex) {
  if (!player || frameIndex == null) return 0;

  const liveStats = getPlayerLiveStats(replay, player, frameIndex);
  const demolitionStats = getPlayerDemolitionStats(replay, player, frameIndex);

  return (
    liveStats.goals * SCORE_VALUES.goal +
    liveStats.assists * SCORE_VALUES.assist +
    liveStats.saves * SCORE_VALUES.save +
    liveStats.shots * SCORE_VALUES.shot +
    demolitionStats.dealt * SCORE_VALUES.demolition
  );
}

// ==========================================
// PLAYER STATISTICS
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

    boost: getBoostAmount(frame),
    boostActive: isBoostActive(frame),

    position: getPosData(frame),
    rotation: getRotationData(frame),
    linearVelocity: getLinearVelocity(frame),
    angularVelocity: getAngularVelocity(frame),

    sleeping: isSleeping(frame),
    jumping: isJumping(frame),
    doubleJumping: isDoubleJumping(frame),
    dodging: isDodging(frame),
    powersliding: isPowersliding(frame),

    camera: getCameraData(frame),

    ...liveStats,

    // Reconstructed score at the selected replay frame.
    score: getPlayerScore(replay, player, frameIndex),

    demolitions: demolitionStats.dealt,
    demolished: demolitionStats.received,
  };
}

// ==========================================
// POSITION, ROTATION AND PHYSICS
// ==========================================

export function getPosData(frame) {
  return frame?.Data?.rigid_body?.location ?? null;
}

export function getRotationData(frame) {
  return frame?.Data?.rigid_body?.rotation ?? null;
}

export function getLinearVelocity(frame) {
  return frame?.Data?.rigid_body?.linear_velocity ?? null;
}

export function getAngularVelocity(frame) {
  return frame?.Data?.rigid_body?.angular_velocity ?? null;
}

export function isSleeping(frame) {
  return frame?.Data?.rigid_body?.sleeping ?? false;
}

// ==========================================
// PLAYER GAMEPLAY DATA
// ==========================================

export function getBoostAmount(frame) {
  return frame?.Data?.boost_amount ?? 0;
}

export function isBoostActive(frame) {
  return frame?.Data?.boost_active ?? false;
}

export function isJumping(frame) {
  return frame?.Data?.jump_active ?? false;
}

export function isDoubleJumping(frame) {
  return frame?.Data?.double_jump_active ?? false;
}

export function isDodging(frame) {
  return frame?.Data?.dodge_active ?? false;
}

export function isPowersliding(frame) {
  return frame?.Data?.powerslide_active ?? false;
}

export function getCameraData(frame) {
  return frame?.Data?.camera ?? null;
}

// ==========================================
// GAME TIMING
// ==========================================

export function getFrameTime(replay, frameIndex) {
  return getFrameMetadata(replay, frameIndex)?.time ?? null;
}

export function getSecondsRemaining(replay, frameIndex) {
  return getFrameMetadata(replay, frameIndex)?.seconds_remaining ?? null;
}

export function getGameFrame(replay, frameIndex) {
  const metadata = getFrameMetadata(replay, frameIndex);
  const ballFrame = getBallFrame(replay, frameIndex);

  const players = getPlayers(replay)
    .map((player, playerIndex) => {
      const frame = getPlayerFrame(player, frameIndex);

      if (!frame?.Data?.rigid_body) return null;

      return {
        id: getPlayerId(player),
        identity: getPlayerIdentity(player),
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
    time: metadata?.time,
    secondsRemaining: metadata?.seconds_remaining,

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
// FRAME INTERPOLATION
// ==========================================

function interpolatePosition(a, b, alpha) {
  if (!a || !b) return a ?? b;

  return {
    x: THREE.MathUtils.lerp(a.x, b.x, alpha),
    y: THREE.MathUtils.lerp(a.y, b.y, alpha),
    z: THREE.MathUtils.lerp(a.z, b.z, alpha),
  };
}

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

export function getInterpolatedGameFrame(replay, framePosition) {
  const frameCount = getFrameCount(replay);

  if (frameCount === 0) return null;

  const safePosition = THREE.MathUtils.clamp(framePosition, 0, frameCount - 1);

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
