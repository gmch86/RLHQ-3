import {
  getPlayers,
  getPlayerStats,
  getTeamGoals,
} from "../../../utils/replayHelpers";

import { getPlayerTimelineStat } from "../../../utils/player/playerStats";

// TEMPORARY DEBUGGING
if (typeof window !== "undefined") {
  window.getPlayerStats = getPlayerStats;
}

const accumulationStatLabels = [
  ["Boost collected", "boost_collected"],
  ["Boost overfill", "boost_overfill"],
  ["Boost stolen", "boost_stolen"],
  ["Boost used", "boost_used"],
  ["Boost used airborne", "boost_used_airborne"],
  ["Boost used grounded", "boost_used_grounded"],
  ["Boost used supersonic", "boost_used_supersonic"],
];

export default function PlayerStatsPanel({
  replay,
  statsTimeline,
  frameIndex,
}) {
  if (!replay || frameIndex == null) return null;

  const players = getPlayers(replay);

  const blueScore = getTeamGoals(replay, 0, frameIndex);
  const orangeScore = getTeamGoals(replay, 1, frameIndex);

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

  const scoreboardStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px",
    background: "#111827",
    borderRadius: "10px",
    marginBottom: "16px",
  };

  const scoreTeamStyle = (colour) => ({
    flex: 1,
    textAlign: "center",
    color: colour,
  });

  const scoreNumberStyle = {
    fontSize: "42px",
    fontWeight: "bold",
    lineHeight: 1.2,
  };

  const scoreLabelStyle = {
    fontSize: "13px",
    fontWeight: "bold",
    letterSpacing: "1px",
    marginBottom: "8px",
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

  const getAccumulationValue = (stats, quantity) => {
    if (!statsTimeline || !stats.identity) return null;

    return getPlayerTimelineStat(
      statsTimeline,
      stats.identity,
      quantity,
      frameIndex,
    );
  };

  // Convert Rocket League boost units (0–255) into percentage equivalents.
  const formatAccumulationValue = (value) => {
    if (value == null || !Number.isFinite(Number(value))) return "—";

    return `${((Number(value) / 255) * 100).toFixed(1)}`;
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
        ["Boost", `${Math.round((stats.boost / 255) * 100)}`],
        [
          "Average speed",
          stats.averageSpeedKmh == null
            ? "—"
            : `${stats.averageSpeedKmh.toFixed(1)} km/h`,
        ],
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

      {statsTimeline && (
        <>
          <div
            style={{
              marginTop: "12px",
              marginBottom: "4px",
              paddingBottom: "5px",
              borderBottom: "1px solid #374151",
              color: "#9ca3af",
              fontSize: "11px",
              fontWeight: "bold",
              letterSpacing: "0.8px",
            }}
          >
            ACCUMULATED BOOST STATISTICS
          </div>

          {accumulationStatLabels.map(([label, quantity]) => {
            const value = getAccumulationValue(stats, quantity);

            return (
              <div key={quantity} style={statStyle}>
                <span style={{ color: "#9ca3af" }}>{label}</span>
                <strong>{formatAccumulationValue(value)}</strong>
              </div>
            );
          })}
        </>
      )}
    </div>
  );

  return (
    <div style={panelStyle}>
      {/* SCOREBOARD */}
      <div style={scoreboardStyle}>
        <div style={scoreTeamStyle("#60a5fa")}>
          <div style={scoreLabelStyle}>BLUE</div>
          <div style={scoreNumberStyle}>{blueScore}</div>
        </div>

        <div
          style={{
            color: "#6b7280",
            fontSize: "18px",
            fontWeight: "bold",
          }}
        >
          :
        </div>

        <div style={scoreTeamStyle("#fb923c")}>
          <div style={scoreLabelStyle}>ORANGE</div>
          <div style={scoreNumberStyle}>{orangeScore}</div>
        </div>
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
