import { getPlayerFrame } from "../frame/frameHelpers";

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

// ==========================================
// IDENTITY COMPARISON
// ==========================================

export function getIdentityIdentifiers(identity) {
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

export function getIdentityNames(identity) {
  if (!identity || typeof identity !== "object") return [];

  const names = [];

  for (const value of Object.values(identity)) {
    if (value && typeof value === "object" && value.name) {
      names.push(String(value.name).toLowerCase());
    }
  }

  return names;
}

export function identitiesMatch(first, second) {
  const firstIds = new Set(getIdentityIdentifiers(first));

  return getIdentityIdentifiers(second).some((id) => firstIds.has(id));
}

// ==========================================
// MATCH PLAYER LOOKUP
// ==========================================

export function getPlayerMatchData(replay, player) {
  if (!replay?.meta || !player) return null;

  const identity = getPlayerIdentity(player);
  const frameName = getPlayerName(getPlayerFrame(player, 0));

  const playerNames = new Set([
    ...(frameName !== "Unknown" ? [frameName.toLowerCase()] : []),
    ...getIdentityNames(identity),
  ]);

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
