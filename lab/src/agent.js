// The agent side of the lab. Used by the browser page and by scripts/record.mjs.
// The official A2UI agent SDK writes the A2UI part of the system prompt from the
// catalog and checks every reply before anything reaches the renderer.
import {
  A2uiGenerator,
  CatalogConfig,
  DirectJsonFormatFactory,
  InMemoryCatalogProvider,
  validatePayload,
} from '@a2ui/agent';

export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
// Order to fall back in when a model answers 503 (busy) or 429 (quota).
export const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-3.8-flash'];

export const DEFAULT_INSTRUCTIONS = `You are the helpdesk agent for MeghManthan 2026, a GDG Cloud New Delhi event on 5 December 2026 at Thoughtworks, Gurugram.
Answer questions about the agenda in DATA. Always answer with an A2UI UI, not only text. Keep text short.
Show each session as a Card with its time, title and speaker.
Give each talk a Button labelled "Remind me". Its action is an event named "remind_me" whose context is {"title": <the session title>}.
When you receive a UI action named "remind_me", answer with a small confirmation card for that session.`;

export function createAgent(catalogDoc) {
  const catalog = new InMemoryCatalogProvider(catalogDoc).load();
  const processor = new A2uiGenerator([new CatalogConfig(catalog)]).createProcessor(
    {supportedCatalogIds: [catalog.id]},
    new DirectJsonFormatFactory(),
  );

  return {
    catalogId: catalog.id,

    // Your instructions + your data + the part the SDK writes from the catalog.
    systemPrompt(instructions, data) {
      return [instructions.trim(), 'DATA:\n' + data.trim(), processor.promptSnippet].join('\n\n');
    },

    // Splits Gemini's reply into text and checked A2UI messages. Throws if the A2UI is invalid.
    parse(raw) {
      const parts = processor.parseResponse(raw);
      return {
        text: parts.filter(p => p.type === 'text').map(p => p.text).join(' ').trim(),
        messages: parts.filter(p => p.type !== 'text').flatMap(p => p.a2ui),
      };
    },

    // Checks messages written by hand. Throws an error a person can read.
    validate(messages) {
      validatePayload([catalog], messages);
    },
  };
}
