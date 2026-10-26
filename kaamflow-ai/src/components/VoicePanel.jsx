import { useState } from "react";
import { Mic } from "lucide-react";

function VoicePanel() {
  const [recording, setRecording] = useState(false);

  function handleClick() {
    setRecording(!recording);
  }

  return (
    <div className="voice-panel">
      <div className="mic-circle">
        <Mic size={28} color="white" />
      </div>

      <div className="voice-content">
        <h3>Add Repair Job with Voice (Hindi / Hinglish)</h3>
        <p className="voice-subtitle">Simply speak what the customer says...</p>

        <div className="voice-row">
          <div className="voice-example">
            "Bhaiya iska screen toot gaya hai, iPhone 13 hai, display change
            karna hai, advance 2000 liya hai"
          </div>

          <button
            className={recording ? "record-btn stop" : "record-btn"}
            onClick={handleClick}
          >
            <Mic size={20} />
            {recording ? "Stop Recording" : "Start Recording"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default VoicePanel;