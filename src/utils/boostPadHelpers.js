// ==========================================
// BOOST PAD STATE
// ==========================================

// Determine which boost pads are available at a given replay frame.
export function getAvailableBoostPads(pads, events, frameIndex) {
  if (!pads || !events) return [];

  // Every pad starts available.
  const availability = new Map(pads.map((pad) => [pad.pad_id, true]));

  // Apply every event that has occurred by the current frame.
  for (const event of events) {
    if (event.frame > frameIndex) continue;

    const eventType =
      typeof event.kind === "string"
        ? event.kind
        : Object.keys(event.kind ?? {})[0];

    if (eventType === "PickedUp") {
      availability.set(event.pad_id, false);
    } else if (eventType === "Available") {
      availability.set(event.pad_id, true);
    }
  }

  // Return only pads that are currently available.
  return pads.filter((pad) => availability.get(pad.pad_id));
}
