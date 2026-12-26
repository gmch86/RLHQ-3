import PlayerLabel from "../players/PlayerLabel";
import { PITCH_2D_COLORS } from "../arena/arenaColors";

export default function Car2D({ player }) {
  if (!player?.position || !player?.rotation) return null;

  const carLength = 118.01;
  const carWidth = 84.2;
  const carForwardOffset = 13.88;
  const carScale = 2;

  const { x, y, z, w } = player.rotation;

  const yaw =
    (Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z)) * 180) / Math.PI;

  const playerColour =
    player.team === 0 ? PITCH_2D_COLORS.blueTeam : PITCH_2D_COLORS.orangeTeam;

  const nameY = -carWidth / 2 - 100;

  // Wheel positions.
  const wheelXFront = 39;
  const wheelXRear = -40;
  const wheelY = 43;

  return (
    <g
      transform={`translate(${player.position.x} ${player.position.y}) scale(${carScale})`}
    >
      <g transform={`rotate(${yaw})`}>
        {/* Tyres */}
        {[
          [wheelXFront, -wheelY],
          [wheelXFront, wheelY],
          [wheelXRear, -wheelY],
          [wheelXRear, wheelY],
        ].map(([x, y], index) => (
          <g key={index} transform={`translate(${x} ${y})`}>
            <rect
              x="-15"
              y="-10"
              width="30"
              height="20"
              rx="7"
              fill="#15191e"
              stroke="#080a0d"
              strokeWidth="3"
            />
            <rect
              x="-9"
              y="-6"
              width="18"
              height="12"
              rx="4"
              fill="#737b84"
              stroke="#242a30"
              strokeWidth="2"
            />
            <line
              x1="-5"
              y1="0"
              x2="5"
              y2="0"
              stroke="#252a30"
              strokeWidth="2"
            />
          </g>
        ))}

        {/* Main Octane-style body */}
        <path
          d="
            M 65 -18
            L 53 -30
            Q 45 -37 30 -38
            L -39 -36
            Q -55 -34 -59 -23
            L -59 23
            Q -55 34 -39 36
            L 30 38
            Q 45 37 53 30
            L 65 18
            Z
          "
          fill={playerColour}
          stroke="#171b20"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Front bumper */}
        <path
          d="M 65 -18 Q 76 0 65 18 L 55 15 Q 62 0 55 -15 Z"
          fill="#252a30"
          stroke="#101317"
          strokeWidth="2"
        />

        {/* Rear bumper */}
        <path
          d="M -55 -23 Q -67 0 -55 23 L -47 19 L -47 -19 Z"
          fill="#252a30"
          stroke="#101317"
          strokeWidth="2"
        />

        {/* Bonnet */}
        <path
          d="
            M 52 -17
            L 30 -25
            L 4 -23
            L 4 23
            L 30 25
            L 52 17
            Q 59 0 52 -17
          "
          fill={playerColour}
          stroke="#20252b"
          strokeWidth="2"
          opacity="0.9"
        />

        {/* Windscreen */}
        <path
          d="
            M 4 -25
            L -20 -27
            L -31 -18
            L -31 18
            L -20 27
            L 4 25
            Z
          "
          fill="#172b3b"
          stroke="#101820"
          strokeWidth="3"
        />

        {/* Windscreen reflection */}
        <path
          d="M -15 -23 L -23 -17 L -23 -5 L -15 -13 Z"
          fill="#7894a9"
          opacity="0.55"
        />

        {/* Rear window */}
        <path
          d="
            M -34 -27
            L -46 -21
            L -46 21
            L -34 27
            L -29 18
            L -29 -18
            Z
          "
          fill="#172b3b"
          stroke="#101820"
          strokeWidth="2"
        />

        {/* Central roof */}
        <path
          d="
            M -27 -17
            L -18 -23
            L 3 -21
            L 3 21
            L -18 23
            L -27 17
            Z
          "
          fill={playerColour}
          stroke="#20252b"
          strokeWidth="2"
          opacity="0.8"
        />

        {/* Front headlights */}
        <rect x="61" y="-15" width="5" height="9" rx="2" fill="#e5e7eb" />
        <rect x="61" y="6" width="5" height="9" rx="2" fill="#e5e7eb" />
      </g>

      {/* Player name and boost bar */}
      <PlayerLabel
        mode="2d"
        name={player.name}
        boost={player.boost}
        nameSize={120}
        nameOffsetY={nameY}
        barOffsetY={nameY + 30}
        barWidth={300}
        barHeight={30}
        fontFamily="Arial, sans-serif"
        fontWeight="bold"
        textColor={PITCH_2D_COLORS.playerOutline}
        outlineColor="black"
        outlineWidth={8}
        barColor="#c58722"
        barBackground="#374151"
        counterRotate
      />
    </g>
  );
}
