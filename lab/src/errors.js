// What went wrong with a Gemini call, and what to tell the person at the keyboard.

export function busyError(e) {
  const m = String(e?.message ?? e);
  return /\b(503|429)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|high demand/i.test(m);
}

// The request never got an answer: bad wifi, a blocked site or a closed connection.
// Chrome says "Failed to fetch", Safari "Load failed", Firefox "NetworkError ...".
export function networkError(e) {
  const m = String(e?.message ?? e);
  return /Failed to fetch|Load failed|NetworkError|fetch failed|network error/i.test(m);
}

// How long to wait for one model. The lite models usually answer in a few seconds,
// but a loaded model can sit for minutes without an error.
export const MODEL_TIME_LIMIT_MS = 45000;

export function slowError(e) {
  return e?.name === 'SlowModelError';
}

// Runs one model call, and cancels it if no answer has come in time.
export async function withTimeLimit(run, ms) {
  const controller = new AbortController();
  let timer;
  const tooSlow = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(Object.assign(new Error(`No answer in ${ms / 1000} seconds`), {name: 'SlowModelError'}));
      controller.abort();
    }, ms);
  });
  try {
    return await Promise.race([run(controller.signal), tooSlow]);
  } finally {
    clearTimeout(timer);
  }
}

export function failureMessage(e) {
  if (slowError(e)) return 'Gemini is taking too long to answer. Ask again. If it keeps happening, click the key chip at the top right, tick Use recorded answers and Save.';
  if (networkError(e)) return 'Could not reach Gemini. The connection dropped, or this network blocks it. Ask again. If it keeps failing, click the key chip at the top right, tick Use recorded answers and Save.';
  if (busyError(e)) return 'Every model is busy or out of free quota right now. Turn on recorded answers in the Key dialog and carry on.';
  return `Gemini call failed: ${String(e?.message ?? e).slice(0, 300)}`;
}
