import BoostPads2D from "./arena/boost/BoostPads2D.jsx";
import { PITCH_2D_COLORS } from "./arena/arenaColors.js";

function getPitchOutline(arena, goal) {
  const halfWidth = arena.side_wall_x;
  const halfLength = arena.back_wall_y;
  const cutX = arena.corner_cut_x;
  const cutY = arena.corner_cut_y;

  const points = [
    [-halfWidth + cutX, -halfLength],
    [halfWidth - cutX, -halfLength],
    [halfWidth, -halfLength + cutY],
    [halfWidth, halfLength - cutY],
    [halfWidth - cutX, halfLength],
    [-halfWidth + cutX, halfLength],
    [-halfWidth, halfLength - cutY],
    [-halfWidth, -halfLength + cutY],
  ];

  const radii = [
    arena.end_joint_radius,
    arena.end_joint_radius,
    arena.side_joint_radius,
    arena.side_joint_radius,
    arena.end_joint_radius,
    arena.end_joint_radius,
    arena.side_joint_radius,
    arena.side_joint_radius,
  ];

  const corners = points.map((point, i) => {
    const previous = points[(i - 1 + points.length) % points.length];
    const next = points[(i + 1) % points.length];

    const incoming = [point[0] - previous[0], point[1] - previous[1]];
    const outgoing = [next[0] - point[0], next[1] - point[1]];

    const inLength = Math.hypot(...incoming);
    const outLength = Math.hypot(...outgoing);

    const inUnit = incoming.map((v) => v / inLength);
    const outUnit = outgoing.map((v) => v / outLength);

    const dot = inUnit[0] * outUnit[0] + inUnit[1] * outUnit[1];
    const turn = Math.acos(Math.max(-1, Math.min(1, dot)));
    const distance = radii[i] * Math.tan(turn / 2);

    return {
      radius: radii[i],
      incoming: [
        point[0] - inUnit[0] * distance,
        point[1] - inUnit[1] * distance,
      ],
      outgoing: [
        point[0] + outUnit[0] * distance,
        point[1] + outUnit[1] * distance,
      ],
    };
  });

  const path = [];

  for (let i = 0; i < corners.length; i++) {
    const corner = corners[i];
    const nextCorner = corners[(i + 1) % corners.length];

    path.push(
      `M ${corner.incoming.join(" ")}`,
      `A ${corner.radius} ${corner.radius} 0 0 1 ${corner.outgoing.join(" ")}`,
    );

    if ((i === 0 || i === 4) && goal) {
      const y = i === 0 ? -goal.line_y : goal.line_y;
      const wallLeft = Math.min(corner.outgoing[0], nextCorner.incoming[0]);
      const wallRight = Math.max(corner.outgoing[0], nextCorner.incoming[0]);

      path.push(
        `M ${wallLeft} ${y} L ${-goal.half_width_x} ${y}`,
        `M ${goal.half_width_x} ${y} L ${wallRight} ${y}`,
      );
    } else {
      path.push(
        `M ${corner.outgoing.join(" ")} L ${nextCorner.incoming.join(" ")}`,
      );
    }
  }

  return path.join(" ");
}

function getYawDegrees(rotation) {
  if (!rotation) return 0;

  const { x, y, z, w } = rotation;
  const yaw = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));

  return (yaw * 180) / Math.PI;
}

// Extract identifiers while preserving their platform names.
function getIdentityIdentifiers(identity) {
  if (!identity || typeof identity !== "object") return [];

  const identifiers = [];

  for (const [platform, value] of Object.entries(identity)) {
    if (typeof value === "string" || typeof value === "number") {
      identifiers.push([platform, String(value).toLowerCase()]);
    } else if (value && typeof value === "object") {
      for (const [key, nestedValue] of Object.entries(value)) {
        if (
          typeof nestedValue === "string" ||
          typeof nestedValue === "number"
        ) {
          identifiers.push([
            `${platform}.${key}`,
            String(nestedValue).toLowerCase(),
          ]);
        }
      }
    }
  }

  return identifiers;
}

// Compare the actual player identity against the demolition victim identity.
function isDemolitionVictim(player, demolition) {
  const playerIdentifiers = getIdentityIdentifiers(player.identity);
  const victimIdentifiers = getIdentityIdentifiers(demolition.victim);

  return playerIdentifiers.some(([playerPlatform, playerId]) =>
    victimIdentifiers.some(
      ([victimPlatform, victimId]) =>
        playerPlatform === victimPlatform && playerId === victimId,
    ),
  );
}

function DemolitionExplosion2D({ demolition, frameIndex }) {
  const elapsed = frameIndex - demolition.frame;
  const duration = 36;

  if (elapsed < 0 || elapsed >= duration) return null;

  const progress = elapsed / duration;
  const expansion = 1 - Math.pow(1 - progress, 3);
  const opacity = 1 - progress;
  const size = 180 + expansion * 550;

  return (
    <g
      transform={`translate(${demolition.victim_location.x} ${demolition.victim_location.y})`}
      opacity={opacity}
      pointerEvents="none"
    >
      {/* Expanding shockwave ring */}
      <circle
        r={size * 1.15}
        fill="none"
        stroke={PITCH_2D_COLORS.demolitionOuter}
        strokeWidth={size * 0.09}
        opacity={0.8}
      />

      {/* Radial glow */}
      <circle
        r={size * 0.65}
        fill={PITCH_2D_COLORS.demolitionMiddle}
        opacity={0.45}
      />
      <circle
        r={size * 0.42}
        fill={PITCH_2D_COLORS.demolitionInner}
        opacity={0.7}
      />
      <circle
        r={size * 0.2}
        fill={PITCH_2D_COLORS.demolitionCore}
        opacity={0.95}
      />
    </g>
  );
}

