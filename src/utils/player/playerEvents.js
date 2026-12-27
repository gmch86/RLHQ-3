import { getPlayerFrame } from "../frame/frameHelpers";

import {
  getPlayerIdentity,
  getPlayerName,
  getIdentityNames,
  identitiesMatch,
  getPlayerMatchData,
} from "./playerIdentity";

// ==========================================
// EVENT PLAYER MATCHING
// ==========================================

function eventBelongsToPlayer(
  eventIdentity,
  playerIdentity,
  playerNames,
  matchIdentity,
  matchNames,
) {
  if (!eventIdentity) return false;

  if (identitiesMatch(playerIdentity, eventIdentity)) {
    return true;
  }

  if (matchIdentity && identitiesMatch(matchIdentity, eventIdentity)) {
    return true;
  }

  const eventNames = getIdentityNames(eventIdentity);

  return eventNames.some(
    (name) => playerNames.has(name) || matchNames.has(name),
  );
}

function createPlayerEventMatcher(replay, player) {
  const identity = getPlayerIdentity(player);
  const matchData = getPlayerMatchData(replay, player);

  const frameName = getPlayerName(getPlayerFrame(player, 0));

  const playerNames = new Set(
    frameName === "Unknown" ? [] : [frameName.toLowerCase()],
  );

  const matchNames = new Set(
    [matchData?.name, ...getIdentityNames(matchData?.remote_id)]
      .filter(Boolean)
      .map((name) => String(name).toLowerCase()),
  );

  return (eventIdentity) =>
    eventBelongsToPlayer(
      eventIdentity,
      identity,
      playerNames,
      matchData?.remote_id,
      matchNames,
    );
}

// ==========================================
// EVENT COUNTING
// ==========================================

function countPlayerEvents(events, frameIndex, matcher, identityKey) {
  let count = 0;

  for (const event of events) {
    if (event.frame > frameIndex) continue;

    if (matcher(event[identityKey])) {
      count++;
    }
  }

  return count;
}

// ==========================================
// PLAYER EVENT STATISTICS
// ==========================================

export function getPlayerEventStats(replay, player, frameIndex) {
  const matcher = createPlayerEventMatcher(replay, player);

  const events = replay?.player_stat_events ?? [];

  return {
    assists: events.filter(
      (event) =>
        event.kind === "Assist" &&
        event.frame <= frameIndex &&
        matcher(event.player),
    ).length,

    saves: events.filter(
      (event) =>
        event.kind === "Save" &&
        event.frame <= frameIndex &&
        matcher(event.player),
    ).length,

    shots: events.filter(
      (event) =>
        event.kind === "Shot" &&
        event.frame <= frameIndex &&
        matcher(event.player),
    ).length,
  };
}

// ==========================================
// GOALS
// ==========================================

export function getPlayerGoals(replay, player, frameIndex) {
  const matcher = createPlayerEventMatcher(replay, player);

  return countPlayerEvents(
    replay?.goal_events ?? [],
    frameIndex,
    matcher,
    "player",
  );
}

// ==========================================
// DEMOLITIONS
// ==========================================

export function getPlayerDemolitionStats(
  replay,
  player,
  frameIndex = Infinity,
) {
  const matcher = createPlayerEventMatcher(replay, player);

  const demolitions = replay?.demolish_infos ?? [];

  let dealt = 0;
  let received = 0;

  for (const demolition of demolitions) {
    if (demolition.frame > frameIndex) continue;

    if (matcher(demolition.attacker)) dealt++;
    if (matcher(demolition.victim)) received++;
  }

  return { dealt, received };
}

// ==========================================
// COMBINED LIVE EVENT STATISTICS
// ==========================================

export function getPlayerLiveStats(replay, player, frameIndex) {
  const eventStats = getPlayerEventStats(replay, player, frameIndex);

  return {
    goals: getPlayerGoals(replay, player, frameIndex),
    assists: eventStats.assists,
    saves: eventStats.saves,
    shots: eventStats.shots,
  };
}
