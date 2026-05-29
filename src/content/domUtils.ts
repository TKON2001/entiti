export function findTextInput(): HTMLElement | null {
  const selectors = ['textarea', '[contenteditable="true"]', '[role="textbox"]'];
  for (const selector of selectors) {
    const elements = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => !el.hasAttribute('disabled'));
    const visible = elements.find((el) => el.offsetParent !== null || el.getClientRects().length > 0);
    if (visible) return visible;
  }
  return null;
}

export function setTextValue(element: HTMLElement, value: string): void {
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement) {
    element.focus();
    element.value = value;
  } else {
    element.focus();
    element.textContent = value;
  }
  element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

export function copyToClipboard(text: string): void {
  void navigator.clipboard.writeText(text);
}
