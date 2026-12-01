import { modelAvailable } from './bondlight-model.js';

function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function mountChat(root, assistant, commit) {
  const form = root.querySelector('.chem-ask');
  const input = form.querySelector('textarea');
  const submit = form.querySelector('button');
  const log = root.querySelector('.chem-chat-log');
  const status = root.querySelector('.chem-chat-status');
  const examples = [...root.querySelectorAll('[data-prompt]')];
  const replay = root.querySelector('[data-replay]');
  const mode = root.querySelector('[data-knowledge-mode]');
  const diagram = root.closest('.stage').querySelector('#lewis-view');
  const narrow = matchMedia('(max-width: 680px)');
  let last;
  let lastAnswer = assistant.answer;
  const send = request => commit(() => assistant.ask(request));
  modelAvailable().then(enabled => { if (enabled) mode.textContent = 'AI replies are marked in the chat.'; });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const request = input.value.trim();
    if (!request || assistant.waiting) return;
    input.value = '';
    send(request);
  });
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });
  for (const button of examples) button.addEventListener('click', () => send(button.dataset.prompt));
  replay.addEventListener('click', () => commit(() => assistant.replay()));

  function renderMessage(message) {
    const item = document.createElement('article');
    item.className = 'chem-message chem-message-' + message.role;
    const speaker = document.createElement('span');
    speaker.className = 'chem-speaker';
    speaker.textContent = message.role === 'user' ? 'You' : message.model ? 'Bondlight · AI' : 'Bondlight';
    const text = document.createElement('p');
    text.textContent = message.text;
    item.append(speaker, text);
    if (message.source) {
      const link = document.createElement('a');
      link.textContent = message.source.label;
      link.href = message.source.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(link);
    }
    if (message.choices?.length) {
      const container = document.createElement('div');
      container.className = 'chem-matches';
      const choices = message.choices.map(choice => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice.label;
        if (choice.formula) {
          const formula = document.createElement('small');
          formula.textContent = choice.formula;
          button.append(formula);
        }
        button.addEventListener('click', () => commit(() => assistant.ask(choice.query, choice.label)));
        return button;
      });
      if (choices.length > 6) {
        container.append(...choices.slice(0, 3));
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Show ' + (choices.length - 3) + ' more examples';
        const remaining = document.createElement('div');
        remaining.className = 'chem-matches';
        remaining.append(...choices.slice(3));
        details.append(summary, remaining);
        container.append(details);
      } else {
        container.append(...choices);
      }
      item.append(container);
    }
    return item;
  }

  return {
    refresh() {
      const messages = assistant.messages;
      if (messages.at(-1) !== last) {
        const known = messages.indexOf(last);
        if (known < 0) log.replaceChildren();
        log.append(...messages.slice(known + 1).map(renderMessage));
        while (log.childElementCount > messages.length) log.firstElementChild.remove();
        last = messages.at(-1);
        const newest = log.lastElementChild;
        log.scrollTop = newest?.offsetHeight > log.clientHeight ? newest.offsetTop : log.scrollHeight;
      }
      for (const button of [submit, ...examples, ...log.querySelectorAll('button')]) button.disabled = assistant.waiting;
      setText(status, assistant.waiting ? 'Looking up your question…' : '');
      replay.hidden = !assistant.answer.animate;
      if (assistant.answer !== lastAnswer) {
        lastAnswer = assistant.answer;
        if (narrow.matches) requestAnimationFrame(() => {
          if (diagram.hidden) return;
          const bounds = diagram.getBoundingClientRect();
          if (bounds.top < 0 || bounds.bottom > innerHeight) diagram.scrollIntoView({ block: 'start' });
        });
      }
    },
  };
}

export function mountChemistry(lab, container, commit) {
  const root = document.createElement('div');
  root.className = 'chemistry-controls';
  root.innerHTML = [
    '<div class="chem-chat">',
    '<div class="chem-chat-log" role="log" aria-label="Conversation" aria-relevant="additions" tabindex="0"></div>',
    '<p class="chem-chat-status" role="status"></p>',
    '<form class="chem-ask">',
    '<label for="molecule-request">Ask Bondlight</label>',
    '<div class="chem-ask-row"><textarea id="molecule-request" rows="2" maxlength="500" placeholder="What are you curious about?" required spellcheck="false"></textarea>',
    '<button type="submit">Send</button></div>',
    '</form>',
    '<div class="chem-suggestions" aria-label="Example requests">',
    '<button type="button" data-prompt="Show me some cool reactions">Cool reactions</button>',
    '<button type="button" data-prompt="What is sand made of?">Inside sand</button>',
    '<button type="button" data-prompt="What is grass made of?">Inside grass</button>',
    '<button type="button" data-replay hidden>Replay animation</button>',
    '</div>',
    '<p class="chem-knowledge-mode" data-knowledge-mode>Reference mode</p></div>',
  ].join('');
  container.append(root);
  return mountChat(root.querySelector('.chem-chat'), lab.assistant, commit);
}
