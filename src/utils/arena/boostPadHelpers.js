// ==========================================
// BOOST PAD AVAILABILITY
// ==========================================

export function getAvailableBoostPads(
  pads = [],
  events = [],
  frameIndex = Infinity,
) {
  if (!Array.isArray(pads)) return [];

  // Start with every boost pad available.
  const padStates = new Map(
    pads.map((pad) => [
      pad.pad_id,
      {
        ...pad,
        available: true,
      },
    ]),
  );

  // Apply events up to the selected replay frame.
  for (const event of events) {
    if (event.frame > frameIndex) continue;

    const pad = padStates.get(event.pad_id);

    if (!pad) continue;

    if (event.kind?.PickedUp) {
      pad.available = false;
    } else if (event.kind === "Available") {
      pad.available = true;
    }
  }

  return Array.from(padStates.values()).filter((pad) => pad.available);
}
