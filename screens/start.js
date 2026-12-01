/* Start – shown each time the app opens: welcome, Start and a device-only log in. */

import { esc, ICONS, openSheet, closeSheet, disclaimerNote } from '../ui.js';
import { skinTypeTitle } from '../matching.js';

export const title = () => 'Welcome';

export function render(ctx) {
  const name = ctx.store.profile ? ctx.store.user.name : '';
  return `
    <section class="screen screen-start screen-splash" aria-labelledby="splash-title">
      <div class="start-deco" aria-hidden="true">
        <span class="circle splash-circle-big"></span>
        <span class="circle splash-circle-small"></span>
      </div>
      <div class="splash-mark" aria-hidden="true">${ICONS.logo}</div>
      <div class="splash-content">
        <p class="splash-eyebrow">${name ? `Welcome back, ${esc(name)}` : 'Your skincare match'}</p>
        <h1 class="splash-title" id="splash-title" tabindex="-1" data-focus>Welcome to SkinMatch</h1>
        <p class="start-text splash-text">Log in to pick up your routine and progress, or press Start to begin.</p>
        <button type="button" class="btn btn-primary" data-splash="start">Start</button>
        <button type="button" class="btn btn-secondary" data-splash="login">Log in</button>
        <p class="fineprint">No password needed. Your profile stays on this device.</p>
        ${disclaimerNote({ className: 'fineprint' })}
      </div>
    </section>`;
}

export function mount(root, ctx) {
  root.querySelector('[data-splash="start"]').addEventListener('click', () => ctx.enterApp());
  root.querySelector('[data-splash="login"]').addEventListener('click', () => openLogin(ctx));
}

/* Profiles live in this browser only, so logging in means picking the profile saved here. */
function openLogin(ctx) {
  const profile = ctx.profile();
  const name = ctx.store.user.name;

  const body = profile ? `
    <p class="sheet-text">Choose your profile. It is saved on this device only.</p>
    <button type="button" class="account-row" data-login>
      <span class="account-avatar" aria-hidden="true">${name ? esc(name.charAt(0).toUpperCase()) : ICONS.logo}</span>
      <span class="account-text">
        <span class="account-name">${name ? esc(name) : 'Your skin profile'}</span>
        <span class="account-sub">${esc(skinTypeTitle(profile))}</span>
      </span>
      ${ICONS.chevronRight}
    </button>` : `
    <p class="sheet-text">There is no profile on this device yet. SkinMatch saves your profile on your phone only – there is no online account.</p>
    <p class="sheet-text">Press Start and take the 3-minute quiz to create one.</p>
    <div class="sheet-actions">
      <button type="button" class="btn btn-primary" data-login-start>Start</button>
    </div>`;

  openSheet({
    title: 'Log in',
    body,
    onMount(sheet) {
      sheet.querySelector('[data-login]')?.addEventListener('click', () => {
        closeSheet();
        ctx.enterApp('#home');
      });
      sheet.querySelector('[data-login-start]')?.addEventListener('click', () => {
        closeSheet();
        ctx.enterApp();
      });
    },
  });
}
