import { getPlayers, getPlayerStats } from "../../../utils/replayHelpers";

// TEMPORARY DEBUGGING
if (typeof window !== "undefined") {
  window.getPlayerStats = getPlayerStats;
}

export default function PlayerStatsPanel({ replay, frameIndex }) {
  if (!replay || frameIndex == null) return null;

  const players = getPlayers(replay);

  // Calculate the live team scores from recorded goals.
  const goalEvents = replay.goal_events ?? [];

  const blueScore = goalEvents.filter(
    (event) =>
      event.frame <= frameIndex && event.scoring_team_is_team_0 === true,
  ).length;

  const orangeScore = goalEvents.filter(
    (event) =>
      event.frame <= frameIndex && event.scoring_team_is_team_0 === false,
  ).length;

  const bluePlayers = [];
  const orangePlayers = [];

  players.forEach((player, index) => {
    const stats = getPlayerStats(replay, player, frameIndex);

    if (!stats) return;

    const playerData = { ...stats, key: stats.id ?? index };

    if (stats.team === 0) {
      bluePlayers.push(playerData);
    } else {
      orangePlayers.push(playerData);
    }
  });

  const panelStyle = {
    padding: "16px",
    background: "#080e19",
    color: "white",
    fontFamily: "Arial, sans-serif",
  };

  const teamSectionStyle = (colour) => ({
    padding: "14px",
    background: "#111827",
    borderRadius: "10px",
    border: `1px solid ${colour}55`,
    marginBottom: "14px",
  });

  const teamHeaderStyle = (colour) => ({
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "12px",
    color: colour,
    fontSize: "15px",
    fontWeight: "bold",
    letterSpacing: "1px",
  });

  const playerGridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "10px",
  };

  const cardStyle = (colour) => ({
    padding: "12px",
    background: "#080e19",
    borderRadius: "8px",
    borderTop: `3px solid ${colour}`,
    minWidth: 0,
    overflow: "hidden",
  });

  const statStyle = {
    display: "flex",
    justifyContent: "space-between",
    gap: "8px",
    padding: "4px 0",
    fontSize: "12px",
    borderBottom: "1px solid #1f2937",
  };

  const renderPlayer = (stats, colour) => (
    <div key={stats.key} style={cardStyle(colour)}>
      <div
        style={{
          fontWeight: "bold",
          fontSize: "14px",
          marginBottom: "4px",
          overflowWrap: "anywhere",
        }}
      >
        {stats.name}
      </div>

      <div
        style={{
          fontSize: "11px",
          color: colour,
          marginBottom: "10px",
        }}
      >
        {stats.team === 0 ? "BLUE" : "ORANGE"}
      </div>

      {[
        ["Boost", Math.round((stats.boost / 255) * 100)],
        ["Reconstructed score", stats.score],
        ["Goals", stats.goals],
        ["Assists", stats.assists],
        ["Saves", stats.saves],
        ["Shots", stats.shots],
        ["Demolitions", stats.demolitions],
        ["Times demolished", stats.demolished],
        ["Boosting", String(stats.boostActive)],
        ["Jumping", String(stats.jumping)],
        ["Dodging", String(stats.dodging)],
      ].map(([label, value]) => (
        <div key={label} style={statStyle}>
          <span style={{ color: "#9ca3af" }}>{label}</span>
          <strong>{value ?? "—"}</strong>
        </div>
      ))}
    </div>
  );

  return (
    <div style={panelStyle}>
      {/* Live match scoreboard */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "24px",
          padding: "18px",
          marginBottom: "16px",
          background: "#111827",
          borderRadius: "10px",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{ color: "#60a5fa", fontSize: "12px", fontWeight: "bold" }}
          >
            BLUE
          </div>
          <div
            style={{ color: "#60a5fa", fontSize: "32px", fontWeight: "bold" }}
          >
            {blueScore}
          </div>
        </div>

        <div style={{ color: "#6b7280", fontSize: "18px", fontWeight: "bold" }}>
          VS
        </div>

        <div style={{ textAlign: "center" }}>
          <div
            style={{ color: "#fb923c", fontSize: "12px", fontWeight: "bold" }}
          >
            ORANGE
          </div>
          <div
            style={{ color: "#fb923c", fontSize: "32px", fontWeight: "bold" }}
          >
            {orangeScore}
          </div>
        </div>
      </div>

      {/* Score reconstruction disclaimer */}
      <div
        style={{
          color: "#9ca3af",
          fontSize: "11px",
          textAlign: "center",
          marginBottom: "14px",
        }}
      >
        Player scores are reconstructed from available replay events and may
        differ from the original in-game scores.
      </div>

      {/* Orange team */}
      <div style={teamSectionStyle("#f97316")}>
        <div style={teamHeaderStyle("#fb923c")}>
          <span>ORANGE TEAM</span>
          <span style={{ color: "#9ca3af", fontSize: "12px" }}>
            {orangePlayers.length} PLAYERS
          </span>
        </div>

        <div style={playerGridStyle}>
          {orangePlayers.map((stats) => renderPlayer(stats, "#f97316"))}
        </div>
      </div>

      {/* Blue team */}
      <div style={teamSectionStyle("#3b82f6")}>
        <div style={teamHeaderStyle("#60a5fa")}>
          <span>BLUE TEAM</span>
          <span style={{ color: "#9ca3af", fontSize: "12px" }}>
            {bluePlayers.length} PLAYERS
          </span>
        </div>

        <div style={playerGridStyle}>
          {bluePlayers.map((stats) => renderPlayer(stats, "#3b82f6"))}
        </div>
      </div>
    </div>
  );
}
