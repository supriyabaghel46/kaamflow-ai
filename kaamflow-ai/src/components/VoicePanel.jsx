import { useState, useRef } from "react";
import { Mic } from "lucide-react";
import { api } from "../api";

function VoicePanel({ onUseJob }) {
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("");
  const [parsing, setParsing] = useState(false);
  const recognitionRef = useRef(null);

  async function useInForm() {
    if (!transcript || parsing) return;
    setParsing(true);
    setVoiceStatus("Extracting job details...");
    try {
      const result = await api.parseJob(transcript);
      onUseJob({ ...result.fields, transcript, source: result.source });
      setVoiceStatus("Fields added to the form. Review them before saving.");
    } catch (err) {
      onUseJob({ issue: transcript, transcript });
      setVoiceStatus(
        `Could not auto-fill (${err.message}). Added the text to the Issue field instead.`
      );
    } finally {
      setParsing(false);
    }
  }

  function handleClick() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatus("Speech recognition is not supported in this browser. Please use Chrome.");
      return;
    }

    if (recording) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setRecording(false);
      setVoiceStatus("");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "hi-IN";
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      setTranscript(text);
      setVoiceStatus("Voice captured. You can review it and use it in the form.");
    };
    recognition.onerror = (event) => {
      setRecording(false);
      if (event.error === "not-allowed") {
        setVoiceStatus("Microphone permission was blocked. Please allow mic access in Chrome.");
      } else if (event.error === "no-speech") {
        setVoiceStatus("No speech was detected. Please try again.");
      } else {
        setVoiceStatus("Could not capture voice. Please try again.");
      }
    };
    recognition.onend = () => {
      setRecording(false);
    };

    recognitionRef.current = recognition;
    setTranscript("");
    setVoiceStatus("Listening... speak now.");
    recognition.start();
    setRecording(true);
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
            {transcript
              ? transcript
              : '"Bhaiya iska screen toot gaya hai, iPhone 13 hai, display change karna hai, advance 2000 liya hai"'}
          </div>

          <div className="voice-actions">
            <button
              className={recording ? "record-btn stop" : "record-btn"}
              onClick={handleClick}
            >
              <Mic size={20} />
              {recording ? "Stop Recording" : "Start Recording"}
            </button>
            {transcript && (
              <button className="use-text-btn" onClick={useInForm} disabled={parsing}>
                {parsing ? "Filling..." : "Use in form"}
              </button>
            )}
          </div>
        </div>
        {voiceStatus && <p className="voice-status">{voiceStatus}</p>}
      </div>
    </div>
  );
}

export default VoicePanel;