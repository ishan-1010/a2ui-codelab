import {StrictMode, useEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MessageProcessor} from '@a2ui/web_core';
import {basicCatalog} from '@a2ui/web_core/catalogs/basic/v1';
import {A2uiSurface, MarkdownContext} from '@a2ui/react';
import {renderMarkdown} from '@a2ui/markdown-it';
import {GoogleGenAI} from '@google/genai';
import {createAgent, DEFAULT_INSTRUCTIONS, DEFAULT_MODEL, MODELS} from './agent.js';
import {CHECKPOINTS} from './checkpoints.js';
import catalogDoc from './data/catalog.json';
import agendaData from './data/agenda.json';
import recorded from './data/recorded.json';
import './styles.css';

const agent = createAgent(catalogDoc);
const params = new URLSearchParams(location.search);
const pretty = v => JSON.stringify(v, null, 2);
const DEFAULT_DATA = pretty(agendaData);
const KEY_STORE = 'a2ui-lab.gemini-key';
const TABS = [
  ['messages', 'Messages'],
  ['instructions', 'Instructions'],
  ['data', 'Data'],
  ['prompt', 'System prompt'],
];

// Recorded answers: one confirmation per talk, chosen by the title in the clicked button's context.
function recordedConfirm(actionText) {
  const all = Object.values(recorded.confirms);
  try {
    const context = JSON.parse(actionText.replace(/^UI action: /, '')).context ?? {};
    const values = Object.values(context).map(String).filter(v => v.length > 3);
    const hit = Object.entries(recorded.confirms).find(([title]) => values.some(v => v === title || title.includes(v) || v.includes(title)));
    return hit ? hit[1] : all[0];
  } catch {
    return all[0];
  }
}

function busyError(e) {
  const m = String(e?.message ?? e);
  return /\b(503|429)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|high demand/i.test(m);
}

// The current codelab step, shown as one line above the workspace.
const TASKS = {
  3: 'Add your key: click the key chip at the top right, paste the key, Check key, Save.',
  4: 'Read the Messages tab. Find root, the children lists and the button\'s action.',
  5: 'Change the title, add a speaker line, make the button primary. Then misspell Text as Txt and read the red bar.',
  6: 'Load the checkpoint "Step 6: List from data", then add a third session to "sessions" in the data only.',
  7: 'Ask "Which sessions are on after lunch?" and open the System prompt tab.',
  8: 'Press Remind me on a card. In the event log, open Show JSON on the Renderer entry.',
  9: 'Canteen brief: change Data and Instructions, ask "What\'s for lunch today?", press Vote.',
};

