import Car from "./Car";
import DemolitionExplosion from "./DemolitionExplosion";

// Extract platform-specific player identifiers.
function getIdentityIdentifiers(identity) {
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

// Check whether a demolition belongs to this player.
function isDemolitionVictim(player, demolition) {
  const playerIdentifiers = getIdentityIdentifiers(player.identity);
  const victimIdentifiers = getIdentityIdentifiers(demolition.victim);

  return playerIdentifiers.some(([playerPlatform, playerId]) =>
    victimIdentifiers.some(
      ([victimPlatform, victimId]) =>
        playerPlatform === victimPlatform && playerId === victimId,
    ),
  );
}

export default function Cars({ players, demolishInfos = [], frameIndex }) {
  if (!players) return null;

  const activeDemolitions = demolishInfos.filter(
    (demo) => frameIndex >= demo.frame,
  );

  return (
    <group>
      {players.map((player) => {
        const hasDemolition = activeDemolitions.some((demo) =>
          isDemolitionVictim(player, demo),
        );

        const isDemolished = hasDemolition && player.sleeping;

        return isDemolished ? null : <Car key={player.id} player={player} />;
      })}

      {activeDemolitions
        .filter((demo) => frameIndex - demo.frame < 36)
        .map((demo, index) => (
          <DemolitionExplosion
            key={`${demo.frame}-${index}`}
            position={demo.victim_location}
            frameIndex={frameIndex}
            demolitionFrame={demo.frame}
          />
        ))}
    </group>
  );
}
