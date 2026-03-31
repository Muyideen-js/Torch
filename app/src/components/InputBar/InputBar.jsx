import React, { useEffect, useRef, useState } from 'react';
import MicButton from '../MicButton/MicButton.jsx';

export default function InputBar({ status, onSend, onToggleListening, listenKick = 0 }) {
  const [text, setText] = useState('');
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const shouldSendOnEndRef = useRef(false);
  const finalTranscriptRef = useRef('');

  const getSpeechRecognition = () => {
    if (typeof window === 'undefined') return null;
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  };

  const stopRecognition = () => {
    shouldSendOnEndRef.current = false;
    finalTranscriptRef.current = '';
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
  };

  const startRecognition = () => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      onSend('Voice input is not supported here yet. Please type your command.');
      return;
    }

    // Build a fresh instance each time to avoid stale event handlers.
    const rec = new SpeechRecognition();
    recognitionRef.current = rec;
    shouldSendOnEndRef.current = true;
    finalTranscriptRef.current = '';

    rec.lang = navigator.language || 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const t = event.results?.[0]?.[0]?.transcript || '';
      finalTranscriptRef.current = t;
      setText(t);
    };

    rec.onerror = () => {
      // Keep UI stable; onend will handle sending/cancel.
    };

    rec.onend = () => {
      const shouldSend = shouldSendOnEndRef.current;
      shouldSendOnEndRef.current = false;

      const t = (finalTranscriptRef.current || '').trim();
      finalTranscriptRef.current = '';

      if (shouldSend && t) {
        onSend(t);
        setText('');
      }
    };

    rec.start();
  };

  useEffect(() => {
    inputRef.current?.focus();
    return () => stopRecognition();
  }, []);

  useEffect(() => {
    if (!listenKick) return;
    if (status !== 'Listening') onToggleListening();
    startRecognition();
    inputRef.current?.focus();
  }, [listenKick]);

  return (
    <footer className="inputBar" aria-label="Input">
      <div className="inputField">
        <input
          ref={inputRef}
          className="textInput"
          value={text}
          placeholder="Type a command…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (status === 'Listening') {
                stopRecognition();
                onToggleListening();
              }
              onSend(text);
              setText('');
            }
          }}
        />
      </div>

      <MicButton
        active={status === 'Listening'}
        onClick={() => {
          if (status === 'Listening') {
            stopRecognition();
            onToggleListening();
          } else {
            const SpeechRecognition = getSpeechRecognition();
            if (!SpeechRecognition) {
              onSend('Voice input is not supported here yet. Please type your command.');
              inputRef.current?.focus();
              return;
            }
            onToggleListening();
            // Start listening after toggling to Listening (status prop will update next render).
            startRecognition();
          }
          inputRef.current?.focus();
        }}
      />
    </footer>
  );
}

