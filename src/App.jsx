import { useState, useEffect } from "react";
import init, {
  validate_replay,
  get_replay_info,
  get_replay_meta,
  get_replay_frames_data,
} from "@rlrml/subtr-actor";

import { getGameFrame } from "./utils/replayHelpers";
import Pitch2D from "./components/Pitch2D";
import Pitch3D from "./components/Pitch3D";

import "./App.css";

function App() {
  const [replayFile, setReplayFile] = useState(null);
  const [replayInfo, setReplayInfo] = useState(null);
  const [replayFrames, setReplayFrames] = useState(null);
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
      setCurrentFrameIndex(0);
      setIsPlaying(false);
      setViewMode("2D");
      setSelectedPlayerIndex(0);
      setBroadcastCamEnabled(false);
      setReplayFile(file);
      setAutoDirectorEnabled(false);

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

      setReplayFrames(replayFrames);

      window.replayFrames = replayFrames;
      window.replayMeta = replayMeta;
      window.replayInfo = replayInfo;

      setReplayInfo({
        replayInfo,
        replayMeta,
        arena: replayFrames.arena,
      });
    } catch (err) {
      setError(err.message || "Failed to process replay.");
    }
  }

  // Get players from the currently loaded replay.
  const replayPlayers = replayFrames
    ? replayFrames.frame_data.players.map(([identity, data], index) => ({
        index,
        name:
          data.frames.find((frame) => frame?.Data?.player_name)?.Data
            .player_name ?? "Unknown Player",
        identity,
      }))
    : [];

  // Calculate the total number of frames.
  const frameCount = replayFrames
    ? replayFrames.frame_data.metadata_frames.length
    : 0;

  // Get the currently selected frame.
  const currentFrame = replayFrames
    ? getGameFrame(replayFrames, currentFrameIndex)
    : null;

  // Automatically advance through the replay while playing.
  useEffect(() => {
    if (!isPlaying || frameCount === 0) return;

    const interval = setInterval(() => {
      setCurrentFrameIndex((previousIndex) => {
        const nextIndex = previousIndex + 1;

        if (nextIndex >= frameCount) {
          setIsPlaying(false);
          return previousIndex;
        }

        return nextIndex;
      });
    }, 1000 / 30);

    return () => clearInterval(interval);
  }, [isPlaying, frameCount]);

  // Toggle playback.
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
                    display: "grid",
                    gridTemplateAreas: '"view"',
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      gridArea: "view",
                      visibility: viewMode === "2D" ? "visible" : "hidden",
                    }}
                  >
                    <Pitch2D
                      arena={replayInfo.arena}
                      frame={currentFrame}
                      boostPads={replayFrames.boost_pads}
                      boostPadEvents={replayFrames.boost_pad_events}
                      frameIndex={currentFrameIndex}
                    />
                  </div>

                  <div
                    style={{
                      gridArea: "view",
                      visibility: viewMode === "3D" ? "visible" : "hidden",
                    }}
                  >
                    <Pitch3D
                      frame={currentFrame}
                      boostPads={replayFrames.boost_pads}
                      boostPadEvents={replayFrames.boost_pad_events}
                      frameIndex={currentFrameIndex}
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
                    Frame {currentFrameIndex + 1} / {frameCount}
                  </p>

                  <input
                    type="range"
                    min="0"
                    max={frameCount - 1}
                    value={currentFrameIndex}
                    onChange={(event) => {
                      setIsPlaying(false);
                      setCurrentFrameIndex(Number(event.target.value));
                    }}
                  />
                </div>
              </>
            )}

            <button
              onClick={() => {
                setReplayFile(null);
                setReplayInfo(null);
                setReplayFrames(null);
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
