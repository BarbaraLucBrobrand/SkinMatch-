/* Quiz – the 12 questions, one per screen. */

import { QUESTIONS, computeProfile } from '../quiz.js';
import { buildRoutine, explainWithAI, buildNotes } from '../matching.js';
import { esc, ICONS, announce, disclaimerNote } from '../ui.js';

export const title = (ctx) => `Question ${ctx.session.quiz.index + 1} of ${QUESTIONS.length}`;

function isAnswered(q, answers) {
  const a = answers[q.id];
  return q.type === 'single' ? Number.isInteger(a) : Array.isArray(a) && a.length > 0;
}

function isSelected(q, i, answers) {
  const a = answers[q.id];
  return q.type === 'single' ? a === i : Array.isArray(a) && a.includes(i);
}

function markContent(q, i, answers) {
  if (q.type === 'rank') {
    const a = answers[q.id];
    const rank = Array.isArray(a) ? a.indexOf(i) : -1;
    return rank >= 0 ? String(rank + 1) : '';
  }
  return isSelected(q, i, answers) ? ICONS.check : '';
}

function answerAriaLabel(q, i, answers) {
  if (q.type !== 'rank') return null;
  const rank = (answers[q.id] || []).indexOf(i);
  return rank >= 0 ? `${q.options[i].label}, priority ${rank + 1}` : q.options[i].label;
}

export function render(ctx) {
  const session = ctx.session.quiz;
  const { answers } = session;
  const q = QUESTIONS[session.index];
  const n = session.index + 1;
  const isLast = n === QUESTIONS.length;
  const markShape = q.type === 'single' ? '' : q.type === 'rank' ? 'mark-square mark-rank' : 'mark-square';

  const options = q.options.map((opt, i) => {
    const aria = answerAriaLabel(q, i, answers);
    return `
      <button type="button" class="answer${isSelected(q, i, answers) ? ' is-selected' : ''}"
        data-answer="${i}" data-key="answer-${q.id}-${i}" aria-pressed="${isSelected(q, i, answers)}"${aria ? ` aria-label="${esc(aria)}"` : ''}>
        <span class="mark ${markShape}" aria-hidden="true">${markContent(q, i, answers)}</span>
        <span class="answer-text">${esc(opt.label)}</span>
      </button>`;
  }).join('');

  return `
    <section class="screen screen-quiz" aria-labelledby="q-text">
      <div class="quiz-top">
        <button type="button" class="icon-btn" data-quiz="back" aria-label="${session.index === 0 ? 'Leave the quiz' : 'Previous question'}">${ICONS.chevronLeft}</button>
        <p class="q-count">Question ${n} of ${QUESTIONS.length}</p>
        <span class="spacer" aria-hidden="true"></span>
      </div>
      <div class="progress" role="progressbar" aria-label="Quiz progress" aria-valuemin="0" aria-valuemax="${QUESTIONS.length}" aria-valuenow="${n}">
        <div class="progress-fill" style="width:${session.progressShown}%"></div>
      </div>
      <p class="section-label">${esc(q.section)}</p>
      <h1 class="q-text" id="q-text" tabindex="-1" data-focus>${esc(q.text)}</h1>
      ${q.hint ? `<p class="q-hint" id="q-hint">${esc(q.hint)}</p>` : ''}
      <div class="answers" role="group" aria-labelledby="q-text"${q.hint ? ' aria-describedby="q-hint"' : ''}>
        ${options}
      </div>
      <div class="quiz-bottom">
        <button type="button" class="btn btn-primary" data-quiz="next" ${isAnswered(q, answers) ? '' : 'disabled'}>${isLast ? 'See my routine' : 'Next'}</button>
        ${isLast ? disclaimerNote() : ''}
      </div>
    </section>`;
}

export function mount(root, ctx) {
  const session = ctx.session.quiz;
  const q = QUESTIONS[session.index];
  const progress = Math.round(((session.index + 1) / QUESTIONS.length) * 100);

  // Animate the bar from its previous width to the new one.
  const fill = root.querySelector('.progress-fill');
  requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${progress}%`; }));
  session.progressShown = progress;

  // Update the current question in place so focus stays on the tapped card.
  const refresh = () => {
    root.querySelectorAll('[data-answer]').forEach((btn) => {
      const i = Number(btn.dataset.answer);
      const selected = isSelected(q, i, session.answers);
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-pressed', String(selected));
      const aria = answerAriaLabel(q, i, session.answers);
      if (aria) btn.setAttribute('aria-label', aria);
      btn.querySelector('.mark').innerHTML = markContent(q, i, session.answers);
    });
    root.querySelector('[data-quiz="next"]').disabled = !isAnswered(q, session.answers);
  };

  const goNext = () => {
    clearTimeout(session.timer);
    if (!isAnswered(q, session.answers)) return;
    if (session.index < QUESTIONS.length - 1) {
      session.index += 1;
      ctx.navigate('#quiz', { replace: true });
    } else {
      finish(ctx);
    }
  };

  root.querySelector('.answers').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-answer]');
    if (!btn) return;
    const i = Number(btn.dataset.answer);
    clearTimeout(session.timer);

    if (q.type === 'single') {
      session.answers[q.id] = i;
      refresh();
      session.timer = setTimeout(goNext, 200);
      return;
    }
    let picks = Array.isArray(session.answers[q.id]) ? [...session.answers[q.id]] : [];
    if (picks.includes(i)) {
      picks = picks.filter((x) => x !== i);
    } else if (q.type === 'rank') {
      if (picks.length >= q.max) {
        announce(`You can pick up to ${q.max}. Tap a selected answer to remove it.`);
        return;
      }
      picks.push(i);
    } else if (q.options[i].exclusive) {
      picks = [i];
    } else {
      picks = picks.filter((x) => !q.options[x].exclusive);
      picks.push(i);
    }
    session.answers[q.id] = picks;
    refresh();
  });

  root.querySelector('[data-quiz="next"]').addEventListener('click', goNext);
  root.querySelector('[data-quiz="back"]').addEventListener('click', () => {
    clearTimeout(session.timer);
    if (session.index === 0) {
      ctx.back(ctx.store.profile ? '#home' : '#welcome');
      return;
    }
    session.index -= 1;
    ctx.navigate('#quiz', { replace: true });
  });
}

function finish(ctx) {
  const answers = JSON.parse(JSON.stringify(ctx.session.quiz.answers));
  const profile = computeProfile(answers);
  const routine = buildRoutine(ctx.products, profile);
  const { summary, reasons } = explainWithAI(profile, routine);
  const notes = buildNotes(profile, routine);
  ctx.session.result = { answers, profile, routine, summary, reasons, notes, sent: false, saved: false };
  ctx.session.chat = null; // a new routine starts a new conversation
  ctx.navigate('#result', { replace: true });
}
