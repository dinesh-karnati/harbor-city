// Start / pause screen, context prompt, speed and frame rate.
import './hud.css';

const CONTROLS = [
  ['W A S D', 'Move or drive'],
  ['Shift', 'Sprint'],
  ['Space', 'Jump / brake'],
  ['Mouse', 'Look (or click and drag)'],
  ['E', 'Get in or out of a car'],
  ['Esc', 'Pause'],
];

export function createHud({ onPlay }) {
  const el = (tag, className, text = '') => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  };
  const menu = el('div', 'menu');
  const list = el('dl', '');
  for (const [key, action] of CONTROLS) list.append(el('dt', '', key), el('dd', '', action));
  const play = el('button', '', 'Play');
  menu.append(el('h1', '', 'Harbor City'), list, play);

  const prompt = el('div', 'prompt');
  const status = el('div', 'status');
  const fps = el('div', 'fps');
  document.body.append(prompt, status, fps, menu);

  let open = true;
  let frames = 0;
  let since = performance.now();
  let notice = '';
  let noticeUntil = 0;

  const show = (value) => {
    open = value;
    menu.hidden = !value;
    if (value) play.textContent = 'Resume';
  };
  play.addEventListener('click', () => {
    play.blur();
    show(false);
    onPlay();
  });
  addEventListener('keydown', (e) => { if (e.code === 'Escape') show(true); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) show(true); });

  return {
    get paused() { return open; },
    flash(text) {
      notice = text;
      noticeUntil = performance.now() + 1500;
    },
    update({ driving, speed, canEnter }) {
      const now = performance.now();
      const text = now < noticeUntil ? notice : driving ? 'E: get out' : canEnter ? 'E: drive' : '';
      if (prompt.textContent !== text) prompt.textContent = text;
      prompt.hidden = !text;
      status.textContent = driving ? `${Math.round(Math.abs(speed) * 3.6)} km/h` : 'On foot';
      frames += 1;
      if (now - since >= 500) {
        fps.textContent = `${Math.round((frames * 1000) / (now - since))} FPS`;
        frames = 0;
        since = now;
      }
    },
  };
}
