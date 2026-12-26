import { getAvailableBoostPads } from "../../../utils/boostPadHelpers";

// Visual sizes in Rocket League world units.
const PAD_SIZES = {
  Small: 85,
  Big: 145,
};

function BoostPads2D({ pads, events, frameIndex }) {
  const availablePads = getAvailableBoostPads(pads, events, frameIndex);

  // Create a lookup so we can check each pad's availability.
  const availablePadIds = new Set(availablePads.map((pad) => pad.pad_id));

  return (
    <g>
      {pads?.map((pad) => {
        const radius = PAD_SIZES[pad.size] ?? PAD_SIZES.Small;
        const isAvailable = availablePadIds.has(pad.pad_id);

        return (
          <g
            key={pad.pad_id}
            transform={`translate(${pad.position.x} ${pad.position.y})`}
            opacity={isAvailable ? 1 : 0.4}
          >
            {/* Surface */}
            <circle
              r={radius}
              fill={isAvailable ? "#ffc928" : "#ffffff"}
              opacity={isAvailable ? 0.2 : 0.15}
            />

            {/* Centre */}
            <circle
              r={radius * 0.3}
              fill={isAvailable ? "#fff0b3" : "#ffffff"}
            />
          </g>
        );
      })}
    </g>
  );
}

export default BoostPads2D;
