// Records real Gemini answers for the lab's "recorded answers" mode (no key, or Gemini busy).
// Run: GEMINI_API_KEY=... node scripts/record.mjs [model]
import fs from 'node:fs';
import {GoogleGenAI} from '@google/genai';
import {createAgent, DEFAULT_INSTRUCTIONS, DEFAULT_MODEL} from '../lab/src/agent.js';

const model = process.argv[2] ?? DEFAULT_MODEL;
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const agent = createAgent(JSON.parse(read('../lab/src/data/catalog.json')));
const systemInstruction = agent.systemPrompt(DEFAULT_INSTRUCTIONS, read('../lab/src/data/agenda.json'));
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});

const history = [];
async function turn(input) {
  history.push({role: 'user', parts: [{text: input}]});
  const t0 = Date.now();
  const res = await ai.models.generateContent({model, contents: history, config: {systemInstruction}});
  const raw = res.text ?? '';
  history.push({role: 'model', parts: [{text: raw}]});
  const {messages, text} = agent.parse(raw); // throws if invalid
  console.log(`${model}: ${Date.now() - t0} ms, ${messages.length} messages. ${text.slice(0, 80)}`);
  return {input, raw, model, ms: Date.now() - t0};
}

const question = await turn('Which sessions are on after lunch?');
// Click the first "remind_me" button Gemini drew, the same way the renderer would report it.
const button = agent
  .parse(question.raw)
  .messages.flatMap(m => m.createSurface?.components ?? m.updateComponents?.components ?? [])
  .find(c => c.action?.event?.name === 'remind_me');
const action = {name: 'remind_me', surfaceId: 'recorded', sourceComponentId: button?.id ?? 'remind', context: button?.action?.event?.context ?? {}};
const confirm = await turn(`UI action: ${JSON.stringify(action)}`);

fs.writeFileSync(new URL('../lab/src/data/recorded.json', import.meta.url), JSON.stringify({recordedOn: new Date().toISOString(), question, confirm}, null, 2));
console.log('saved lab/src/data/recorded.json');
