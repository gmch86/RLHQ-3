import Car from "./Car";

export default function Cars({ players }) {
  if (!players) return null;

  return (
    <group>
      {players.map((player) => (
        <Car key={player.id} player={player} />
      ))}
    </group>
  );
}
