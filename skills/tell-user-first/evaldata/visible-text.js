// Run once in the Chromium DevTools console before an idle Chat submission.
(() => {
  globalThis.stopVisibleTextProbe?.();
  const form = document.querySelector('#chat-form');
  const transcript = document.querySelector('#transcript');
  const send = document.querySelector('#chat-send');
  if (!form || !transcript || !send || document.hidden) {
    throw new Error('Open visible NED Chat before arming the probe.');
  }

  let frame;
  let timer;
  let firstTextMs;
  function stop() {
    form.removeEventListener('submit', start, true);
    document.removeEventListener('visibilitychange', rejectHidden);
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    delete globalThis.stopVisibleTextProbe;
  }

  function visibleProse(article) {
    const candidates = article.querySelectorAll(
      'p.message-content, .message-content > .markdown-content, .message-content > p',
    );
    const clip = transcript.getBoundingClientRect();
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const right = left + (viewport?.width ?? innerWidth);
    const bottom = top + (viewport?.height ?? innerHeight);
    return [...candidates].some(content => {
      if (!content.checkVisibility({checkOpacity: true, checkVisibilityCSS: true})
        || !content.innerText.trim()) return false;
      const box = content.getBoundingClientRect();
      return Math.min(box.right, clip.right, right) > Math.max(box.left, clip.left, left)
        && Math.min(box.bottom, clip.bottom, bottom) > Math.max(box.top, clip.top, top);
    });
  }

  function rejectHidden() {
    if (!document.hidden) return;
    console.log({outcome: 'tab hidden', firstTextMs});
    stop();
  }

  function start(event) {
    if (send.disabled || send.dataset.state !== 'send') return;
    form.removeEventListener('submit', start, true);
    const submittedAt = event.timeStamp;
    const prior = new Set(transcript.querySelectorAll('.assistant-message'));
    const priorIds = new Set([...prior].map(article => article.dataset.messageId).filter(Boolean));
    document.addEventListener('visibilitychange', rejectHidden);
    timer = setTimeout(() => {
      console.log({outcome: 'timeout', firstTextMs});
      stop();
    }, 610000);
    function sample() {
      const elapsedMs = Math.round(performance.now() - submittedAt);
      const article = [...transcript.querySelectorAll(
        '.assistant-message[data-state="streaming"], .assistant-message[data-state="completed"], .assistant-message[data-message-id]',
      )].find(node => !prior.has(node) && !priorIds.has(node.dataset.messageId) && visibleProse(node));
      if (article) {
        firstTextMs ??= elapsedMs;
        if (article.dataset.state === 'completed' || article.dataset.messageId) {
          console.log({outcome: 'completed', firstTextMs, finalTextMs: elapsedMs});
          stop();
          return;
        }
      }
      frame = requestAnimationFrame(sample);
    }
    frame = requestAnimationFrame(sample);
  }

  globalThis.stopVisibleTextProbe = stop;
  form.addEventListener('submit', start, true);
  console.log('Armed for the next idle Chat submission.');
})();
