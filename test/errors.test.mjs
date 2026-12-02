import test from 'node:test';
import assert from 'node:assert/strict';
import {busyError, failureMessage} from '../lab/src/errors.js';

test('a dropped connection points to asking again, then recorded answers', () => {
  // What Chrome, Safari and Firefox throw when the request never reaches Gemini.
  for (const message of ['Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.']) {
    const shown = failureMessage(new TypeError(message));
    assert.match(shown, /Could not reach Gemini/);
    assert.match(shown, /Ask again/);
    assert.match(shown, /Use recorded answers/);
  }
});

test('a busy or over-quota answer still counts as busy', () => {
  assert.equal(busyError(new Error('got status: 429 RESOURCE_EXHAUSTED')), true);
  assert.equal(busyError(new Error('503 UNAVAILABLE')), true);
  assert.match(failureMessage(new Error('429')), /Every model is busy or out of free quota/);
});

test('any other failure shows what Gemini said', () => {
  const shown = failureMessage(new Error('API key not valid. Please pass a valid API key.'));
  assert.match(shown, /^Gemini call failed: API key not valid/);
});
