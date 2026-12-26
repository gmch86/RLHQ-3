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

// ==========================================
// WALL FADE
// ==========================================

// Calculate transparency based on wall height.
function getWallOpacity(height) {
  const fadeStart = WALL_HEIGHT * ARENA_MATERIALS.wallFadeStart;

  const fadeEnd = WALL_HEIGHT * ARENA_MATERIALS.wallFadeEnd;

  const progress = THREE.MathUtils.clamp(
    (height - fadeStart) / (fadeEnd - fadeStart),
    0,
    1,
  );

  // Optionally smooth the fade transition.
  const fadeProgress = ARENA_MATERIALS.wallFadeSmoothness
    ? progress * progress * (3 - 2 * progress)
    : progress;

  return 1 - fadeProgress;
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

  function getBottomHeight(start, end) {
    const middleX = (start[0] + end[0]) / 2;
    const middleZ = (start[1] + end[1]) / 2;

    const isGoalOpening =
      Math.abs(Math.abs(middleZ) - HALF_LENGTH) < EPSILON &&
      Math.abs(middleX) < GOAL_HALF_WIDTH;

    return isGoalOpening ? GOAL_HEIGHT : 0;
  }

  const fadeStart = WALL_HEIGHT * ARENA_MATERIALS.wallFadeStart;

  for (let i = 0; i < outline.length; i++) {
    const start = outline[i];
    const end = outline[(i + 1) % outline.length];

    const bottom = getBottomHeight(start, end);

    const bottomStart = createPoint(start[0], bottom, start[1], 1);

    const bottomEnd = createPoint(end[0], bottom, end[1], 1);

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

    // The fade cannot begin below the wall's bottom.
    const fadeHeight = Math.max(bottom, fadeStart);

    const fadeStartStart = createPoint(
      start[0],
      fadeHeight,
      start[1],
      getWallOpacity(fadeHeight),
    );

    const fadeStartEnd = createPoint(
      end[0],
      fadeHeight,
      end[1],
      getWallOpacity(fadeHeight),
    );

    // Lower section remains fully opaque.
    if (fadeHeight > bottom) {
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
  const wallGeometry = useMemo(() => createWallGeometry(getArenaOutline()), []);

  const wallMaterial = useMemo(() => createWallMaterial(), []);

  return <mesh geometry={wallGeometry} material={wallMaterial} />;
}
