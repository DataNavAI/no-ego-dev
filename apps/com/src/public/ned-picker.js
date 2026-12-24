export async function mountNedPicker(document) {
  const triggers = ['ned-switch', 'model-ned-switch'].map(id => document.getElementById(id)).filter(Boolean);
  const dialog = document.getElementById('ned-picker');
  const frame = document.getElementById('ned-picker-frame');
  if (!triggers.length || !dialog || !frame) return;

  let picker, name;
  try {
    const response = await globalThis.fetch('/__ned/navigation', {redirect: 'error', signal: AbortSignal.timeout(5000)});
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return;
    const data = await response.json();
    picker = new URL(data.picker);
    name = typeof data.name === 'string' ? data.name.trim().slice(0, 80) : '';
    if (picker.pathname !== '/switch-ned' || picker.username || picker.password ||
        !['https:', 'http:'].includes(picker.protocol)) return;
  } catch {
    return;
  }

  document.getElementById('ned-manage').href = new URL('/?manage=1', picker).href;
  if (name) document.getElementById('ned-switch')?.closest('.brand')?.classList.add('named-ned');
  let opener;
  for (const trigger of triggers) {
    if (name) {
      trigger.textContent = name + ' ▾';
      trigger.setAttribute('aria-label', 'Switch NED. Current NED: ' + name);
      trigger.title = name;
    }
    trigger.hidden = false;
    trigger.addEventListener('click', () => {
      const draft = document.getElementById('chat-message');
      if (draft?.value.trim() && !globalThis.confirm('Switch NED and leave your unsent message?')) return;
      opener = trigger;
      frame.src = picker.href;
      dialog.showModal();
    });
  }
  dialog.addEventListener('keydown', event => {
    // The picker owns focus while it is layered over model setup.
    if (event.key === 'Tab') event.stopPropagation();
  });
  dialog.addEventListener('close', () => {
    frame.removeAttribute('src');
    opener?.focus();
  });
  document.addEventListener('ned-auth-lost', () => {
    if (dialog.open) dialog.close();
  });
  globalThis.addEventListener('message', event => {
    if (!dialog.open || event.origin !== picker.origin || event.source !== frame.contentWindow) return;
    if (event.data?.type === 'ned-picker-close') {
      dialog.close();
      return;
    }
    if (event.data?.type !== 'ned-picker-selected' || typeof event.data.url !== 'string') return;
    let target;
    try { target = new URL(event.data.url); } catch { return; }
    const here = globalThis.location;
    const namespace = here.hostname.slice(here.hostname.indexOf('.'));
    if (target.protocol !== here.protocol || target.port !== here.port || !namespace.startsWith('.') ||
        !target.hostname.endsWith(namespace) || target.pathname !== '/connect' ||
        !target.searchParams.get('ticket') || target.username || target.password) return;
    globalThis.location.assign(target.href);
  });
}
