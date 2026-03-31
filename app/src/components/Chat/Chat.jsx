import React, { useEffect, useMemo, useRef, useState } from 'react';

function ThinkingDots() {
  return (
    <span className="thinkingDots" aria-label="Thinking">
      <span className="thinkingDot" />
      <span className="thinkingDot" />
      <span className="thinkingDot" />
    </span>
  );
}

function useTypedText(text, enabled) {
  const [out, setOut] = useState(enabled ? '' : text);

  useEffect(() => {
    if (!enabled) {
      setOut(text);
      return;
    }

    let i = 0;
    let raf = 0;
    const words = text.split(/(\s+)/);

    const tick = () => {
      i += 1;
      setOut(words.slice(0, i).join(''));
      if (i < words.length) raf = window.setTimeout(tick, 18);
    };

    setOut('');
    raf = window.setTimeout(tick, 140);

    return () => window.clearTimeout(raf);
  }, [text, enabled]);

  const done = !enabled || out === text;
  return { out, done };
}

function Bubble({ msg, isLast }) {
  const shouldType = msg.role === 'assistant' && isLast && msg.typing !== false;
  const { out, done } = useTypedText(msg.text, shouldType);

  return (
    <div className="chatBubble">
      <div className="chatRow">
        <div className="chatText">
          {out}
        </div>
        {!done && (
          <div className="chatTypingRow" aria-label="Typing">
            <ThinkingDots />
          </div>
        )}
        {Array.isArray(msg.actions) && msg.actions.length > 0 && (
          <div className="chatActions" aria-label="Actions">
            {msg.actions.map((a) => (
              <button
                key={a.id}
                type="button"
                className={['chatAction', a.variant === 'primary' ? 'chatActionPrimary' : ''].join(' ')}
                onClick={a.onClick}
              >
                {a.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Chat({ messages }) {
  const endRef = useRef(null);
  const chatRef = useRef(null);
  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return messages[i].id;
    }
    return null;
  }, [messages]);

  useEffect(() => {
    const el = chatRef.current;
    if (!el) return;

    // Only keep the chat pinned to the bottom if the user is already near it.
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNearBottom = distanceFromBottom < 48;

    if (isNearBottom) {
      // Scroll ONLY inside the chat container (prevents whole-app shifting).
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length]);

  return (
    <section className="chat" aria-label="Chat" ref={chatRef}>
      {messages.map((m) => (
        <Bubble key={m.id} msg={m} isLast={m.id === lastAssistantId} />
      ))}
      <div ref={endRef} />
    </section>
  );
}

