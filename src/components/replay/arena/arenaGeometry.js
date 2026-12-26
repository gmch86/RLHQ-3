// ==========================================
// ARENA DIMENSIONS
// ==========================================

export const HALF_WIDTH = 4096;
export const HALF_LENGTH = 5120;

export const WALL_HEIGHT = 2044;

export const CORNER_CUT_X = 1152;
export const CORNER_CUT_Y = 1152;

export const SIDE_JOINT_RADIUS = 900;
export const END_JOINT_RADIUS = 900;

export const GOAL_HALF_WIDTH = 892.755;
export const GOAL_WIDTH = GOAL_HALF_WIDTH * 2;
export const GOAL_HEIGHT = 642.775;

// ==========================================
// ROUNDED ARENA OUTLINE
// ==========================================

// Returns the arena boundary as [x, z] coordinate pairs.
function getRoundedOutline() {
  const points = [
    [-HALF_WIDTH + CORNER_CUT_X, -HALF_LENGTH],
    [HALF_WIDTH - CORNER_CUT_X, -HALF_LENGTH],
    [HALF_WIDTH, -HALF_LENGTH + CORNER_CUT_Y],
    [HALF_WIDTH, HALF_LENGTH - CORNER_CUT_Y],
    [HALF_WIDTH - CORNER_CUT_X, HALF_LENGTH],
    [-HALF_WIDTH + CORNER_CUT_X, HALF_LENGTH],
    [-HALF_WIDTH, HALF_LENGTH - CORNER_CUT_Y],
    [-HALF_WIDTH, -HALF_LENGTH + CORNER_CUT_Y],
  ];

  const radii = [
    END_JOINT_RADIUS,
    END_JOINT_RADIUS,
    SIDE_JOINT_RADIUS,
    SIDE_JOINT_RADIUS,
    END_JOINT_RADIUS,
    END_JOINT_RADIUS,
    SIDE_JOINT_RADIUS,
    SIDE_JOINT_RADIUS,
  ];

  const corners = points.map((point, i) => {
    const previous = points[(i - 1 + points.length) % points.length];
    const next = points[(i + 1) % points.length];

    const incoming = [point[0] - previous[0], point[1] - previous[1]];

    const outgoing = [next[0] - point[0], next[1] - point[1]];

    const incomingLength = Math.hypot(...incoming);
    const outgoingLength = Math.hypot(...outgoing);

    const incomingUnit = incoming.map((v) => v / incomingLength);
    const outgoingUnit = outgoing.map((v) => v / outgoingLength);

    const dot =
      incomingUnit[0] * outgoingUnit[0] + incomingUnit[1] * outgoingUnit[1];

    const turn = Math.acos(Math.max(-1, Math.min(1, dot)));

    const radius = radii[i];
    const distance = radius * Math.tan(turn / 2);

    const incomingPoint = [
      point[0] - incomingUnit[0] * distance,
      point[1] - incomingUnit[1] * distance,
    ];

    const centre = [
      incomingPoint[0] - incomingUnit[1] * radius,
      incomingPoint[1] + incomingUnit[0] * radius,
    ];

    return { incomingPoint, centre, turn, radius };
  });

  const outline = [];
  const segmentsPerRadian = 16;

  for (const corner of corners) {
    const startAngle = Math.atan2(
      corner.incomingPoint[1] - corner.centre[1],
      corner.incomingPoint[0] - corner.centre[0],
    );

    const segmentCount = Math.ceil(corner.turn * segmentsPerRadian);

    outline.push(corner.incomingPoint);

    for (let j = 1; j <= segmentCount; j++) {
      const angle = startAngle + corner.turn * (j / segmentCount);

      outline.push([
        corner.centre[0] + Math.cos(angle) * corner.radius,
        corner.centre[1] + Math.sin(angle) * corner.radius,
      ]);
    }
  }

  return outline;
}

// ==========================================
// GOAL OPENINGS
// ==========================================

// Adds the two goal edges to the back-wall outline.
// This allows the wall component to leave the goal openings clear.
function addGoalBoundaries(outline) {
  const result = [];
  const epsilon = 0.001;

  for (let i = 0; i < outline.length; i++) {
    const start = outline[i];
    const end = outline[(i + 1) % outline.length];

    result.push(start);

    const isBackWall =
      Math.abs(Math.abs(start[1]) - HALF_LENGTH) < epsilon &&
      Math.abs(Math.abs(end[1]) - HALF_LENGTH) < epsilon;

    if (!isBackWall) continue;

    const dx = end[0] - start[0];

    if (Math.abs(dx) < epsilon) continue;

    const breakpoints = [-GOAL_HALF_WIDTH, GOAL_HALF_WIDTH]
      .map((goalEdge) => (goalEdge - start[0]) / dx)
      .filter((t) => t > 0 && t < 1)
      .sort((a, b) => a - b);

    for (const t of breakpoints) {
      result.push([start[0] + dx * t, start[1] + (end[1] - start[1]) * t]);
    }
  }

  return result;
}

// ==========================================
// SHARED ARENA COORDINATES
// ==========================================

// Used by both ArenaFloor and ArenaWalls.
// Coordinates are [x, z], not Three.js Vector3 objects.

export function getArenaOutline() {
  return addGoalBoundaries(getRoundedOutline());
}
