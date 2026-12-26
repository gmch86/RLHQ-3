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

// Create flat vertical wall panels from the arena outline.
function createWallGeometry(outline) {
  const vertices = [];

  function addTriangle(a, b, c) {
    vertices.push(...a, ...b, ...c);
  }

  function addQuad(a, b, c, d) {
    addTriangle(a, b, c);
    addTriangle(a, c, d);
  }

  function getBottomHeight(start, end) {
    const middleX = (start[0] + end[0]) / 2;
    const middleZ = (start[1] + end[1]) / 2;

    const isGoalOpening =
      Math.abs(Math.abs(middleZ) - HALF_LENGTH) < EPSILON &&
      Math.abs(middleX) < GOAL_HALF_WIDTH;

    return isGoalOpening ? GOAL_HEIGHT : 0;
  }

  for (let i = 0; i < outline.length; i++) {
    const start = outline[i];
    const end = outline[(i + 1) % outline.length];

    const bottom = getBottomHeight(start, end);

    const bottomStart = [start[0], bottom, start[1]];
    const bottomEnd = [end[0], bottom, end[1]];

    const topStart = [start[0], WALL_HEIGHT, start[1]];
    const topEnd = [end[0], WALL_HEIGHT, end[1]];

    addQuad(bottomStart, bottomEnd, topEnd, topStart);
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );

  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

export default function ArenaWalls() {
  const wallGeometry = useMemo(() => {
    const outline = getArenaOutline();
    return createWallGeometry(outline);
  }, []);

  return (
    <mesh geometry={wallGeometry}>
      <meshStandardMaterial
        color={ARENA_COLORS.walls}
        side={THREE.DoubleSide}
        transparent
        opacity={ARENA_MATERIALS.wallOpacity}
        metalness={0.5}
        roughness={0.4}
        depthWrite={false}
      />
    </mesh>
  );
}
