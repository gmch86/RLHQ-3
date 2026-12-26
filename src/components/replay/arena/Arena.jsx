import ArenaFloor from "./ArenaFloor";
import ArenaWalls from "./ArenaWalls";
import ArenaLines from "./ArenaLines";

export default function Arena() {
  return (
    <group>
      <ArenaFloor />
      <ArenaWalls />
      <ArenaLines />
    </group>
  );
}
