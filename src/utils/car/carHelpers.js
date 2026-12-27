import { getIdentityIdentifiers } from "../player/playerIdentity";

// ==========================================
// IDENTITY COMPATIBILITY
// ==========================================

// Keep this export available for any existing files
// that previously imported it from carHelpers.js.
export { getIdentityIdentifiers };

// ==========================================
// DEMOLITION CHECKS
// ==========================================

export function isDemolitionVictim(player, demolition) {
  if (!player || !demolition?.victim) return false;

  const playerIdentity = player?.[0] ?? player;
  const victimIdentity = demolition.victim;

  const playerIdentifiers = new Set(getIdentityIdentifiers(playerIdentity));

  const victimIdentifiers = getIdentityIdentifiers(victimIdentity);

  return victimIdentifiers.some((identifier) =>
    playerIdentifiers.has(identifier),
  );
}
