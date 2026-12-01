// Records real Gemini answers for the lab's "recorded answers" mode (no key, or Gemini busy).
// One answer to the agenda question, plus one confirmation per talk, so that tapping
// "Remind me" on any card replays the confirmation Gemini gave for that talk.
// Run: GEMINI_API_KEY=... node scripts/record.mjs [model] [--keep-question]
import fs from 'node:fs';
import {GoogleGenAI} from '@google/genai';
import {createAgent, DEFAULT_INSTRUCTIONS, DEFAULT_MODEL} from '../lab/src/agent.js';

const args = process.argv.slice(2);
const model = args.find(a => !a.startsWith('--')) ?? DEFAULT_MODEL;
const keepQuestion = args.includes('--keep-question');
const file = new URL('../lab/src/data/recorded.json', import.meta.url);
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const agent = createAgent(JSON.parse(read('../lab/src/data/catalog.json')));
const agenda = JSON.parse(read('../lab/src/data/agenda.json'));
const systemInstruction = agent.systemPrompt(DEFAULT_INSTRUCTIONS, read('../lab/src/data/agenda.json'));
const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});

async function turn(history, input) {
  const contents = [...history, {role: 'user', parts: [{text: input}]}];
  for (let attempt = 1; ; attempt++) {
    const t0 = Date.now();
    try {
      const res = await ai.models.generateContent({model, contents, config: {systemInstruction}});
      const raw = res.text ?? '';
      const {messages, text} = agent.parse(raw); // throws if invalid
      console.log(`${model}: ${Date.now() - t0} ms, ${messages.length} messages. ${text.slice(0, 70)}`);
      return {input, raw, model, ms: Date.now() - t0};
    } catch (e) {
      if (attempt >= 3) throw e;
      console.log(`attempt ${attempt} failed (${String(e.message).slice(0, 80)}), retrying`);
      await new Promise(r => setTimeout(r, 4000));
    }
  }
}

const question = keepQuestion
  ? JSON.parse(fs.readFileSync(file, 'utf8')).question
  : await turn([], 'Which sessions are on after lunch?');
const history = [
  {role: 'user', parts: [{text: question.input}]},
  {role: 'model', parts: [{text: question.raw}]},
];

const confirms = {};
for (const session of agenda.filter(s => !/Check-in|Lunch/.test(s.title))) {
  const action = {name: 'remind_me', surfaceId: 'sessions', sourceComponentId: 'remind', context: {title: session.title}};
  confirms[session.title] = await turn(history, `UI action: ${JSON.stringify(action)}`);
}

fs.writeFileSync(file, JSON.stringify({recordedOn: new Date().toISOString(), question, confirms}, null, 2));
console.log(`saved ${Object.keys(confirms).length} confirmations to lab/src/data/recorded.json`);
