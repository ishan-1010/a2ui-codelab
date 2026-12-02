import test from 'node:test';
import assert from 'node:assert/strict';
import {failureMessage, slowError, withTimeLimit} from '../lab/src/errors.js';

test('a call that answers in time is returned as it is', async () => {
  assert.equal(await withTimeLimit(async () => 'answer', 1000), 'answer');
});

test('a call that hangs is cancelled and reported as slow', async () => {
  let signal;
  const never = s => { signal = s; return new Promise(() => {}); };
  await assert.rejects(withTimeLimit(never, 20), e => slowError(e));
  assert.equal(signal.aborted, true);
});

test('another failure is not mistaken for a slow answer', async () => {
  await assert.rejects(withTimeLimit(async () => { throw new Error('API key not valid'); }, 1000), e => !slowError(e) && /API key/.test(e.message));
});

test('when every model is too slow the message points to recorded answers', async () => {
  const e = await withTimeLimit(() => new Promise(() => {}), 10).catch(x => x);
  const shown = failureMessage(e);
  assert.match(shown, /taking too long/);
  assert.match(shown, /Use recorded answers/);
});
