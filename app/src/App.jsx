import React, { useEffect, useMemo, useRef, useState } from 'react';
import Sidebar from './components/Sidebar/Sidebar.jsx';
import Header from './components/Header/Header.jsx';
import Orb from './components/Orb/Orb.jsx';
import Chat from './components/Chat/Chat.jsx';
import InputBar from './components/InputBar/InputBar.jsx';

const makeSeedForPage = (page) => {
  const id = (n) => `${page}-${n}`;
  if (page === 'Commands') {
    return [
      {
        id: id(1),
        role: 'assistant',
        typing: false,
        text: 'Command Center. Tell Torch what to do.'
      },
      {
        id: id(2),
        role: 'assistant',
        typing: false,
        text: 'Try: Open Notepad • Open Chrome • Take a screenshot • Set a timer 5 minutes'
      }
    ];
  }

  if (page === 'Voice') {
    return [
      {
        id: id(1),
        role: 'assistant',
        typing: false,
        text: 'Voice listening is ready. Click the mic and say: “Open Notepad”, “Open Chrome”, or “Take a screenshot”.'
      }
    ];
  }

  if (page === 'Apps') {
    return [
      {
        id: id(1),
        role: 'assistant',
        typing: false,
        text: 'Apps list coming soon. For now you can type: “Open Notepad”, “Open Calculator”, “Open Chrome”.'
      }
    ];
  }

  if (page === 'Shortcuts') {
    return [
      {
        id: id(1),
        role: 'assistant',
        typing: false,
        text: 'Shortcuts coming soon. You’ll be able to pin multi-step actions and run them instantly.'
      }
    ];
  }

  if (page === 'Memory') {
    return [
      {
        id: id(1),
        role: 'assistant',
        typing: false,
        text: 'Memory is a Phase 4 feature. This panel will show saved preferences, routines, and suggestions.'
      }
    ];
  }

  if (page === 'History') {
    return [
      {
        id: id(1),
        role: 'assistant',
        typing: false,
        text: 'History is empty for now.'
      }
    ];
  }

  if (page === 'Favorites') {
    return [
      {
        id: id(1),
        role: 'assistant',
        typing: false,
        text: 'Favorites will appear here once you pin commands.'
      }
    ];
  }

  if (page === 'Settings') {
    return [
      {
        id: id(1),
        role: 'assistant',
        typing: false,
        text: 'Appearance settings: switch between Light and Dark mode below.'
      }
    ];
  }

  if (page === 'About') {
    return [
      {
        id: id(1),
        role: 'assistant',
        typing: false,
        text: 'Torch — minimal desktop assistant. React + Vite + Electron.'
      }
    ];
  }

  return [
    {
      id: id(1),
      role: 'assistant',
      typing: false,
      text: 'Profile coming soon.'
    }
  ];
};

