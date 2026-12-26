import { useState } from "react";
import "./App.css";

function App() {
  const [replayFile, setReplayFile] = useState(null);

  function handleReplayUpload(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".replay")) {
      alert("Please select a Rocket League replay file.");
      return;
    }

    setReplayFile(file);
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
            <label className="upload-button">
              Import Replay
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

            <button onClick={() => setReplayFile(null)}>Remove Replay</button>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
