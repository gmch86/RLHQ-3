import { useState, useEffect } from "react";
import init, {
  validate_replay,
  get_replay_info,
  get_replay_meta,
  get_replay_frames_data,
  get_stats_timeline,
} from "@rlrml/subtr-actor";

import { getInterpolatedGameFrame } from "./utils/replayHelpers";
import Pitch2D from "./components/replay/arena/Pitch2D";
import Pitch3D from "./components/replay/arena/Pitch3D";
import PlayerStatsPanel from "./components/replay/players/PlayerStatsPanel";

import "./App.css";

function App() {
  const [replayFile, setReplayFile] = useState(null);
  const [replayInfo, setReplayInfo] = useState(null);
  const [replayFrames, setReplayFrames] = useState(null);
  const [statsTimeline, setStatsTimeline] = useState(null);
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [viewMode, setViewMode] = useState("2D");
  const [selectedPlayerIndex, setSelectedPlayerIndex] = useState(0);
  const [broadcastCamEnabled, setBroadcastCamEnabled] = useState(false);
  const [autoDirectorEnabled, setAutoDirectorEnabled] = useState(false);
  const [error, setError] = useState("");

  async function handleReplayUpload(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".replay")) {
      setError("Please select a Rocket League replay file.");
      return;
    }

    try {
      setError("");
      setReplayInfo(null);
      setReplayFrames(null);
      setStatsTimeline(null);
      setCurrentFrameIndex(0);
      setIsPlaying(false);
      setViewMode("2D");
      setSelectedPlayerIndex(0);
      setBroadcastCamEnabled(false);
      setAutoDirectorEnabled(false);
      setReplayFile(file);

      await init();

      const buffer = await file.arrayBuffer();
      const replayData = new Uint8Array(buffer);

      const validation = validate_replay(replayData);

      if (!validation.valid) {
        throw new Error(validation.error ?? "Invalid replay file.");
      }

      const replayInfo = get_replay_info(replayData);
      const replayMeta = get_replay_meta(replayData);
      const replayFrames = get_replay_frames_data(replayData);
      const statsTimeline = get_stats_timeline(replayData);

      setReplayFrames(replayFrames);
      setStatsTimeline(statsTimeline);

      // TEMPORARY DEBUGGING
      window.replayFrames = replayFrames;
      window.replayMeta = replayMeta;
      window.replayInfo = replayInfo;
      window.statsTimeline = statsTimeline;

      setReplayInfo({
        replayInfo,
        replayMeta,
        arena: replayFrames.arena,
      });
    } catch (err) {
      setError(err.message || "Failed to process replay.");
    }
  }

  const replayPlayers = replayFrames
    ? replayFrames.frame_data.players.map(([identity, data], index) => ({
        index,
        name:
          data.frames.find((frame) => frame?.Data?.player_name)?.Data
            .player_name ?? "Unknown Player",
        identity,
      }))
    : [];

  const frameCount = replayFrames
    ? replayFrames.frame_data.metadata_frames.length
    : 0;

  const currentFrame = replayFrames
    ? getInterpolatedGameFrame(replayFrames, currentFrameIndex)
    : null;

  const recordedFrameIndex = Math.floor(currentFrameIndex);

  useEffect(() => {
    if (!isPlaying || frameCount === 0) return;

    let animationId;
    let previousTimestamp = null;

    function animate(timestamp) {
      if (previousTimestamp === null) {
        previousTimestamp = timestamp;
      }

      const delta = Math.min((timestamp - previousTimestamp) / 1000, 0.1);
      previousTimestamp = timestamp;

      setCurrentFrameIndex((previousIndex) => {
        const nextIndex = previousIndex + delta * 30;

        if (nextIndex >= frameCount - 1) {
          return frameCount - 1;
        }

        return nextIndex;
      });

      animationId = requestAnimationFrame(animate);
    }

    animationId = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationId);
  }, [isPlaying, frameCount]);

  useEffect(() => {
    if (currentFrameIndex >= frameCount - 1 && isPlaying) {
      setIsPlaying(false);
    }
  }, [currentFrameIndex, frameCount, isPlaying]);

  function togglePlayback() {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (currentFrameIndex >= frameCount - 1) {
      setCurrentFrameIndex(0);
    }

    setIsPlaying(true);
  }

  return (
    <main className="app">
      <header className="header">
        <h1>RLHQ</h1>
        <p>Rocket League Replay Viewer</p>
      </header>

      <section className="viewer">
        {!replayFile ? (
          <div className="upload-area">
            <h2>No replay loaded</h2>
            <p>Select a Rocket League replay to get started.</p>

            <label className="upload-button">
              Upload Replay
              <input
                type="file"
                accept=".replay"
                onChange={handleReplayUpload}
                hidden
              />
            </label>
          </div>
        ) : (
          <div className="loaded-replay">
            <h2>Replay selected</h2>
            <p>{replayFile.name}</p>

            {error && <p>{error}</p>}

            {replayInfo && currentFrame && (
              <>
                <div className="view-controls">
                  <button
                    onClick={() => setViewMode("2D")}
                    disabled={viewMode === "2D"}
                  >
                    2D View
                  </button>

                  <button
                    onClick={() => setViewMode("3D")}
                    disabled={viewMode === "3D"}
                  >
                    3D View
                  </button>
                </div>

                <div
                  style={{
                    position: "relative",
                    width: "100%",
                    maxWidth: "1200px",
                    height: "700px",
                    margin: "0 auto",
                    border: "2px solid white",
                    boxSizing: "border-box",
                    overflow: "hidden",
                    background: "transparent",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      visibility: viewMode === "2D" ? "visible" : "hidden",
                      pointerEvents: viewMode === "2D" ? "auto" : "none",
                    }}
                  >
                    <Pitch2D
                      arena={replayInfo.arena}
                      frame={currentFrame}
                      boostPads={replayFrames.boost_pads}
                      boostPadEvents={replayFrames.boost_pad_events}
                      demolishInfos={replayFrames.demolish_infos}
                      frameIndex={recordedFrameIndex}
                    />
                  </div>

                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      visibility: viewMode === "3D" ? "visible" : "hidden",
                      pointerEvents: viewMode === "3D" ? "auto" : "none",
                    }}
                  >
                    <Pitch3D
                      frame={currentFrame}
                      boostPads={replayFrames.boost_pads}
                      boostPadEvents={replayFrames.boost_pad_events}
                      demolishInfos={replayFrames.demolish_infos}
                      frameIndex={recordedFrameIndex}
                      replayPlayers={replayPlayers}
                      selectedPlayerIndex={selectedPlayerIndex}
                      setSelectedPlayerIndex={setSelectedPlayerIndex}
                      broadcastCamEnabled={broadcastCamEnabled}
                      setBroadcastCamEnabled={setBroadcastCamEnabled}
                      autoDirectorEnabled={autoDirectorEnabled}
                      setAutoDirectorEnabled={setAutoDirectorEnabled}
                    />
                  </div>
                </div>

                <div className="frame-controls">
                  <button onClick={togglePlayback}>
                    {isPlaying ? "Pause" : "Play"}
                  </button>

                  <p>
                    Frame {recordedFrameIndex + 1} / {frameCount}
                  </p>

                  <input
                    type="range"
                    min="0"
                    max={frameCount - 1}
                    step="1"
                    value={recordedFrameIndex}
                    onChange={(event) => {
                      setIsPlaying(false);
                      setCurrentFrameIndex(Number(event.target.value));
                    }}
                  />
                </div>

                <PlayerStatsPanel
                  replay={replayFrames}
                  statsTimeline={statsTimeline}
                  frameIndex={recordedFrameIndex}
                />
              </>
            )}

            <button
              onClick={() => {
                setReplayFile(null);
                setReplayInfo(null);
                setReplayFrames(null);
                setStatsTimeline(null);
                setCurrentFrameIndex(0);
                setIsPlaying(false);
                setViewMode("2D");
                setSelectedPlayerIndex(0);
                setBroadcastCamEnabled(false);
                setAutoDirectorEnabled(false);
                setError("");
              }}
            >
              Remove Replay
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