export default function App() {
  const [activePage, setActivePage] = useState('Commands');
  const [status, setStatus] = useState('Idle'); // Idle | Listening | Speaking
  const [messages, setMessages] = useState(() => makeSeedForPage('Commands'));
  const [pendingActionId, setPendingActionId] = useState(null);
  const skipSeedResetRef = useRef(false);
  const [listenKick, setListenKick] = useState(0);

  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('torchTheme');
      if (saved === 'light' || saved === 'dark' || saved === 'black') return saved;
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  });

  const orbState = useMemo(() => {
    if (status === 'Listening') return 'listening';
    if (status === 'Speaking') return 'speaking';
    return 'idle';
  }, [status]);

  const appendAssistant = (payload) => {
    setMessages((m) => [
      ...m,
      {
        id: `a-${crypto.randomUUID()}`,
        role: 'assistant',
        ...payload
      }
    ]);
  };

  const handleNewSession = () => {
    setPendingActionId(null);
    setStatus('Idle');  
    setMessages(makeSeedForPage('Commands'));
    setActivePage('Commands');
  };

  useEffect(() => {
    // When switching pages, swap the panel content to match that section.
    if (skipSeedResetRef.current) {
      skipSeedResetRef.current = false;
      return;
    }
    setPendingActionId(null);
    setStatus('Idle');
    setMessages(makeSeedForPage(activePage));
  }, [activePage]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('torchTheme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    if (!window.torch?.onOverlayTrigger) return undefined;
    const off = window.torch.onOverlayTrigger(() => {
      setActivePage('Commands');
      setStatus('Listening');
      setListenKick((n) => n + 1);
    });
    return off;
  }, []);

  const onSend = async (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const baseMessages =
      activePage === 'Commands' ? messages : makeSeedForPage('Commands');
    if (activePage !== 'Commands') {
      skipSeedResetRef.current = true;
      setActivePage('Commands');
    }

    const userMsg = {
      id: `u-${crypto.randomUUID()}`,
      role: 'user',
      text: trimmed
    };

    setMessages([...baseMessages, userMsg]);

    setStatus('Speaking');
    try {
      if (window.torch?.runCommand) {
        const res = await window.torch.runCommand(trimmed);

        if (res?.type === 'needs_confirm') {
          setPendingActionId(res.actionId);
          appendAssistant({
            text: res.message,
            actions: [
              {
                id: 'confirm',
                label: 'Confirm',
                variant: 'primary',
                onClick: async () => {
                  setStatus('Speaking');
                  const out = await window.torch.confirmAction(res.actionId);
                  setPendingActionId(null);
                  appendAssistant({ text: out?.message || 'Done.' });
                  setStatus('Idle');
                }
              },
              {
                id: 'cancel',
                label: 'Cancel',
                onClick: async () => {
                  await window.torch.cancelAction(res.actionId);
                  setPendingActionId(null);
                  appendAssistant({ text: 'Cancelled.' });
                  setStatus('Idle');
                }
              }
            ]
          });
          setStatus('Idle');
          return;
        }

        appendAssistant({ text: res?.message || 'Done.' });
        setStatus('Idle');
        return;
      }

      // Browser/Vite preview fallback (no Electron bridge)
      appendAssistant({ text: `Desktop bridge not detected. Run via Electron to execute: “${trimmed}”.` });
      setStatus('Idle');
    } catch (e) {
      appendAssistant({ text: `Error: ${e?.message || 'Unknown error'}` });
      setStatus('Idle');
    }
  };

  const quickChips = [
    'Open Notepad',
    'Open Calculator',
    'Open Chrome',
    'Take a screenshot',
    'Set a timer 5 minutes'
  ];

  return (
    <div className="appShell">
      <Sidebar
        active={activePage}
        onNavigate={setActivePage}
        onNewSession={handleNewSession}
      />
      <div className="content">
        <Header title={activePage} status={status} />
        <main className="main">
          <div className="mainInner">
            <section className="aiPanel" aria-label="AI panel">
              <div className="orbBlock">
                <Orb state={orbState} />
              </div>

              {activePage === 'Commands' && (
                <>
                  <div className="commandsIntro" aria-label="Commands intro">
                    <div className="commandsTitle">Command Center</div>
                    <div className="commandsSub">Type or tap a suggestion below.</div>
                  </div>

                  <div className="chips" aria-label="Command chips">
                    {quickChips.map((c) => (
                      <button
                        key={c}
                        className="chip"
                        type="button"
                        onClick={() => onSend(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {activePage === 'Settings' && (
                <div className="settingsPanel" aria-label="Settings panel">
                  <div className="settingsSection">
                    <div className="settingsSectionTitle">Appearance</div>
                    <div className="themeOptions" role="group" aria-label="Theme">
                      <button
                        type="button"
                        className={['themeOption', theme === 'light' ? 'themeOptionActive' : ''].join(' ')}
                        onClick={() => setTheme('light')}
                      >
                        Light
                      </button>
                      <button
                        type="button"
                        className={['themeOption', theme === 'dark' ? 'themeOptionActive' : ''].join(' ')}
                        onClick={() => setTheme('dark')}
                      >
                        Dark (Blue)
                      </button>
                      <button
                        type="button"
                        className={['themeOption', theme === 'black' ? 'themeOptionActive' : ''].join(' ')}
                        onClick={() => setTheme('black')}
                      >
                        Black
                      </button>
                    </div>
                  </div>
                  <div className="settingsSection">
                    <div className="settingsSectionTitle">Quick Access</div>
                    <div className="themeOptions" role="group" aria-label="Quick access">
                      <button
                        type="button"
                        className="themeOption"
                        onClick={async () => {
                          if (window.torch?.minimizeToOverlay) {
                            await window.torch.minimizeToOverlay();
                          } else {
                            appendAssistant({
                              text: 'Floating button is available in Electron app mode. Start Torch with dev:electron.'
                            });
                          }
                        }}
                      >
                        Minimize to Floating Button
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <Chat messages={messages} />
            </section>
          </div>
        </main>
        <InputBar
          status={status}
          onSend={onSend}
          listenKick={listenKick}
          onToggleListening={() =>
            setStatus((s) => (s === 'Listening' ? 'Idle' : 'Listening'))
          }
        />
      </div>
    </div>
  );
}

