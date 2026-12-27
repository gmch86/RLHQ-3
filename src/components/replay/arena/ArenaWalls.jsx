import { useMemo } from "react";
import * as THREE from "three";

import {
  getArenaOutline,
  HALF_LENGTH,
  GOAL_HALF_WIDTH,
  GOAL_HEIGHT,
  WALL_HEIGHT,
} from "./arenaGeometry";

import { ARENA_COLORS, ARENA_MATERIALS } from "./arenaColors";

const EPSILON = 0.001;

// Radius of the rounded upper goal corners.
const GOAL_CORNER_RADIUS = 120;

// Number of segments used to approximate each curve.
const GOAL_CURVE_SEGMENTS = 12;

// ==========================================
// WALL FADE
// ==========================================

function getWallOpacity(height) {
  const fadeStart = WALL_HEIGHT * ARENA_MATERIALS.wallFadeStart;
  const fadeEnd = WALL_HEIGHT * ARENA_MATERIALS.wallFadeEnd;

  const progress = THREE.MathUtils.clamp(
    (height - fadeStart) / (fadeEnd - fadeStart),
    0,
    1,
  );

  const fadeProgress = ARENA_MATERIALS.wallFadeSmoothness
    ? progress * progress * (3 - 2 * progress)
    : progress;

  return 1 - fadeProgress;
}

// ==========================================
// GOAL OPENING SHAPE
// ==========================================

// Returns the height of the rounded top edge of the goal opening.
function getGoalOpeningHeight(x) {
  const radius = GOAL_CORNER_RADIUS;

  const leftDistance = x + GOAL_HALF_WIDTH;
  const rightDistance = GOAL_HALF_WIDTH - x;

  if (leftDistance < radius) {
    return (
      GOAL_HEIGHT -
      radius +
      Math.sqrt(Math.max(0, radius * radius - (radius - leftDistance) ** 2))
    );
  }

  if (rightDistance < radius) {
    return (
      GOAL_HEIGHT -
      radius +
      Math.sqrt(Math.max(0, radius * radius - (radius - rightDistance) ** 2))
    );
  }

  return GOAL_HEIGHT;
}

// ==========================================
// GOAL BOUNDARIES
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

    const breakpoints = [-GOAL_HALF_WIDTH, GOAL_HALF_WIDTH];

    // Add points along both rounded corners.
    for (let j = 1; j < GOAL_CURVE_SEGMENTS; j++) {
      const distance = GOAL_CORNER_RADIUS * (j / GOAL_CURVE_SEGMENTS);

      breakpoints.push(-GOAL_HALF_WIDTH + distance);
      breakpoints.push(GOAL_HALF_WIDTH - distance);
    }

    const positions = breakpoints
      .map((x) => (x - start[0]) / dx)
      .filter((t) => t > 0 && t < 1)
      .sort((a, b) => a - b);

    for (const t of positions) {
      result.push([start[0] + dx * t, start[1] + (end[1] - start[1]) * t]);
    }
  }

  return result;
}

// ==========================================
// WALL GEOMETRY
// ==========================================

function createWallGeometry(outline) {
  const vertices = [];
  const wallAlphas = [];

  function addTriangle(a, b, c) {
    for (const point of [a, b, c]) {
      vertices.push(...point.position);
      wallAlphas.push(point.alpha);
    }
  }

  function addQuad(a, b, c, d) {
    addTriangle(a, b, c);
    addTriangle(a, c, d);
  }

  function createPoint(x, y, z, alpha) {
    return {
      position: [x, y, z],
      alpha,
    };
  }

  // Determine the bottom height at both ends of a wall segment.
  function getBottomHeights(start, end) {
    const middleX = (start[0] + end[0]) / 2;
    const middleZ = (start[1] + end[1]) / 2;

    const isGoalOpening =
      Math.abs(Math.abs(middleZ) - HALF_LENGTH) < EPSILON &&
      Math.abs(middleX) < GOAL_HALF_WIDTH;

    if (!isGoalOpening) {
      return [0, 0];
    }

    return [getGoalOpeningHeight(start[0]), getGoalOpeningHeight(end[0])];
  }

  const fadeStart = WALL_HEIGHT * ARENA_MATERIALS.wallFadeStart;

  for (let i = 0; i < outline.length; i++) {
    const start = outline[i];
    const end = outline[(i + 1) % outline.length];

    const [bottomStartHeight, bottomEndHeight] = getBottomHeights(start, end);

    const bottomStart = createPoint(start[0], bottomStartHeight, start[1], 1);

    const bottomEnd = createPoint(end[0], bottomEndHeight, end[1], 1);

    const topStart = createPoint(
      start[0],
      WALL_HEIGHT,
      start[1],
      getWallOpacity(WALL_HEIGHT),
    );

    const topEnd = createPoint(
      end[0],
      WALL_HEIGHT,
      end[1],
      getWallOpacity(WALL_HEIGHT),
    );

    const fadeHeightStart = Math.max(bottomStartHeight, fadeStart);

    const fadeHeightEnd = Math.max(bottomEndHeight, fadeStart);

    const fadeStartStart = createPoint(
      start[0],
      fadeHeightStart,
      start[1],
      getWallOpacity(fadeHeightStart),
    );

    const fadeStartEnd = createPoint(
      end[0],
      fadeHeightEnd,
      end[1],
      getWallOpacity(fadeHeightEnd),
    );

    // Lower section remains fully opaque.
    if (
      fadeHeightStart > bottomStartHeight ||
      fadeHeightEnd > bottomEndHeight
    ) {
      addQuad(bottomStart, bottomEnd, fadeStartEnd, fadeStartStart);
    }

    // Upper section fades towards transparency.
    addQuad(fadeStartStart, fadeStartEnd, topEnd, topStart);
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );

  geometry.setAttribute(
    "wallAlpha",
    new THREE.Float32BufferAttribute(wallAlphas, 1),
  );

  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

// ==========================================
// WALL MATERIAL
// ==========================================

function createWallMaterial() {
  const material = new THREE.MeshStandardMaterial({
    color: ARENA_COLORS.walls,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: ARENA_MATERIALS.wallOpacity,
    metalness: ARENA_MATERIALS.wallMetalness,
    roughness: ARENA_MATERIALS.wallRoughness,
    depthWrite: false,
  });

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `
        #include <common>
        attribute float wallAlpha;
        varying float vWallAlpha;
      `,
    );

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
        #include <begin_vertex>
        vWallAlpha = wallAlpha;
      `,
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `
        #include <common>
        varying float vWallAlpha;
      `,
    );

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
        #include <color_fragment>
        diffuseColor.a *= vWallAlpha;
      `,
    );
  };

  return material;
}

// ==========================================
// COMPONENT
// ==========================================

export default function ArenaWalls() {
  const wallGeometry = useMemo(
    () => createWallGeometry(addGoalBoundaries(getArenaOutline())),
    [],
  );

  const wallMaterial = useMemo(() => createWallMaterial(), []);

  return <mesh geometry={wallGeometry} material={wallMaterial} />;
}
