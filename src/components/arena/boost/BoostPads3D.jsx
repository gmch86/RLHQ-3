import { getAvailableBoostPads } from "../../../utils/boostPadHelpers";

// Visual sizes in Rocket League world units.
const PAD_SIZES = {
  Small: 85,
  Big: 145,
};

export default function BoostPads3D({ pads, events, frameIndex }) {
  const availablePads = getAvailableBoostPads(pads, events, frameIndex);

  const availablePadIds = new Set(availablePads.map((pad) => pad.pad_id));

  return (
    <group>
      {pads?.map((pad) => {
        const radius = PAD_SIZES[pad.size] ?? PAD_SIZES.Small;
        const isAvailable = availablePadIds.has(pad.pad_id);

        return (
          <group
            key={pad.pad_id}
            position={[pad.position.x, 6, pad.position.y]}
          >
            {/* Outer surface */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[radius, 32]} />
              <meshBasicMaterial
                color={isAvailable ? "#ffc928" : "#ffffff"}
                transparent
                opacity={isAvailable ? 0.3 : 0.1}
                depthWrite={false}
              />
            </mesh>

            {/* Centre */}
            <mesh position={[0, 1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[radius * 0.3, 32]} />
              <meshBasicMaterial
                color={isAvailable ? "#fff0b3" : "#ffffff"}
                transparent
                opacity={isAvailable ? 1 : 0.4}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
