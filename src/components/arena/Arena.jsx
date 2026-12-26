import ArenaFloor from "./ArenaFloor";
import ArenaWalls from "./ArenaWalls";

import { createArenaOutline, createArenaWallGeometry } from "./arenaGeometry";

export default function Arena() {
  const outline = createArenaOutline();
  const wallGeometry = createArenaWallGeometry(outline);

  return (
    <group>
      <ArenaFloor outline={outline} />
      <ArenaWalls geometry={wallGeometry} />
    </group>
  );
}
