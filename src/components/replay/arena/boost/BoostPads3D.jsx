import { getAvailableBoostPads } from "../../../../utils/arena/boostPadHelpers";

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
      {pads?.map((pad, index) => {
        const radius = PAD_SIZES[pad.size] ?? PAD_SIZES.Small;
        const isAvailable = availablePadIds.has(pad.pad_id);

        return (
          <group
            key={`${pad.pad_id ?? "pad"}-${index}`}
            position={[pad.position.x, 12, pad.position.y]}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[radius, 32]} />
              <meshBasicMaterial
                color={isAvailable ? "#ffc928" : "#ffffff"}
                transparent
                opacity={isAvailable ? 0.3 : 0.1}
                depthWrite={false}
                side={2}
                polygonOffset
                polygonOffsetFactor={-2}
                polygonOffsetUnits={-2}
              />
            </mesh>

            <mesh position={[0, 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[radius * 0.3, 32]} />
              <meshBasicMaterial
                color={isAvailable ? "#fff0b3" : "#ffffff"}
                transparent
                opacity={isAvailable ? 1 : 0.4}
                depthWrite={false}
                side={2}
                polygonOffset
                polygonOffsetFactor={-3}
                polygonOffsetUnits={-3}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
