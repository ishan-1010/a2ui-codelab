// What an answer from the agent does to the page. Gemini sometimes replies with
// words only. Then the last screen stays and the words go to the event log.
export function replyPlan(messages, text, source) {
  const said = text.replace(/\*\*/g, '').trim();
  if (messages.some(m => m.createSurface)) {
    const count = `${messages.length} A2UI message${messages.length === 1 ? '' : 's'}`;
    return {screen: messages, log: `${source}: ${count}.${said ? ` It also said: "${said}"` : ''}`};
  }
  return {
    screen: null,
    log: `${source}: no new screen, so your last one is still showing.${said ? ` It said: "${said}"` : ''} Ask again, or say in the instructions to always answer with a new Card.`,
  };
}