function App() {
  const startCheckpoint = CHECKPOINTS[params.get('checkpoint')] ?? CHECKPOINTS.starter;
  const [tab, setTab] = useState(params.get('tab') ?? 'messages');
  const [jsonText, setJsonText] = useState(pretty(startCheckpoint.messages));
  const [instructions, setInstructions] = useState(DEFAULT_INSTRUCTIONS);
  const [data, setData] = useState(DEFAULT_DATA);
  const [key, setKey] = useState(() => localStorage.getItem(KEY_STORE) ?? (import.meta.env.DEV ? __DEV_KEY__ : ''));
  const [useRecorded, setUseRecorded] = useState(params.get('recorded') === '1');
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [question, setQuestion] = useState('Which sessions are on after lunch?');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);
  const [keyOpen, setKeyOpen] = useState(false);
  const [step, setStep] = useState(() => Number(params.get('step')) || Number(localStorage.getItem('a2ui-lab.step')) || 3);
  useEffect(() => localStorage.setItem('a2ui-lab.step', String(step)), [step]);
  const history = useRef([]);
  const sendRef = useRef(null);
  const logRef = useRef(null);
  useEffect(() => {
    logRef.current?.scrollTo({top: logRef.current.scrollHeight, behavior: 'smooth'});
  }, [log]);

  const addLog = (kind, text, json) => setLog(l => [...l.slice(-40), {id: crypto.randomUUID(), time: new Date().toLocaleTimeString(), kind, text, json}]);

  // Parse and check what is in the editor. The renderer quietly skips what it does not
  // know, so the SDK check is what tells you why something is missing.
  const checked = useMemo(() => {
    let messages;
    try {
      messages = JSON.parse(jsonText);
    } catch (e) {
      return {messages: null, error: `This is not valid JSON yet. ${e.message}`};
    }
    try {
      agent.validate(messages);
      return {messages, error: ''};
    } catch (e) {
      return {messages, error: e.message};
    }
  }, [jsonText]);

  const [lastGood, setLastGood] = useState(startCheckpoint.messages);
  useEffect(() => {
    if (checked.messages) setLastGood(checked.messages);
  }, [checked.messages]);

  // A fresh renderer for every set of messages. Clicks come back through outboundListener.
  const processor = useMemo(() => {
    const p = new MessageProcessor([basicCatalog], undefined, {
      outboundListener: msg => {
        if (msg.action) {
          addLog('ui', `The user clicked "${msg.action.name}". The renderer sends this to the agent:`, msg);
          sendRef.current?.(`UI action: ${JSON.stringify(msg.action)}`, 'action');
        } else if (msg.error) {
          addLog('error', 'The renderer reported an error:', msg);
        }
      },
      unifiedOutbound: true,
    });
    try {
      p.processMessages(lastGood);
    } catch {
      // The validator above already explains the problem.
    }
    return p;
  }, [lastGood]);
  const surfaces = Array.from(processor.model.surfacesMap.values());

  const systemPrompt = useMemo(() => agent.systemPrompt(instructions, data), [instructions, data]);

  function show(messages, text, source) {
    if (!messages.some(m => m.createSurface)) {
      addLog('info', 'This answer did not open a new screen, so there may be nothing to draw. Ask again, or say in the instructions to answer with a new Card.');
    }
    setJsonText(pretty(messages));
    setTab('messages');
    addLog('agent', `${source}: ${messages.length} A2UI message${messages.length === 1 ? '' : 's'}.${text ? ` It also said: "${text.replace(/\*\*/g, '')}"` : ''}`, messages);
  }

  async function callGemini(contents) {
    const ai = new GoogleGenAI({apiKey: key});
    const chain = [model, ...MODELS.filter(m => m !== model)];
    let lastError;
    for (const m of chain) {
      try {
        const t0 = performance.now();
        const res = await ai.models.generateContent({model: m, contents, config: {systemInstruction: systemPrompt}});
        return {raw: res.text ?? '', model: m, ms: Math.round(performance.now() - t0)};
      } catch (e) {
        lastError = e;
        if (!busyError(e)) throw e;
        addLog('info', `${m} is busy or over its free quota right now. Trying the next model.`);
      }
    }
    throw lastError;
  }

  async function send(text, kind = 'question') {
    if (busy) return;
    addLog('you', kind === 'action' ? 'Sending the click to the agent as the next turn.' : `You asked: "${text}"`);

    if (useRecorded || !key) {
      if (instructions !== DEFAULT_INSTRUCTIONS || data !== DEFAULT_DATA) {
        addLog('info', 'Recorded answers only cover the agenda example. For your own instructions or data, add a Gemini key (key chip, top right).');
        return;
      }
      const rec = kind === 'action' ? recordedConfirm(text) : recorded.question;
      const {messages, text: said} = agent.parse(rec.raw);
      show(messages, said, `Recorded answer (${rec.model}, ${rec.ms} ms when recorded)`);
      if (!key && !useRecorded) addLog('info', 'No Gemini key yet, so this was a recorded answer. Add your key with the Key button.');
      return;
    }

    setBusy(true);
    history.current.push({role: 'user', parts: [{text}]});
    try {
      let reply = await callGemini(history.current);
      let parsed;
      try {
        parsed = agent.parse(reply.raw);
      } catch (e) {
        // Same as Google's sample agents: tell the model what failed and ask once more.
        addLog('error', `Gemini's A2UI did not pass the check: ${e.message} Asking it to fix that once.`);
        history.current.push({role: 'model', parts: [{text: reply.raw}]});
        history.current.push({role: 'user', parts: [{text: `Your previous response was invalid: ${e.message} Reply again with valid A2UI that follows the schema.`}]});
        reply = await callGemini(history.current);
        parsed = agent.parse(reply.raw);
      }
      history.current.push({role: 'model', parts: [{text: reply.raw}]});
      show(parsed.messages, parsed.text, `${reply.model} answered in ${(reply.ms / 1000).toFixed(1)} s`);
    } catch (e) {
      history.current.pop();
      addLog('error', busyError(e)
        ? 'Every model is busy or out of free quota right now. Turn on recorded answers in the Key dialog and carry on.'
        : `Gemini call failed: ${String(e.message).slice(0, 300)}`);
    } finally {
      setBusy(false);
    }
  }
  sendRef.current = send;

  function loadCheckpoint(id) {
    if (!id) return;
    history.current = [];
    setJsonText(pretty(CHECKPOINTS[id].messages));
    setTab('messages');
    addLog('info', `Loaded checkpoint: ${CHECKPOINTS[id].label}.`);
  }

  useEffect(() => {
    if (params.get('play') === 'question') send(question);
    if (params.get('play') === 'confirm') {
      const {messages} = agent.parse(Object.values(recorded.confirms)[0].raw);
      setJsonText(pretty(messages));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const keyState = useRecorded ? 'Recorded answers' : key ? 'Gemini key saved' : 'No key';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M7 9h10M7 13h6" /></svg>
          </span>
          <div>
            <div className="title">A2UI Lab</div>
            <div className="subtitle">MeghManthan 2026 · GDG Cloud New Delhi</div>
          </div>
        </div>
        <div className="actions">
          <a className="link" href="../codelab/" target="_blank" rel="noreferrer">Open the codelab</a>
          <label className="select">
            <span>Model</span>
            <select value={model} onChange={e => setModel(e.target.value)}>
              {MODELS.map(m => <option key={m}>{m}</option>)}
            </select>
          </label>
          <button className={`chip ${useRecorded ? 'chip-amber' : key ? 'chip-green' : 'chip-grey'}`} onClick={() => setKeyOpen(true)}>
            <span className="dot" />{keyState}
          </button>
        </div>
      </header>

      <div className="taskbar" role="region" aria-label="Current codelab step">
        <label>
          <span>Codelab step</span>
          <select value={step} onChange={e => setStep(Number(e.target.value))}>
            {Object.keys(TASKS).map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <span className="task">{TASKS[step]}</span>
        {step < 9 && <button className="text-button" onClick={() => setStep(step + 1)}>Next step</button>}
      </div>

      <main className="workspace">
        <section className="panel">
          <nav className="tabs" role="tablist">
            {TABS.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'tab active' : 'tab'} onClick={() => setTab(id)}>{label}</button>
            ))}
          </nav>
          {tab === 'messages' && (
            <>
              <textarea className="code" value={jsonText} onChange={e => setJsonText(e.target.value)} spellCheck={false} aria-label="A2UI messages" />
              <div className={checked.error ? 'status status-error' : 'status status-ok'} role="status">
                {checked.error ? checked.error : `Valid A2UI 1.0. ${checked.messages.length} message${checked.messages.length === 1 ? '' : 's'}.`}
              </div>
            </>
          )}
          {tab === 'instructions' && (
            <>
              <p className="hint">What the agent should do. This is the top of the system prompt.</p>
              <textarea className="code prose" value={instructions} onChange={e => setInstructions(e.target.value)} spellCheck={false} aria-label="Agent instructions" />
              <div className="row-end"><button className="text-button" onClick={() => setInstructions(DEFAULT_INSTRUCTIONS)}>Restore the default</button></div>
            </>
          )}
          {tab === 'data' && (
            <>
              <p className="hint">The facts the agent can use. Any JSON or plain text works.</p>
              <textarea className="code" value={data} onChange={e => setData(e.target.value)} spellCheck={false} aria-label="Agent data" />
              <div className="row-end"><button className="text-button" onClick={() => setData(DEFAULT_DATA)}>Restore the agenda</button></div>
            </>
          )}
          {tab === 'prompt' && (
            <>
              <p className="hint">Everything Gemini receives before your question: your instructions, your data, then {(systemPrompt.length / 1000).toFixed(0)}k characters the A2UI SDK writes from the component catalog. Read only.</p>
              <textarea className="code" value={systemPrompt} readOnly aria-label="System prompt" />
            </>
          )}
        </section>

        <section className="column">
          <div className="panel preview">
            <div className="panel-head">
              <h2>What the user sees</h2>
              <select className="checkpoint" value="" onChange={e => loadCheckpoint(e.target.value)} aria-label="Load a checkpoint">
                <option value="">Load a checkpoint…</option>
                {Object.entries(CHECKPOINTS).map(([id, c]) => <option key={id} value={id}>{c.label}</option>)}
              </select>
            </div>
            <div className="stage">
              <div className="device">
                {surfaces.length === 0 && <p className="empty">Nothing to show yet.</p>}
                <MarkdownContext.Provider value={renderMarkdown}>
                  {surfaces.map(s => <A2uiSurface key={s.id} surface={s} />)}
                </MarkdownContext.Provider>
              </div>
            </div>
          </div>

          <div className="panel log">
            <div className="panel-head">
              <h2>Event log</h2>
              <button className="text-button" onClick={() => setLog([])}>Clear</button>
            </div>
            <ol className="events" ref={logRef}>
              {log.length === 0 && <li className="empty">Questions, clicks and answers show up here.</li>}
              {log.map(e => (
                <li key={e.id} className={`event event-${e.kind}`}>
                  <span className="time">{e.time}</span>
                  <span className="tag">{{you: 'You', agent: 'Agent', ui: 'Renderer', error: 'Error', info: 'Note'}[e.kind]}</span>
                  <span className="text">{e.text}</span>
                  {e.json && <details><summary>Show JSON</summary><pre>{pretty(e.json)}</pre></details>}
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <form className="askbar" onSubmit={e => { e.preventDefault(); send(question); }}>
        <input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask the agent something" aria-label="Question for the agent" />
        <button className="primary" disabled={busy || !question.trim()}>{busy ? 'Waiting for Gemini…' : 'Ask the agent'}</button>
      </form>

      {keyOpen && <KeyDialog keyValue={key} recordedOn={useRecorded} onClose={() => setKeyOpen(false)} onSave={(k, r) => {
        setKey(k);
        setUseRecorded(r);
        if (k) localStorage.setItem(KEY_STORE, k); else localStorage.removeItem(KEY_STORE);
        setKeyOpen(false);
        addLog('info', r ? 'Recorded answers are on. No calls go to Gemini.' : k ? 'Key saved in this browser.' : 'Key removed.');
      }} model={model} />}
    </div>
  );
}

function KeyDialog({keyValue, recordedOn, onClose, onSave, model}) {
  const [k, setK] = useState(keyValue);
  const [r, setR] = useState(recordedOn);
  const [check, setCheck] = useState('');
  async function test() {
    setCheck('Checking…');
    try {
      const ai = new GoogleGenAI({apiKey: k.trim()});
      await ai.models.generateContent({model, contents: 'Reply with OK.'});
      setCheck('ok');
    } catch (e) {
      setCheck(busyError(e) ? 'The key works, but this model is busy. Try again or pick another model.' : `That did not work: ${String(e.message).slice(0, 200)}`);
    }
  }
  return (
    <div className="scrim" onClick={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="key-title" onClick={e => e.stopPropagation()}>
        <h2 id="key-title">Gemini API key</h2>
        <p>Get a free key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a>. Use a personal Google account.</p>
        <input type="password" value={k} onChange={e => { setK(e.target.value); setCheck(''); }} placeholder="Paste your key" aria-label="Gemini API key" autoFocus />
        <p className="small">The key is kept only in this browser's local storage. The page calls Gemini directly from your browser.</p>
        <div className="row">
          <button className="text-button" onClick={test} disabled={!k.trim()}>Check key</button>
          {check && <span className={check === 'ok' ? 'ok' : 'bad'}>{check === 'ok' ? 'Key works.' : check}</span>}
        </div>
        <label className="toggle">
          <input type="checkbox" checked={r} onChange={e => setR(e.target.checked)} />
          Use recorded answers instead of calling Gemini (for no key, no network, or when Gemini is busy)
        </label>
        <div className="row-end">
          <button className="text-button" onClick={onClose}>Cancel</button>
          <button className="primary" onClick={() => onSave(k.trim(), r)}>Save</button>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
