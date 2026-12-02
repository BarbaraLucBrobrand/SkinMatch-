/* Ask SkinMatch – a chat about your own routine (answers come from assistant.js). */

import { esc, ICONS, backHeader, emptyState, disclaimerNote, announce } from '../ui.js';
import { routineContext, suggestions, askAssistant } from '../assistant.js';
import { skinTypeTitle } from '../matching.js';
import { GLOSSARY } from '../content.js';

export const title = () => 'Ask SkinMatch';
export const backFallback = () => '#home';

// The conversation lives in memory for this visit only – nothing is saved or sent.
const chatState = (ctx) => (ctx.session.chat ||= { messages: [] });

function bubble(m, ctx) {
  if (m.from === 'user') return `<li class="chat-msg is-user"><p>${esc(m.text)}</p></li>`;
  const product = m.productId && ctx.byId[m.productId];
  const entry = m.glossaryId && GLOSSARY.find((g) => g.id === m.glossaryId);
  const link = product
    ? `<a class="link-small" href="#product-${esc(product.id)}">See ${esc(product.name)}</a>`
    : entry ? `<a class="link-small" href="#glossary-${esc(entry.id)}">Read more in the glossary</a>` : '';
  return `
    <li class="chat-msg is-bot${m.redFlag ? ' is-flag' : ''}">
      ${m.redFlag ? ICONS.alert : ''}
      <div><p>${esc(m.text)}</p>${link}</div>
    </li>`;
}

export function render(ctx) {
  const context = routineContext(ctx);
  const { messages } = chatState(ctx);
  const name = ctx.store.user.name;
  const intro = context
    ? `Hi${name ? ` ${name}` : ''}! I know your ${skinTypeTitle(context.profile).toLowerCase()} routine. Ask me how to use a product, how often, what an ingredient does or what clashes.`
    : '';

  return `
    <section class="screen screen-page screen-chat">
      ${backHeader('Ask SkinMatch')}
      <h1 class="page-title" tabindex="-1" data-focus>Ask SkinMatch</h1>
      <p class="page-sub">Questions about your routine, answered from your products and our ingredient glossary.</p>
      ${context ? `
      <ol class="chat-log" id="chat-log" aria-label="Conversation">
        <li class="chat-msg is-bot"><div><p>${esc(intro)}</p></div></li>
        ${messages.map((m) => bubble(m, ctx)).join('')}
      </ol>
      <ul class="chat-chips" aria-label="Example questions">
        ${suggestions(context).map((s) => `<li><button type="button" class="chip-btn" data-ask="${esc(s)}">${esc(s)}</button></li>`).join('')}
      </ul>
      <form class="chat-form" id="chat-form">
        <label class="visually-hidden" for="chat-input">Your question</label>
        <input id="chat-input" class="field chat-input" type="text" maxlength="300" autocomplete="off" placeholder="Ask about your routine">
        <button type="submit" class="icon-btn chat-send" aria-label="Send">${ICONS.chat}</button>
      </form>` : emptyState({ text: 'Take the quiz first – then you can ask about your own routine.', action: 'Take the quiz', actionAttr: 'data-chat="quiz"' })}
      ${disclaimerNote()}
    </section>`;
}

export function mount(root, ctx) {
  root.querySelector('[data-chat="quiz"]')?.addEventListener('click', () => ctx.startQuiz());
  const form = root.querySelector('#chat-form');
  if (!form) return;
  const log = root.querySelector('#chat-log');
  const input = root.querySelector('#chat-input');
  const state = chatState(ctx);
  let busy = false;

  const append = (m) => {
    log.insertAdjacentHTML('beforeend', bubble(m, ctx));
    log.lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  async function ask(text) {
    const question = text.trim();
    if (!question || busy) return;
    busy = true;
    const user = { from: 'user', text: question };
    state.messages.push(user);
    append(user);
    log.insertAdjacentHTML('beforeend', '<li class="chat-msg is-bot is-typing" aria-label="SkinMatch is typing"><p>…</p></li>');
    const answer = await askAssistant(question, routineContext(ctx));
    log.querySelector('.is-typing')?.remove();
    const bot = { from: 'bot', ...answer };
    state.messages.push(bot);
    append(bot);
    announce(answer.text);
    busy = false;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = '';
    ask(text);
  });
  root.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => ask(b.dataset.ask)));
}
