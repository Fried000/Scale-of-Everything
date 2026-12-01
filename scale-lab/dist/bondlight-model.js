const endpoint = '/api/bondlight';
let available;
let expires = 0;
let inFlight;

export function modelAvailable() {
  if (Date.now() < expires) return Promise.resolve(available);
  inFlight ??= fetch(endpoint, { signal: AbortSignal.timeout(2800), cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(status => Boolean(status?.enabled), () => false)
    .then(enabled => {
      available = enabled;
      expires = Date.now() + (enabled ? 120_000 : 20_000);
      inFlight = undefined;
      return enabled;
    });
  return inFlight;
}

export async function askModel(question, diagram, history) {
  if (!await modelAvailable()) return undefined;
  try {
    const response = await fetch(endpoint, {
      method: 'POST', signal: AbortSignal.timeout(25_000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question, context: { name: diagram.name, formula: diagram.formula },
        history: history.slice(-6).map(({ role, text }) => ({ role, text })),
      }),
    });
    if (!response.ok) return undefined;
    const answer = await response.json();
    return typeof answer?.reply === 'string' ? answer : undefined;
  } catch {
    return undefined;
  }
}
