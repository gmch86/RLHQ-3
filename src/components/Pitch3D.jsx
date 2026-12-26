import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text, Billboard } from "@react-three/drei";
import { useRef } from "react";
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

    // Calculate both goal-edge positions along this wall.
    // Sorting by t preserves the direction of travel,
    // regardless of which end of the arena we're on.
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

  // Calculate the thickness offset around the entire outline.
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

  // Build the inside, outside, top and bottom surfaces.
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

    // Outside face.
    addQuad(bottomLeftStart, bottomLeftEnd, topLeftEnd, topLeftStart);

    // Inside face.
    addQuad(bottomRightEnd, bottomRightStart, topRightStart, topRightEnd);

    // Top surface.
    addQuad(topLeftStart, topLeftEnd, topRightEnd, topRightStart);

    // Bottom surface.
    addQuad(bottomRightStart, bottomRightEnd, bottomLeftEnd, bottomLeftStart);

    // Close the vertical transition at each goal edge.
    const previousBottom =
      bottomHeights[(i - 1 + points.length) % points.length];

    if (bottom !== previousBottom) {
      const lower = Math.min(bottom, previousBottom);
      const upper = Math.max(bottom, previousBottom);

      const a = point3(left[i], lower);
      const b = point3(right[i], lower);
      const c = point3(right[i], upper);
      const d = point3(left[i], upper);

      // Reverse the winding at the edges where the
      // opening faces the opposite direction.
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

  return geometry;
}

// ==========================================
// ARENA FLOOR
// ==========================================

function ArenaFloor({ outline }) {
  const floorShape = new THREE.Shape();

  floorShape.moveTo(outline[0][0], -outline[0][1]);

  for (let i = 1; i < outline.length; i++) {
    floorShape.lineTo(outline[i][0], -outline[i][1]);
  }

  floorShape.closePath();

  const floorGeometry = new THREE.ShapeGeometry(floorShape);

  return (
    <group>
      <mesh
        geometry={floorGeometry}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -5, 0]}
      >
        <meshStandardMaterial color="#247a43" side={THREE.DoubleSide} />
      </mesh>

      <group position={[0, 2, 0]}>
        {/* Halfway line */}
        <mesh>
          <boxGeometry args={[HALF_WIDTH * 2, 8, 20]} />
          <meshBasicMaterial color="white" />
        </mesh>

        {/* Centre circle */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1014, 1034, 128]} />
          <meshBasicMaterial color="white" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

// ==========================================
// ARENA WALLS
// ==========================================

function ArenaWalls({ outline }) {
  const geometry = createWallGeometry(outline);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color="#737d8c"
        side={THREE.DoubleSide}
        transparent
        opacity={0.25}
        depthWrite={false}
      />
    </mesh>
  );
}

// ==========================================
// COMPLETE ARENA
// ==========================================

function Arena() {
  const outline = addGoalBoundaries(getRoundedOutline());

  return (
    <group>
      <ArenaFloor outline={outline} />
      <ArenaWalls outline={outline} />
    </group>
  );
}

// ==========================================
// BALL
// ==========================================

function Ball({ ball }) {
  if (!ball?.position) {
    return null;
  }

  const { x, y, z } = ball.position;

  return (
    <mesh position={[x, z, y]}>
      <sphereGeometry args={[91.25, 32, 32]} />
      <meshStandardMaterial color="#ffffff" roughness={0.5} />
    </mesh>
  );
}

// ==========================================
// CAR
// ==========================================

function Car({ player }) {
  const textRef = useRef();

  useFrame(({ camera }) => {
    if (!textRef.current) return;

    const cameraDistance = camera.position.length();
    const scale = Math.max(2, cameraDistance / 4000);

    textRef.current.scale.setScalar(scale);
  });

  if (!player?.position || !player?.rotation) {
    return null;
  }

  const { x, y, z } = player.position;
  const rotation = player.rotation;

  const quaternion = new THREE.Quaternion(
    -rotation.x,
    -rotation.z,
    -rotation.y,
    rotation.w,
  );

  const carColour = player.team === 0 ? "#1689ff" : "#ff7621";

  // Octane hitbox dimensions.
  const LENGTH = 118.01;
  const WIDTH = 84.2;
  const HEIGHT = 36.16;

  const FORWARD_OFFSET = 13.88;
  const HEIGHT_OFFSET = 20.75;

  return (
    <group position={[x, z, y]} quaternion={quaternion}>
      {/* Main Octane hitbox */}
      <mesh position={[FORWARD_OFFSET, HEIGHT_OFFSET, 0]}>
        <boxGeometry args={[LENGTH, HEIGHT, WIDTH]} />
        <meshStandardMaterial color={carColour} roughness={0.7} />
      </mesh>

      {/* White stripe marking the front */}
      <mesh
        position={[
          FORWARD_OFFSET + LENGTH / 2 - 4,
          HEIGHT_OFFSET + HEIGHT / 2 + 2,
          0,
        ]}
      >
        <boxGeometry args={[8, 4, WIDTH * 0.9]} />
        <meshBasicMaterial color="white" />
      </mesh>

      {/* Player name */}
      <Billboard
        position={[FORWARD_OFFSET, HEIGHT_OFFSET + HEIGHT / 2 + 35, 0]}
      >
        <Text
          ref={textRef}
          fontSize={60}
          color="white"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={3}
          outlineColor="black"
        >
          {player.name}
        </Text>
      </Billboard>
    </group>
  );
}

// ==========================================
// ALL CARS
// ==========================================

function Cars({ players }) {
  if (!players) {
    return null;
  }

  return (
    <group>
      {players.map((player) => (
        <Car key={player.id} player={player} />
      ))}
    </group>
  );
}

// ==========================================
// 3D PITCH VIEW
// ==========================================

function Pitch3D({ frame }) {
  return (
    <div style={{ width: "100%", height: "700px" }}>
      <Canvas
        camera={{
          position: [0, 9000, 12000],
          fov: 45,
          near: 1,
          far: 30000,
        }}
      >
        <ambientLight intensity={1.5} />

        <directionalLight position={[5000, 10000, 5000]} intensity={2} />

        <Arena />

        <Ball ball={frame?.ball} />

        <Cars players={frame?.players} />

        <OrbitControls
          makeDefault
          target={[0, 0, 0]}
          minDistance={3000}
          maxDistance={20000}
        />
      </Canvas>
    </div>
  );
}

export default Pitch3D;