function Pitch({
  arena,
  frame,
  boostPads,
  boostPadEvents,
  demolishInfos = [],
  frameIndex,
}) {
  if (!arena) return null;

  const halfWidth = arena.side_wall_x;
  const halfLength = arena.back_wall_y;
  const goal = arena.goal?.Mouth;

  const pitchOutline = getPitchOutline(arena, goal);
  const goalMarkingLength = 150;
  const viewMargin = goal ? 1200 : 100;

  const viewWidth = halfLength * 2 + viewMargin * 2;
  const viewHeight = halfWidth * 2 + 200;

  const carScale = 2;
  const carLength = 118.01;
  const carWidth = 84.2;
  const carForwardOffset = 13.88;

  const markerInset = 20;
  const markerWidth = 10;
  const markerHeight = carWidth * 0.65;

  const playerNameSize = 150;
  const playerNameOffset = 35;

  const activeDemolitions = demolishInfos.filter(
    (demo) => frameIndex >= demo.frame,
  );

  return (
    <svg
      viewBox={`${-halfLength - viewMargin} ${-halfWidth - 100} ${viewWidth} ${viewHeight}`}
      preserveAspectRatio="xMidYMid meet"
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        background: PITCH_2D_COLORS.background,
      }}
    >
      <g transform="rotate(90)">
        {/* Pitch outline */}
        <path
          d={pitchOutline}
          fill={PITCH_2D_COLORS.floor}
          stroke={PITCH_2D_COLORS.perimeter}
          strokeWidth="30"
          strokeLinejoin="round"
        />

        {/* Goal markings */}
        {goal && (
          <>
            {[-1, 1].map((end) =>
              [-1, 1].map((side) => (
                <line
                  key={`${end}-${side}`}
                  x1={side * goal.half_width_x}
                  y1={end * goal.line_y}
                  x2={side * goal.half_width_x}
                  y2={end * (goal.line_y + goalMarkingLength)}
                  stroke={PITCH_2D_COLORS.goalMarkings}
                  strokeWidth="20"
                />
              )),
            )}
          </>
        )}

        {/* Centre line */}
        <line
          x1={-halfWidth}
          y1="0"
          x2={halfWidth}
          y2="0"
          stroke={PITCH_2D_COLORS.centreLine}
          strokeWidth="20"
        />

        {/* Centre circle */}
        <circle
          cx="0"
          cy="0"
          r="1024"
          fill="none"
          stroke={PITCH_2D_COLORS.centreCircle}
          strokeWidth="20"
        />

        <BoostPads2D
          pads={boostPads}
          events={boostPadEvents}
          frameIndex={frameIndex}
        />

        {frame?.players.map((player, index) => {
          const hasDemolition = activeDemolitions.some((demo) =>
            isDemolitionVictim(player, demo),
          );

          // Hide the car while the replay marks it as sleeping.
          if (hasDemolition && player.sleeping) return null;

          const playerColour =
            player.team === 0
              ? PITCH_2D_COLORS.blueTeam
              : PITCH_2D_COLORS.orangeTeam;

          const yaw = getYawDegrees(player.rotation);

          return (
            <g
              key={`${player.id ?? "player"}-${index}`}
              transform={`translate(${player.position.x} ${player.position.y}) scale(${carScale})`}
            >
              <g transform={`rotate(${yaw})`}>
                <rect
                  x={carForwardOffset - carLength / 2}
                  y={-carWidth / 2}
                  width={carLength}
                  height={carWidth}
                  fill={playerColour}
                  stroke={PITCH_2D_COLORS.playerOutline}
                  strokeWidth="6"
                />

                <line
                  x1={carForwardOffset + carLength / 2 - markerInset}
                  y1={-markerHeight / 2}
                  x2={carForwardOffset + carLength / 2 - markerInset}
                  y2={markerHeight / 2}
                  stroke={PITCH_2D_COLORS.playerOutline}
                  strokeWidth={markerWidth}
                  strokeLinecap="round"
                />
              </g>

              <text
                x="0"
                y={-carWidth / 2 - playerNameOffset}
                transform="rotate(-90)"
                textAnchor="middle"
                fill={PITCH_2D_COLORS.playerOutline}
                fontSize={playerNameSize}
                fontFamily="Arial, sans-serif"
                fontWeight="bold"
                stroke="black"
                strokeWidth="8"
                paintOrder="stroke"
              >
                {player.name}
              </text>
            </g>
          );
        })}

        {activeDemolitions.map((demo, index) => (
          <DemolitionExplosion2D
            key={`${demo.frame}-${index}`}
            demolition={demo}
            frameIndex={frameIndex}
          />
        ))}

        {frame?.ball && (
          <circle
            cx={frame.ball.position.x}
            cy={frame.ball.position.y}
            r="150"
            fill={PITCH_2D_COLORS.ball}
            stroke={PITCH_2D_COLORS.ball}
            strokeWidth="12"
          />
        )}
      </g>
    </svg>
  );
}

export default Pitch;
