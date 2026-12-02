import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createAgent} from '../lab/src/agent.js';
import {replyPlan} from '../lab/src/replies.js';

const catalog = JSON.parse(fs.readFileSync(new URL('../lab/src/data/catalog.json', import.meta.url)));
const recorded = JSON.parse(fs.readFileSync(new URL('../lab/src/data/recorded.json', import.meta.url)));
const agent = createAgent(catalog);

test('a text-only reply keeps the last screen and shows what Gemini said', () => {
  const {messages, text} = agent.parse('I can help with **sessions** and reminders.');
  const plan = replyPlan(messages, text, 'gemini answered in 1.2 s');
  assert.equal(plan.screen, null);
  assert.match(plan.log, /last one is still showing/);
  assert.match(plan.log, /It said: "I can help with sessions and reminders\."/);
});

test('an empty reply keeps the last screen too', () => {
  const plan = replyPlan([], '', 'gemini answered in 1.2 s');
  assert.equal(plan.screen, null);
  assert.doesNotMatch(plan.log, /It said/);
});

test('messages that open no new screen do not replace the last one', () => {
  const update = {version: '1.0', updateComponents: {surfaceId: 'main', components: []}};
  const plan = replyPlan([update], '', 'gemini answered in 1.2 s');
  assert.equal(plan.screen, null);
});

test('a reply with a new screen replaces the old one', () => {
  const {messages, text} = agent.parse(recorded.question.raw);
  const plan = replyPlan(messages, text, 'Recorded answer');
  assert.equal(plan.screen, messages);
  assert.match(plan.log, /^Recorded answer: \d+ A2UI messages?\./);
});
