import { app } from 'electron'
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync
} from 'node:fs'
import { join } from 'node:path'

/**
 * Log locale di ChatDock: resta sul PC dell'utente, in
 * `%APPDATA%\ChatDock\logs\chatdock.log`, e non viene mai inviato da nessuna
 * parte. Ruota a 1 MB (tiene un solo file precedente). Tutto ciò che viene
 * scritto passa da `sanitizeLogText`, che nasconde eventuali chiavi o token.
 */
const MAX_LOG_BYTES = 1024 * 1024
const MAX_LOG_LINE = 4000

let logFile: string | null = null
let consoleHooked = false

/** Nasconde chiavi, token e cookie se per errore finiscono in un messaggio. */
export function sanitizeLogText(text: string): string {
  return text
    .replace(
      /\b(authorization|access_token|token|key|auth|cookie|signature|sig)=([^\s&;,"']+)/gi,
      '$1=[omesso]'
    )
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1[omesso]')
    .replace(/(Cookie:\s*)[^\r\n]+/gi, '$1[omesso]')
}

function formatArgument(argument: unknown): string {
  if (typeof argument === 'string') {
    return argument
  }
  if (argument instanceof Error) {
    return argument.stack ?? argument.message
  }
  try {
    return JSON.stringify(argument) ?? String(argument)
  } catch {
    return String(argument)
  }
}

function writeLog(level: string, args: unknown[]): void {
  if (!logFile) {
    return
  }
  const text = sanitizeLogText(args.map(formatArgument).join(' '))
    .replace(/\r?\n/g, ' | ')
    .slice(0, MAX_LOG_LINE)
  const line = `[${new Date().toISOString()}] [${level}] ${text}\n`
  try {
    appendFileSync(logFile, line, 'utf8')
  } catch {
    // Se il disco non permette di scrivere, l'app deve continuare a funzionare.
  }
}

/**
 * Prepara il file di log e collega console.log/warn/error al file. Va chiamata
 * una sola volta, appena possibile dopo aver deciso la cartella dati.
 */
export function initLogging(): string | null {
  try {
    const directory = join(app.getPath('userData'), 'logs')
    mkdirSync(directory, { recursive: true })
    const file = join(directory, 'chatdock.log')
    if (existsSync(file) && statSync(file).size > MAX_LOG_BYTES) {
      const old = join(directory, 'chatdock-old.log')
      rmSync(old, { force: true })
      renameSync(file, old)
    }
    logFile = file
    appendFileSync(
      file,
      `\n--- Avvio ${app.getName()} ${app.getVersion()} (${new Date().toISOString()}) ---\n`,
      'utf8'
    )
  } catch {
    logFile = null
    return null
  }

  if (!consoleHooked) {
    consoleHooked = true
    const levels = ['log', 'warn', 'error'] as const
    for (const level of levels) {
      const original = console[level].bind(console)
      console[level] = (...args: unknown[]): void => {
        original(...args)
        writeLog(level.toUpperCase(), args)
      }
    }
  }
  return logFile
}

export function getLogFilePath(): string | null {
  return logFile
}

export function getLogSize(): number {
  if (!logFile) {
    return 0
  }
  try {
    return statSync(logFile).size
  } catch {
    return 0
  }
}

/** Ultime righe del log, già ripulite, per il pulsante «Copia diagnostica». */
export function readLogTail(maxLines = 80): string[] {
  if (!logFile) {
    return []
  }
  try {
    const text = readFileSync(logFile, 'utf8')
    const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '')
    return lines.slice(-maxLines)
  } catch {
    return []
  }
}
