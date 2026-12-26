import BoostPads2D from "./arena/boost/BoostPads2D.jsx";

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

    // Leave an opening in each end wall for the goal.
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

// Convert the replay's quaternion rotation into a 2D heading.
function getYawDegrees(rotation) {
  if (!rotation) return 0;

  const { x, y, z, w } = rotation;
  const yaw = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));

  return (yaw * 180) / Math.PI;
}

function Pitch({ arena, frame, boostPads, boostPadEvents, frameIndex }) {
  if (!arena) return null;

  const halfWidth = arena.side_wall_x;
  const halfLength = arena.back_wall_y;
  const goal = arena.goal?.Mouth;

  const pitchOutline = getPitchOutline(arena, goal);
  const goalMarkingLength = 150;
  const viewMargin = goal ? 1200 : 100;

  const viewWidth = halfLength * 2 + viewMargin * 2;
  const viewHeight = halfWidth * 2 + 200;

  // CAR SETTINGS
  // Change this to resize the car, marker and name together.
  const carScale = 2;

  const carLength = 118.01;
  const carWidth = 84.2;
  const carForwardOffset = 13.88;

  // Direction marker: a white line across the front of the car.
  const markerInset = 20;
  const markerWidth = 10;
  const markerHeight = carWidth * 0.65;

  // PLAYER NAME SETTINGS
  const playerNameSize = 150;
  const playerNameOffset = 35;

  return (
    <svg
      viewBox={`${-halfLength - viewMargin} ${-halfWidth - 100} ${viewWidth} ${viewHeight}`}
      style={{
        display: "block",
        width: "100%",
        maxWidth: "1200px",
        margin: "0 auto",
        background: "#247a43",
        border: "2px solid white",
      }}
    >
      {/* Rotate the pitch so it appears horizontally. */}
      <g transform="rotate(90)">
        <path
          d={pitchOutline}
          fill="none"
          stroke="white"
          strokeWidth="30"
          strokeLinejoin="round"
        />

        {/* Goalpost markings */}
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
                  stroke="white"
                  strokeWidth="20"
                />
              )),
            )}
          </>
        )}

        {/* Halfway line */}
        <line
          x1={-halfWidth}
          y1="0"
          x2={halfWidth}
          y2="0"
          stroke="white"
          strokeWidth="20"
        />

        {/* Centre circle */}
        <circle
          cx="0"
          cy="0"
          r="1024"
          fill="none"
          stroke="white"
          strokeWidth="20"
        />

        {/* Boost pads */}
        <BoostPads2D
          pads={boostPads}
          events={boostPadEvents}
          frameIndex={frameIndex}
        />

        {/* Players */}
        {frame?.players.map((player, index) => {
          const playerColour = player.team === 0 ? "#3498ff" : "#ff8c32";
          const yaw = getYawDegrees(player.rotation);

          return (
            <g
              key={`${player.id ?? "player"}-${index}`}
              transform={`translate(${player.position.x} ${player.position.y}) scale(${carScale})`}
            >
              {/* Rotate the car and its direction marker together. */}
              <g transform={`rotate(${yaw})`}>
                <rect
                  x={carForwardOffset - carLength / 2}
                  y={-carWidth / 2}
                  width={carLength}
                  height={carWidth}
                  fill={playerColour}
                  stroke="white"
                  strokeWidth="6"
                />

                {/* Positive X is the front of the car. */}
                <line
                  x1={carForwardOffset + carLength / 2 - markerInset}
                  y1={-markerHeight / 2}
                  x2={carForwardOffset + carLength / 2 - markerInset}
                  y2={markerHeight / 2}
                  stroke="white"
                  strokeWidth={markerWidth}
                  strokeLinecap="round"
                />
              </g>

              {/* Keep the name horizontal, regardless of car rotation. */}
              <text
                x="0"
                y={-carWidth / 2 - playerNameOffset}
                transform="rotate(-90)"
                textAnchor="middle"
                fill="white"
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

        {/* Ball */}
        {frame?.ball && (
          <circle
            cx={frame.ball.position.x}
            cy={frame.ball.position.y}
            r="150" // Initial = 91.25
            fill="#ffffff"
            stroke="white"
            strokeWidth="12"
          />
        )}
      </g>
    </svg>
  );
}

export default Pitch;
