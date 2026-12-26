import * as THREE from "three";

// ==========================================
// ARENA DIMENSIONS
// ==========================================

const HALF_WIDTH = 4096;
const HALF_LENGTH = 5120;

const WALL_HEIGHT = 2044;
const WALL_THICKNESS = 40;

const CORNER_CUT_X = 1152;
const CORNER_CUT_Y = 1152;

const SIDE_JOINT_RADIUS = 900;
const END_JOINT_RADIUS = 900;

const GOAL_HALF_WIDTH = 892.755;
const GOAL_HEIGHT = 642.775;

// ==========================================
// ROUNDED ARENA OUTLINE
// ==========================================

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

    return { incomingPoint, centre, turn };
  });

  const outline = [];
  const segmentsPerRadian = 16;

  for (let i = 0; i < corners.length; i++) {
    const corner = corners[i];

    const startAngle = Math.atan2(
      corner.incomingPoint[1] - corner.centre[1],
      corner.incomingPoint[0] - corner.centre[0],
    );

    const segmentCount = Math.ceil(corner.turn * segmentsPerRadian);

    outline.push(corner.incomingPoint);

    for (let j = 1; j <= segmentCount; j++) {
      const angle = startAngle + corner.turn * (j / segmentCount);

      outline.push([
        corner.centre[0] + Math.cos(angle) * radii[i],
        corner.centre[1] + Math.sin(angle) * radii[i],
      ]);
    }
  }

  return outline;
}

// ==========================================
// ADD GOAL BOUNDARIES TO OUTLINE
// ==========================================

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
// CONTINUOUS PERIMETER WALL GEOMETRY
// ==========================================

function createWallGeometry(points) {
  const halfThickness = WALL_THICKNESS / 2;
  const left = [];
  const right = [];

  for (let i = 0; i < points.length; i++) {
    const previous = points[(i - 1 + points.length) % points.length];
    const next = points[(i + 1) % points.length];

    const previousDx = points[i][0] - previous[0];
    const previousDz = points[i][1] - previous[1];

    const nextDx = next[0] - points[i][0];
    const nextDz = next[1] - points[i][1];

    const previousLength = Math.hypot(previousDx, previousDz);
    const nextLength = Math.hypot(nextDx, nextDz);

    const previousNormal = [
      -previousDz / previousLength,
      previousDx / previousLength,
    ];

    const nextNormal = [-nextDz / nextLength, nextDx / nextLength];

    const combined = [
      previousNormal[0] + nextNormal[0],
      previousNormal[1] + nextNormal[1],
    ];

    const combinedLength = Math.hypot(...combined);

    const normal =
      combinedLength > 0.0001
        ? combined.map((v) => v / combinedLength)
        : nextNormal;

    const denominator = normal[0] * nextNormal[0] + normal[1] * nextNormal[1];

    const offset =
      Math.abs(denominator) > 0.0001
        ? Math.min(halfThickness / Math.abs(denominator), halfThickness * 4)
        : halfThickness;

    left.push([
      points[i][0] + normal[0] * offset,
      points[i][1] + normal[1] * offset,
    ]);

    right.push([
      points[i][0] - normal[0] * offset,
      points[i][1] - normal[1] * offset,
    ]);
  }

  const vertices = [];

  function addTriangle(a, b, c) {
    vertices.push(...a, ...b, ...c);
  }

  function addQuad(a, b, c, d) {
    addTriangle(a, b, c);
    addTriangle(a, c, d);
  }

  function point3(point, height) {
    return [point[0], height, point[1]];
  }

  function getBottomHeight(start, end) {
    const middleX = (start[0] + end[0]) / 2;
    const middleZ = (start[1] + end[1]) / 2;

    const isGoalOpening =
      Math.abs(Math.abs(middleZ) - HALF_LENGTH) < 0.001 &&
      Math.abs(middleX) < GOAL_HALF_WIDTH;

    return isGoalOpening ? GOAL_HEIGHT : 0;
  }

  const bottomHeights = [];

  for (let i = 0; i < points.length; i++) {
    const nextIndex = (i + 1) % points.length;
    bottomHeights.push(getBottomHeight(points[i], points[nextIndex]));
  }

  for (let i = 0; i < points.length; i++) {
    const nextIndex = (i + 1) % points.length;

    const bottom = bottomHeights[i];

    const bottomLeftStart = point3(left[i], bottom);
    const bottomLeftEnd = point3(left[nextIndex], bottom);

    const bottomRightStart = point3(right[i], bottom);
    const bottomRightEnd = point3(right[nextIndex], bottom);

    const topLeftStart = point3(left[i], WALL_HEIGHT);
    const topLeftEnd = point3(left[nextIndex], WALL_HEIGHT);

    const topRightStart = point3(right[i], WALL_HEIGHT);
    const topRightEnd = point3(right[nextIndex], WALL_HEIGHT);

    addQuad(bottomLeftStart, bottomLeftEnd, topLeftEnd, topLeftStart);
    addQuad(bottomRightEnd, bottomRightStart, topRightStart, topRightEnd);
    addQuad(topLeftStart, topLeftEnd, topRightEnd, topRightStart);
    addQuad(bottomRightStart, bottomRightEnd, bottomLeftEnd, bottomLeftStart);

    const previousBottom =
      bottomHeights[(i - 1 + points.length) % points.length];

    if (bottom !== previousBottom) {
      const lower = Math.min(bottom, previousBottom);
      const upper = Math.max(bottom, previousBottom);

      const a = point3(left[i], lower);
      const b = point3(right[i], lower);
      const c = point3(right[i], upper);
      const d = point3(left[i], upper);

      const reverseWinding = points[i][0] * points[i][1] < 0;

      if (reverseWinding) {
        addQuad(d, c, b, a);
      } else {
        addQuad(a, b, c, d);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );

  geometry.computeVertexNormals();

  // Explicit bounds for reliable camera frustum culling.
  geometry.boundingSphere = new THREE.Sphere(
    new THREE.Vector3(0, WALL_HEIGHT / 2, 0),
    Math.sqrt(HALF_WIDTH ** 2 + HALF_LENGTH ** 2 + (WALL_HEIGHT / 2) ** 2) +
      WALL_THICKNESS * 2,
  );

  return geometry;
}

// ==========================================
// EXPORTED ARENA FUNCTIONS
// ==========================================

export function createArenaOutline() {
  return addGoalBoundaries(getRoundedOutline());
}

export function createArenaWallGeometry(outline) {
  return createWallGeometry(outline);
}

// ==========================================
// GOAL RIM GEOMETRY
// ==========================================

export function createGoalRimGeometry() {
  const vertices = [];

  function addLine(start, end) {
    vertices.push(...start, ...end);
  }

  for (const sign of [-1, 1]) {
    const z = sign * (HALF_LENGTH + 1);

    const left = -GOAL_HALF_WIDTH;
    const right = GOAL_HALF_WIDTH;

    // Left upright.
    addLine([left, 0, z], [left, GOAL_HEIGHT, z]);

    // Top of goal.
    addLine([left, GOAL_HEIGHT, z], [right, GOAL_HEIGHT, z]);

    // Right upright.
    addLine([right, GOAL_HEIGHT, z], [right, 0, z]);
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );

  return geometry;
}
