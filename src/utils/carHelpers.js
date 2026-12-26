// Extract platform-specific player identifiers.
export function getIdentityIdentifiers(identity) {
  if (!identity || typeof identity !== "object") return [];

  const identifiers = [];

  for (const [platform, value] of Object.entries(identity)) {
    if (typeof value === "string" || typeof value === "number") {
      identifiers.push([platform, String(value).toLowerCase()]);
    } else if (value && typeof value === "object") {
      for (const [key, nestedValue] of Object.entries(value)) {
        if (
          typeof nestedValue === "string" ||
          typeof nestedValue === "number"
        ) {
          identifiers.push([
            `${platform}.${key}`,
            String(nestedValue).toLowerCase(),
          ]);
        }
      }
    }
  }

  return identifiers;
}

// Check whether a demolition belongs to a particular player.
export function isDemolitionVictim(player, demolition) {
  const playerIdentifiers = getIdentityIdentifiers(player?.identity);
  const victimIdentifiers = getIdentityIdentifiers(demolition?.victim);

  return playerIdentifiers.some(([playerPlatform, playerId]) =>
    victimIdentifiers.some(
      ([victimPlatform, victimId]) =>
        playerPlatform === victimPlatform && playerId === victimId,
    ),
  );
}
