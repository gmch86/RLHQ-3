// Compare two replay player identities.
// Supports Epic and PlayStation identities.
export function arePlayerIdentitiesEqual(first, second) {
  if (!first || !second) return false;

  if (first.Epic && second.Epic) {
    return first.Epic === second.Epic;
  }

  if (first.PlayStation && second.PlayStation) {
    return first.PlayStation.online_id === second.PlayStation.online_id;
  }

  return false;
}

// Find the selected player's camera event stream.
export function getPlayerCameraEvents(cameraEvents, identity) {
  if (!cameraEvents || !identity) return [];

  const matchingEntry = cameraEvents.find(([eventIdentity]) =>
    arePlayerIdentitiesEqual(eventIdentity, identity),
  );

  return matchingEntry?.[1] ?? [];
}

// Get the most recent camera state at the current replay frame.
export function getPlayerCameraState(events, frameIndex) {
  if (!events?.length) return null;

  let currentState = null;

  for (const event of events) {
    if (event.frame > frameIndex) break;

    currentState = event;
  }

  return currentState;
}
