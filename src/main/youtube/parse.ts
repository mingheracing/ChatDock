/** Piccole funzioni condivise per leggere le risposte di YouTube. */

export function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function readString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

/**
 * Estrae il primo oggetto JSON che segue uno dei marcatori indicati.
 * Serve per leggere `ytInitialData` e `ytInitialPlayerResponse` dalla pagina.
 */
export function extractJsonAfter(html: string, markers: string[]): unknown {
  for (const marker of markers) {
    const index = html.indexOf(marker)
    if (index === -1) {
      continue
    }
    const start = html.indexOf('{', index + marker.length)
    if (start === -1) {
      continue
    }

    let depth = 0
    let inString = false
    let escaped = false

    for (let i = start; i < html.length; i += 1) {
      const character = html[i]
      if (inString) {
        if (escaped) {
          escaped = false
        } else if (character === '\\') {
          escaped = true
        } else if (character === '"') {
          inString = false
        }
      } else if (character === '"') {
        inString = true
      } else if (character === '{') {
        depth += 1
      } else if (character === '}') {
        depth -= 1
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(start, i + 1)) as unknown
          } catch {
            break
          }
        }
      }
    }
  }

  return null
}

/**
 * Cerca la prima proprietà con il nome indicato in un oggetto JSON, senza
 * scorrere l'intero documento più del necessario.
 */
export function findFirstKey(value: unknown, key: string, budget = 200000): unknown {
  let remaining = budget
  const stack: unknown[] = [value]

  while (stack.length > 0 && remaining > 0) {
    remaining -= 1
    const node = stack.pop()

    if (Array.isArray(node)) {
      for (const item of node) {
        stack.push(item)
      }
      continue
    }

    const record = asRecord(node)
    if (!record) {
      continue
    }
    if (key in record) {
      return record[key]
    }
    for (const child of Object.values(record)) {
      stack.push(child)
    }
  }

  return null
}
