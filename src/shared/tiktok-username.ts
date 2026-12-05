/**
 * Normalizza lo username TikTok scritto dall'utente.
 *
 * Accetta:
 * - lo username con o senza chiocciola: `@iltuocanale`, `iltuocanale`;
 * - un indirizzo completo: `https://www.tiktok.com/@iltuocanale`,
 *   `https://www.tiktok.com/@iltuocanale/live`, `https://m.tiktok.com/@iltuocanale`.
 *
 * Restituisce lo username senza chiocciola. Restituisce una stringa vuota se
 * il testo non è valido (per esempio un collegamento a un video o a un link
 * breve che non contiene lo username).
 */
export function normalizeTikTokUsername(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }

  let text = value.trim()
  if (text === '') {
    return ''
  }

  const lower = text.toLowerCase()
  // I link brevi (vm.tiktok.com, tiktok.com/t/...) non contengono lo username.
  if (
    lower.includes('vm.tiktok.com') ||
    lower.includes('tiktok.com/t/') ||
    lower.includes('/video/') ||
    lower.includes('/photo/')
  ) {
    return ''
  }

  text = text.replace(/^https?:\/\//i, '')
  text = text.replace(/^www\./i, '')
  text = text.replace(/^m\./i, '')
  text = text.replace(/^tiktok\.com\//i, '')
  text = text.split(/[?#]/)[0] ?? ''
  text = text.replace(/\/+$/, '')
  text = text.replace(/^@/, '')
  text = text.split('/')[0] ?? ''
  text = text.trim()

  return /^[A-Za-z0-9._]{1,30}$/.test(text) ? text : ''
}

/** Username TikTok con la chiocciola, per l'interfaccia. */
export function tiktokUsernameLabel(username: string): string {
  return username ? `@${username}` : ''
}
