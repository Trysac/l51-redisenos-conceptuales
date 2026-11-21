/** Message text for the "after" sites' WhatsApp/mailto forms (pure). */
export function buildMessage(intro: string, fields: readonly [string, string][]): string {
  const clean = (s: string) =>
    s
      // eslint-disable-next-line no-control-regex -- stripping control characters is the purpose
      .replace(/[\u0000-\u001f\u007f]+/g, ' ')
      .trim()
      .slice(0, 400);
  return [intro, ...fields.filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${clean(v)}`)].join(
    '\n',
  );
}
