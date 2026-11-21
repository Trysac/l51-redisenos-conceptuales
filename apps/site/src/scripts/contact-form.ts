/**
 * Forms of the "after" sites never post to a server (sheet §8): they build a message and open
 * WhatsApp (wa.me/?text=, demo: the visitor picks the contact) or a mailto: link.
 */
import { buildMessage } from '../lib/message.ts';

document.querySelectorAll<HTMLFormElement>('form[data-channel]').forEach((form) => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const fields = Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('[name]'),
    ).map(
      (el) =>
        [form.querySelector(`label[for="${el.id}"]`)?.textContent.trim() ?? el.name, el.value] as [
          string,
          string,
        ],
    );
    const text = buildMessage(form.dataset.intro ?? '', fields);
    const url =
      form.dataset.channel === 'mailto'
        ? `mailto:${form.dataset.email ?? ''}?subject=${encodeURIComponent(form.dataset.subject ?? '')}&body=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;
    const out = form.querySelector('[data-preview]');
    if (out) out.textContent = text;
    location.assign(url);
  });
});
