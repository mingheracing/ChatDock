/**
 * Normalizza il nome di un canale Twitch scritto dall'utente.
 *
 * Accetta anche un indirizzo completo (per esempio
 * `https://www.twitch.tv/iltuocanale`) e restituisce solo il nome del canale
 * in minuscolo. Restituisce una stringa vuota se il testo non è valido.
 */
export function normalizeTwitchChannel(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }

  let text = value.trim().toLowerCase()
  if (text === '') {
    return ''
  }

  text = text.replace(/^https?:\/\//, '')
  text = text.replace(/^www\./, '')
  text = text.replace(/^twitch\.tv\//, '')
  text = text.replace(/^@/, '').replace(/^#/, '')
  text = text.split(/[/?#]/)[0] ?? ''
  text = text.trim()

  return /^[a-z0-9_]{1,25}$/.test(text) ? text : ''
}
