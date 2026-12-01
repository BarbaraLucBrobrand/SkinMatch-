/* Settings – reminders, notifications, dark mode, currency, export, reset and the disclaimer. */

import { esc, ICONS, backHeader, copyText, confirmSheet, toast, disclaimerFull } from '../ui.js';
import { clearStore, clearPhotos, defaultStore, isStorageAvailable } from '../storage.js';

export const title = () => 'Settings';
export const backFallback = () => '#profile';

export function render(ctx) {
  const s = ctx.store.settings;
  const support = 'Notification' in window;
  const permission = support ? Notification.permission : 'unsupported';
  return `
    <section class="screen screen-page">
      ${backHeader('Settings')}
      <h1 class="page-title" tabindex="-1" data-focus>Settings</h1>

      <h2 class="section-title">Reminders</h2>
      <div class="card">
        <div class="set-row">
          <label for="am-time">${ICONS.sun}<span>Morning routine</span></label>
          <input class="field field-time" type="time" id="am-time" value="${esc(s.amReminder)}">
        </div>
        <div class="set-row">
          <label for="pm-time">${ICONS.moon}<span>Evening routine</span></label>
          <input class="field field-time" type="time" id="pm-time" value="${esc(s.pmReminder)}">
        </div>
        <div class="set-row">
          <span id="notif-label">${ICONS.bell}<span>Notifications</span></span>
          <button type="button" class="switch" role="switch" aria-checked="${s.notifications && permission === 'granted'}" aria-labelledby="notif-label" data-set="notif" data-key="set-notif" ${support ? '' : 'disabled'}><span></span></button>
        </div>
        <p class="hint">${!support ? 'This browser does not support notifications. Home still shows a reminder banner at your times.'
          : permission === 'denied' ? 'Notifications are blocked in your browser settings. Home still shows a reminder banner at your times.'
          : 'Reminders work best when SkinMatch is installed on your home screen and open in the background. Home also shows a banner at your times.'}</p>
      </div>

      <h2 class="section-title">Display</h2>
      <div class="card">
        <div class="set-row">
          <span id="dark-label">${ICONS.moon}<span>Dark mode</span></span>
          <button type="button" class="switch" role="switch" aria-checked="${s.darkMode}" aria-labelledby="dark-label" data-set="dark" data-key="set-dark"><span></span></button>
        </div>
        <div class="set-row">
          <span>${ICONS.bag}<span>Currency</span></span>
          <span class="set-value">PLN</span>
        </div>
      </div>

      <h2 class="section-title">Your data</h2>
      <div class="card">
        <p class="card-text">Everything is saved on this device only${isStorageAvailable() ? '' : ' – but your browser is blocking storage, so changes will be lost when you close the page'}. Photos never leave your phone.</p>
        <button type="button" class="btn btn-secondary btn-compact" data-set="export">${ICONS.download}<span>Export my data</span></button>
        <button type="button" class="btn btn-secondary btn-compact btn-danger" data-set="reset">${ICONS.trash}<span>Reset everything</span></button>
      </div>

      <h2 class="section-title">Disclaimer</h2>
      <div class="card">${disclaimerFull('card-text')}</div>
    </section>`;
}

export function mount(root, ctx) {
  const s = ctx.store.settings;
  root.querySelector('#am-time').addEventListener('change', (e) => { s.amReminder = e.target.value || '08:00'; ctx.save(); toast('Morning reminder saved'); });
  root.querySelector('#pm-time').addEventListener('change', (e) => { s.pmReminder = e.target.value || '21:30'; ctx.save(); toast('Evening reminder saved'); });

  root.querySelector('[data-set="dark"]').addEventListener('click', () => {
    s.darkMode = !s.darkMode;
    ctx.save();
    ctx.applyTheme();
    ctx.rerender();
  });

  root.querySelector('[data-set="notif"]').addEventListener('click', async () => {
    if (s.notifications && Notification.permission === 'granted') {
      s.notifications = false;
    } else {
      let permission = Notification.permission;
      try {
        if (permission === 'default') permission = await Notification.requestPermission();
      } catch { permission = 'denied'; }
      s.notifications = permission === 'granted';
      if (!s.notifications) toast('Notifications are off – the Home banner still reminds you');
    }
    ctx.save();
    ctx.rerender();
  });

  root.querySelector('[data-set="export"]').addEventListener('click', async () => {
    const ok = await copyText(JSON.stringify(ctx.store, null, 2));
    toast(ok ? 'Your data was copied to the clipboard as JSON' : 'Copying failed – please try again');
  });

  root.querySelector('[data-set="reset"]').addEventListener('click', async () => {
    const ok = await confirmSheet({
      title: 'Reset everything?',
      text: 'This deletes your profile, routine, check-ins, photos and lists from this device. It cannot be undone.',
      confirm: 'Delete everything',
      cancel: 'Cancel',
    });
    if (!ok) return;
    clearStore();
    await clearPhotos();
    ctx.store = defaultStore();
    ctx.resetSession();
    ctx.applyTheme();
    toast('Everything was reset');
    ctx.navigate('#welcome', { replace: true });
  });
}
