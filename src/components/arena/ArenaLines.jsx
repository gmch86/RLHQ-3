import { useMemo } from "react";
import * as THREE from "three";

import {
  getArenaOutline,
  HALF_LENGTH,
  GOAL_HALF_WIDTH,
  GOAL_HEIGHT,
} from "./arenaGeometry";

import { ARENA_COLORS } from "./arenaColors";

const PERIMETER_INSET = 0.998;
const MARKING_HEIGHT = -4.7;
const LINE_THICKNESS = 4;

// ==========================================
// PERIMETER
// ==========================================

function createPerimeterGeometry(outline) {
  const points = outline.map(
    ([x, z]) =>
      new THREE.Vector3(
        x * PERIMETER_INSET,
        MARKING_HEIGHT,
        z * PERIMETER_INSET,
      ),
  );

  return new THREE.BufferGeometry().setFromPoints(points);
}

// ==========================================
// GOAL OUTLINES
// ==========================================

function createGoalGeometry() {
  const vertices = [];

  function addLine(start, end) {
    vertices.push(...start, ...end);
  }

  for (const sign of [-1, 1]) {
    const z = sign * (HALF_LENGTH + 1) * PERIMETER_INSET;
    const left = -GOAL_HALF_WIDTH * PERIMETER_INSET;
    const right = GOAL_HALF_WIDTH * PERIMETER_INSET;

    addLine([left, MARKING_HEIGHT, z], [left, GOAL_HEIGHT, z]);

    addLine([left, GOAL_HEIGHT, z], [right, GOAL_HEIGHT, z]);

    addLine([right, GOAL_HEIGHT, z], [right, MARKING_HEIGHT, z]);
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );

  return geometry;
}

// ==========================================
// CENTRE MARKINGS
// ==========================================

function createCentreLineGeometry() {
  return new THREE.BoxGeometry(8192, LINE_THICKNESS, 12);
}

function createCentreCircleGeometry(innerRadius, outerRadius) {
  return new THREE.RingGeometry(innerRadius, outerRadius, 128);
}

// ==========================================
// COMPONENT
// ==========================================

export default function ArenaLines() {
  const perimeterGeometry = useMemo(
    () => createPerimeterGeometry(getArenaOutline()),
    [],
  );

  const goalGeometry = useMemo(() => createGoalGeometry(), []);

  const centreLineGeometry = useMemo(() => createCentreLineGeometry(), []);

  const centreCircleGeometry = useMemo(
    () => createCentreCircleGeometry(1014, 1034),
    [],
  );

  const centreAccentGeometry = useMemo(
    () => createCentreCircleGeometry(1005, 1010),
    [],
  );

  return (
    <group>
      {/* Arena perimeter */}
      <lineLoop geometry={perimeterGeometry} renderOrder={20}>
        <lineBasicMaterial
          color={ARENA_COLORS.perimeter}
          toneMapped={false}
          depthTest={false}
          depthWrite={false}
        />
      </lineLoop>

      {/* Goal outlines */}
      <lineSegments geometry={goalGeometry} renderOrder={21}>
        <lineBasicMaterial
          color={ARENA_COLORS.goalRims}
          toneMapped={false}
          depthTest={false}
          depthWrite={false}
        />
      </lineSegments>

      {/* Centre pitch markings */}
      <group position={[0, MARKING_HEIGHT, 0]}>
        {/* Separating line */}
        <mesh geometry={centreLineGeometry} renderOrder={10}>
          <meshBasicMaterial
            color={ARENA_COLORS.centreMarkings}
            toneMapped={false}
            depthTest={false}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Centre circle */}
        <mesh
          geometry={centreCircleGeometry}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={11}
        >
          <meshBasicMaterial
            color={ARENA_COLORS.centreMarkings}
            toneMapped={false}
            depthTest={false}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Inner circle accent */}
        <mesh
          geometry={centreAccentGeometry}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={12}
        >
          <meshBasicMaterial
            color={ARENA_COLORS.centreAccent}
            toneMapped={false}
            depthTest={false}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}
