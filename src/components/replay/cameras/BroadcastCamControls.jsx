export default function BroadcastCamControls({
  players,
  selectedPlayerIndex,
  setSelectedPlayerIndex,
  broadcastCamEnabled,
  setBroadcastCamEnabled,
  autoDirectorEnabled,
  setAutoDirectorEnabled,
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "20px",
        padding: "12px",
      }}
    >
      <label>
        Player:{" "}
        <select
          value={selectedPlayerIndex}
          onChange={(event) => {
            setSelectedPlayerIndex(Number(event.target.value));

            // Manually choosing a player disables automatic selection.
            setAutoDirectorEnabled(false);
          }}
        >
          {players.map((player) => (
            <option key={player.index} value={player.index}>
              {player.name}
            </option>
          ))}
        </select>
      </label>

      <label>
        <input
          type="checkbox"
          checked={broadcastCamEnabled}
          onChange={(event) => setBroadcastCamEnabled(event.target.checked)}
        />{" "}
        Broadcast Cam
      </label>

      <label>
        <input
          type="checkbox"
          checked={autoDirectorEnabled}
          onChange={(event) => setAutoDirectorEnabled(event.target.checked)}
        />{" "}
        Auto Director
      </label>
    </div>
  );
}
