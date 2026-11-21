/**
 * <before-after> Web Component (sheet §3): the "after" image is revealed over the "before" one by a
 * handle with role="slider", operable with the keyboard (arrows ±5, PageUp/PageDown ±25,
 * Home/End) and the pointer. The value is announced through aria-valuenow/aria-valuetext.
 */
import { clampPosition, nextPosition } from '../lib/slider.ts';

class BeforeAfter extends HTMLElement {
  private pos = 50;
  private handle: HTMLButtonElement | null = null;

  connectedCallback(): void {
    this.handle = this.querySelector<HTMLButtonElement>('.ba-handle');
    if (!this.handle) return;
    this.set(Number(this.getAttribute('value') ?? 50));
    this.handle.addEventListener('keydown', (e) => {
      const next = nextPosition(this.pos, e.key);
      if (next !== null) {
        e.preventDefault();
        this.set(next);
      }
    });
    const move = (clientX: number) => {
      const r = this.getBoundingClientRect();
      this.set(((clientX - r.left) / r.width) * 100);
    };
    this.handle.addEventListener('pointerdown', (e) => {
      this.handle?.setPointerCapture(e.pointerId);
      move(e.clientX);
    });
    this.handle.addEventListener('pointermove', (e) => {
      if (this.handle?.hasPointerCapture(e.pointerId)) move(e.clientX);
    });
  }

  private set(v: number): void {
    this.pos = clampPosition(v);
    this.style.setProperty('--pos', `${String(this.pos)}%`);
    if (!this.handle) return;
    this.handle.setAttribute('aria-valuenow', String(this.pos));
    const before = this.dataset.labelBefore ?? 'before';
    const after = this.dataset.labelAfter ?? 'after';
    this.handle.setAttribute(
      'aria-valuetext',
      `${String(this.pos)}% ${before}, ${String(100 - this.pos)}% ${after}`,
    );
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('before-after'))
  customElements.define('before-after', BeforeAfter);
