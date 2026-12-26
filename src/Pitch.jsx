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

    const length = (v) => Math.hypot(v[0], v[1]);

    const inLength = length(incoming);
    const outLength = length(outgoing);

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

    if (i === 0 || i === 4) {
      if (goal) {
        const y = i === 0 ? -goal.line_y : goal.line_y;
        const leftPost = -goal.half_width_x;
        const rightPost = goal.half_width_x;

        const startX = corner.outgoing[0];
        const endX = nextCorner.incoming[0];

        const wallLeft = Math.min(startX, endX);
        const wallRight = Math.max(startX, endX);

        path.push(
          `M ${wallLeft} ${y} L ${leftPost} ${y}`,
          `M ${rightPost} ${y} L ${wallRight} ${y}`,
        );
      } else {
        path.push(
          `M ${corner.outgoing.join(" ")} L ${nextCorner.incoming.join(" ")}`,
        );
      }
    } else {
      path.push(
        `M ${corner.outgoing.join(" ")} L ${nextCorner.incoming.join(" ")}`,
      );
    }
  }

  return path.join(" ");
}

// Convert the car's quaternion rotation into a yaw angle.
function getYawDegrees(rotation) {
  if (!rotation) return 0;

  const { x, y, z, w } = rotation;

  const yaw = Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z));

  return (yaw * 180) / Math.PI;
}

function Pitch({ arena, frame }) {
  if (!arena) return null;

  const halfWidth = arena.side_wall_x;
  const halfLength = arena.back_wall_y;

  const goal = arena.goal?.Mouth;

  const goalMarkingLength = 150;
  const goalDepth = 1200;
  const viewMargin = goal ? goalDepth : 100;

  const pitchOutline = getPitchOutline(arena, goal);

  // Horizontal viewBox dimensions.
  const viewWidth = halfLength * 2 + viewMargin * 2;
  const viewHeight = halfWidth * 2 + 200;

  // Standardised car dimensions in Unreal Units.
  const carLength = 250;
  const carWidth = 125;

  // Standard Rocket League ball radius in Unreal Units.
  const ballRadius = 91.25;

  // ==========================================
  // PLAYER NAME SETTINGS
  // ==========================================

  const playerNameSize = 150;
  const playerNameFont = "Arial, sans-serif";
  const playerNameWeight = "bold";
  const playerNameColour = "#ffffff";
  const playerNameOutline = "#000000";
  const playerNameOutlineWidth = 8;

  // Distance between the name and the top of the car.
  const playerNameOffset = 35;

  return (
    <svg
      viewBox={`
        ${-halfLength - viewMargin}
        ${-halfWidth - 100}
        ${viewWidth}
        ${viewHeight}
      `}
      width="100%"
      style={{
        display: "block",
        width: "100%",
        maxWidth: "1200px",
        margin: "0 auto",
        background: "#247a43",
        border: "2px solid white",
      }}
    >
      {/* Rotate the pitch coordinate system by 90 degrees. */}
      <g transform="rotate(90)">
        {/* Arena perimeter with open goal entrances */}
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
            {/* Top goal */}
            <line
              x1={-goal.half_width_x}
              y1={-goal.line_y}
              x2={-goal.half_width_x}
              y2={-goal.line_y - goalMarkingLength}
              stroke="white"
              strokeWidth="20"
            />

            <line
              x1={goal.half_width_x}
              y1={-goal.line_y}
              x2={goal.half_width_x}
              y2={-goal.line_y - goalMarkingLength}
              stroke="white"
              strokeWidth="20"
            />

            {/* Bottom goal */}
            <line
              x1={-goal.half_width_x}
              y1={goal.line_y}
              x2={-goal.half_width_x}
              y2={goal.line_y + goalMarkingLength}
              stroke="white"
              strokeWidth="20"
            />

            <line
              x1={goal.half_width_x}
              y1={goal.line_y}
              x2={goal.half_width_x}
              y2={goal.line_y + goalMarkingLength}
              stroke="white"
              strokeWidth="20"
            />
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

        {/* Players */}
        {frame?.players.map((player, index) => {
          const playerColour = player.team === 0 ? "#3498ff" : "#ff8c32";

          const yaw = getYawDegrees(player.rotation);

          return (
            <g
              key={`${player.id ?? "player"}-${index}`}
              transform={`translate(${player.position.x} ${player.position.y})`}
            >
              {/* Car body and direction indicator rotate together. */}
              <g transform={`rotate(${yaw})`}>
                <rect
                  x={-carLength / 2}
                  y={-carWidth / 2}
                  width={carLength}
                  height={carWidth}
                  rx="18"
                  fill={playerColour}
                  stroke="white"
                  strokeWidth="12"
                />

                <path
                  d={`
                    M ${carLength / 2 - 55} ${-carWidth / 2 + 20}
                    L ${carLength / 2 - 15} 0
                    L ${carLength / 2 - 55} ${carWidth / 2 - 20}
                  `}
                  fill="white"
                  stroke="white"
                  strokeWidth="6"
                  strokeLinejoin="round"
                />
              </g>

              {/* Player name stays horizontal. */}
              <text
                x="0"
                y={-carWidth / 2 - playerNameOffset}
                transform="rotate(-90)"
                textAnchor="middle"
                dominantBaseline="auto"
                fill={playerNameColour}
                fontSize={playerNameSize}
                fontFamily={playerNameFont}
                fontWeight={playerNameWeight}
                stroke={playerNameOutline}
                strokeWidth={playerNameOutlineWidth}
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
            r={ballRadius}
            fill="#ffd43b"
            stroke="#ffffff"
            strokeWidth="12"
          />
        )}
      </g>
    </svg>
  );
}

export default Pitch;
