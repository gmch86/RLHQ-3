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

    const length = (vector) => Math.hypot(vector[0], vector[1]);

    const incomingLength = length(incoming);
    const outgoingLength = length(outgoing);

    const incomingUnit = incoming.map((value) => value / incomingLength);
    const outgoingUnit = outgoing.map((value) => value / outgoingLength);

    const dot =
      incomingUnit[0] * outgoingUnit[0] + incomingUnit[1] * outgoingUnit[1];

    const turn = Math.acos(Math.max(-1, Math.min(1, dot)));

    const radius = radii[i];
    const distance = radius * Math.tan(turn / 2);

    const incomingPoint = [
      point[0] - incomingUnit[0] * distance,
      point[1] - incomingUnit[1] * distance,
    ];

    const outgoingPoint = [
      point[0] + outgoingUnit[0] * distance,
      point[1] + outgoingUnit[1] * distance,
    ];

    const centre = [
      incomingPoint[0] - incomingUnit[1] * radius,
      incomingPoint[1] + incomingUnit[0] * radius,
    ];

    return {
      incomingPoint,
      outgoingPoint,
      centre,
      turn,
    };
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
// WALL SEGMENT
// ==========================================

function WallSegment({ start, end }) {
  const dx = end[0] - start[0];
  const dz = end[1] - start[1];

  const length = Math.hypot(dx, dz);
  const angle = Math.atan2(-dz, dx);

  const middleX = (start[0] + end[0]) / 2;
  const middleZ = (start[1] + end[1]) / 2;

  return (
    <mesh
      position={[middleX, WALL_HEIGHT / 2, middleZ]}
      rotation={[0, angle, 0]}
    >
      <planeGeometry args={[length, WALL_HEIGHT]} />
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
// WALL SEGMENT GENERATION
// ==========================================

function getWallSegments(outline) {
  const walls = [];

  for (let i = 0; i < outline.length; i++) {
    const start = outline[i];
    const end = outline[(i + 1) % outline.length];

    const isBackWall =
      Math.abs(Math.abs(start[1]) - HALF_LENGTH) < 0.001 &&
      Math.abs(Math.abs(end[1]) - HALF_LENGTH) < 0.001;

    if (!isBackWall) {
      walls.push({ start, end });
      continue;
    }

    const leftX = Math.min(start[0], end[0]);
    const rightX = Math.max(start[0], end[0]);

    const direction = end[0] >= start[0] ? 1 : -1;

    const wallSections = [
      [leftX, -GOAL_HALF_WIDTH],
      [GOAL_HALF_WIDTH, rightX],
    ];

    for (const [sectionStart, sectionEnd] of wallSections) {
      if (sectionEnd <= sectionStart) continue;

      const first = [direction === 1 ? sectionStart : sectionEnd, start[1]];

      const second = [direction === 1 ? sectionEnd : sectionStart, start[1]];

      walls.push({
        start: first,
        end: second,
      });
    }
  }

  return walls;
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
  const walls = getWallSegments(outline);

  return (
    <group>
      {/* Main perimeter walls */}
      {walls.map((wall, index) => (
        <WallSegment key={index} start={wall.start} end={wall.end} />
      ))}

      {/* Upper walls above each goal opening */}
      {[-1, 1].map((direction) => (
        <mesh
          key={direction}
          position={[
            0,
            GOAL_HEIGHT + (WALL_HEIGHT - GOAL_HEIGHT) / 2,
            direction * HALF_LENGTH,
          ]}
          rotation={[0, direction === 1 ? Math.PI : 0, 0]}
        >
          <planeGeometry
            args={[GOAL_HALF_WIDTH * 2, WALL_HEIGHT - GOAL_HEIGHT]}
          />
          <meshStandardMaterial
            color="#737d8c"
            side={THREE.DoubleSide}
            transparent
            opacity={0.25}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

// ==========================================
// COMPLETE ARENA
// ==========================================

function Arena() {
  const outline = getRoundedOutline();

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

  // Adjust the name size whenever the camera moves.
  useFrame(({ camera }) => {
    if (!textRef.current) return;

    // The camera starts approximately 15,000 units from the arena centre.
    const cameraDistance = camera.position.length();

    // Keep the original size at the default zoom.
    // Increase the size more aggressively as the camera moves away.
    const scale = Math.max(2, cameraDistance / 4000);

    textRef.current.scale.setScalar(scale);
  });

  if (!player?.position || !player?.rotation) {
    return null;
  }

  const { x, y, z } = player.position;
  const rotation = player.rotation;

  // Convert the replay rotation into a Three.js quaternion.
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

  // Offset of the hitbox relative to the car's origin.
  const FORWARD_OFFSET = 13.88;
  const HEIGHT_OFFSET = 20.75;

  return (
    <group position={[x, z, y]} quaternion={quaternion}>
      {/* Main Octane hitbox */}
      <mesh position={[FORWARD_OFFSET, HEIGHT_OFFSET, 0]}>
        <boxGeometry args={[LENGTH, HEIGHT, WIDTH]} />
        <meshStandardMaterial color={carColour} roughness={0.7} />
      </mesh>

      {/* White stripe marking the front of the car */}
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
