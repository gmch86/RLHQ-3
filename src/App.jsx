import { useState } from "react";
import init, {
  validate_replay,
  get_replay_info,
  get_replay_meta,
} from "@rlrml/subtr-actor";

import "./App.css";

function App() {
  const [replayFile, setReplayFile] = useState(null);
  const [replayInfo, setReplayInfo] = useState(null);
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
      setReplayFile(file);

      // Initialise the WebAssembly parser.
      await init();

      // Read the replay file as bytes.
      const buffer = await file.arrayBuffer();
      const replayData = new Uint8Array(buffer);

      // Check whether the replay is valid.
      const validation = validate_replay(replayData);

      if (!validation.valid) {
        throw new Error(validation.error ?? "Invalid replay file.");
      }

      // Extract replay information and metadata.
      const info = get_replay_info(replayData);
      const meta = get_replay_meta(replayData);

      setReplayInfo({ info, meta });
    } catch (err) {
      setError(err.message || "Failed to process replay.");
    }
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

            {replayInfo && <pre>{JSON.stringify(replayInfo, null, 2)}</pre>}

            <button
              onClick={() => {
                setReplayFile(null);
                setReplayInfo(null);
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
