import Car2D from "./Car2D";
import Car3D from "./Car3D";
import DemolitionExplosion from "./DemolitionExplosion";
import { isDemolitionVictim } from "../../../utils/carHelpers";

// Manages player cars in both 2D and 3D views.
export default function Cars({
  mode = "3d",
  players,
  demolishInfos = [],
  frameIndex = 0,
}) {
  if (!players) return null;

  const activeDemolitions = demolishInfos.filter(
    (demo) => frameIndex >= demo.frame,
  );

  const CarComponent = mode === "2d" ? Car2D : Car3D;

  return (
    <>
      {players.map((player, index) => {
        const hasDemolition = activeDemolitions.some((demo) =>
          isDemolitionVictim(player, demo),
        );

        const isDemolished = hasDemolition && player.sleeping;

        return isDemolished ? null : (
          <CarComponent key={player.id ?? index} player={player} />
        );
      })}

      {/* 3D demolition effects */}
      {mode === "3d" && (
        <>
          {activeDemolitions
            .filter((demo) => frameIndex - demo.frame < 36)
            .map((demo, index) => (
              <DemolitionExplosion
                key={`${demo.frame}-${index}`}
                position={demo.victim_location}
                frameIndex={frameIndex}
                demolitionFrame={demo.frame}
              />
            ))}
        </>
      )}
    </>
  );
}
