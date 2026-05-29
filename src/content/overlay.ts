interface OverlayAction {
  label: string;
  onClick: () => void;
}

export function showEntitiOverlay(message: string, actions: OverlayAction[] = []): void {
  document.getElementById('entiti-overlay')?.remove();
  const root = document.createElement('div');
  root.id = 'entiti-overlay';
  root.style.cssText = [
    'position:fixed',
    'right:16px',
    'bottom:16px',
    'z-index:2147483647',
    'width:min(360px,calc(100vw - 32px))',
    'background:#0D0D0D',
    'color:rgba(255,255,255,.92)',
    'border:1px solid rgba(255,255,255,.14)',
    'border-radius:8px',
    'box-shadow:0 16px 48px rgba(0,0,0,.45)',
    'font:13px/1.45 ui-sans-serif,system-ui,sans-serif',
    'padding:12px'
  ].join(';');

  const title = document.createElement('div');
  title.textContent = 'Entiti OnePrompt';
  title.style.cssText = 'font-weight:700;margin-bottom:6px;color:#B8FF2C';
  const body = document.createElement('div');
  body.textContent = message;
  body.style.cssText = 'white-space:pre-wrap';
  const footer = document.createElement('div');
  footer.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px';

  for (const action of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.style.cssText = 'background:#151515;color:white;border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:6px 9px;cursor:pointer';
    button.onclick = action.onClick;
    footer.appendChild(button);
  }

  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.style.cssText = 'background:#B8FF2C;color:#050505;border:0;border-radius:6px;padding:6px 9px;cursor:pointer;font-weight:700';
  close.onclick = () => root.remove();
  footer.appendChild(close);

  root.append(title, body, footer);
  document.body.appendChild(root);
}
