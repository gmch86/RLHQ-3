import { useEffect, useRef } from "react";

// How long the director must keep a player before switching.
const MINIMUM_HOLD_FRAMES = 10;

// How much better another player must score before switching.
const SWITCH_THRESHOLD = 50;

// Maximum benefit awarded for moving towards the ball.
const MAX_APPROACH_BONUS = 300;

function getPlayerScore(player, ballPosition) {
  if (!player?.position || !ballPosition) {
    return Infinity;
  }

  const dx = ballPosition.x - player.position.x;
  const dy = ballPosition.y - player.position.y;
  const dz = ballPosition.z - player.position.z;

  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

  // Calculate how quickly the player is approaching the ball.
  const velocity = player.linearVelocity;

  let approachBonus = 0;

  if (velocity && distance > 0) {
    const closingSpeed =
      (velocity.x * dx + velocity.y * dy + velocity.z * dz) / distance;

    approachBonus = Math.min(
      MAX_APPROACH_BONUS,
      Math.max(0, closingSpeed * 0.5),
    );
  }

  // Lower scores indicate more relevant players.
  return distance - approachBonus;
}

export default function AutoDirector({
  frame,
  frameIndex,
  selectedPlayerIndex,
  setSelectedPlayerIndex,
  enabled,
}) {
  const lastSwitchFrame = useRef(-MINIMUM_HOLD_FRAMES);
  const initialised = useRef(false);

  useEffect(() => {
    if (!enabled || !frame?.ball?.position || !frame.players?.length) {
      return;
    }

    const players = frame.players;

    const scoredPlayers = players
      .map((player) => ({
        playerIndex: player.playerIndex,
        score: getPlayerScore(player, frame.ball.position),
      }))
      .filter((player) => Number.isFinite(player.score))
      .sort((a, b) => a.score - b.score);

    if (scoredPlayers.length === 0) return;

    const bestPlayer = scoredPlayers[0];

    // Choose an initial target immediately.
    if (!initialised.current) {
      setSelectedPlayerIndex(bestPlayer.playerIndex);
      lastSwitchFrame.current = frameIndex;
      initialised.current = true;
      return;
    }

    const currentPlayer = scoredPlayers.find(
      (player) => player.playerIndex === selectedPlayerIndex,
    );

    // If the current player is unavailable, choose another immediately.
    if (!currentPlayer) {
      setSelectedPlayerIndex(bestPlayer.playerIndex);
      lastSwitchFrame.current = frameIndex;
      return;
    }

    // Don't switch targets too frequently.
    if (frameIndex - lastSwitchFrame.current < MINIMUM_HOLD_FRAMES) {
      return;
    }

    // Only switch when another player is significantly more relevant.
    if (
      bestPlayer.playerIndex !== selectedPlayerIndex &&
      bestPlayer.score < currentPlayer.score - SWITCH_THRESHOLD
    ) {
      setSelectedPlayerIndex(bestPlayer.playerIndex);
      lastSwitchFrame.current = frameIndex;
    }
  }, [enabled, frame, frameIndex, selectedPlayerIndex, setSelectedPlayerIndex]);

  // Reset the director when it is switched off.
  useEffect(() => {
    if (!enabled) {
      initialised.current = false;
    }
  }, [enabled]);

  return null;
}
