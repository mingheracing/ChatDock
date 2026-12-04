import { app, safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export interface TwitchToken {
  accessToken: string
  refreshToken: string
  /** Momento di scadenza in millisecondi epoch. */
  expiresAt: number
  login: string | null
  userId: string | null
  scopes: string[]
}

/**
 * Salva il token Twitch cifrato con DPAPI tramite safeStorage.
 * Il token non viene mai scritto in config.json né nei log.
 */
export class TwitchTokenStore {
  private readonly filePath: string

  constructor() {
    this.filePath = join(app.getPath('userData'), 'twitch-token.bin')
  }

  load(): TwitchToken | null {
    try {
      if (!existsSync(this.filePath) || !safeStorage.isEncryptionAvailable()) {
        return null
      }
      const decrypted = safeStorage.decryptString(readFileSync(this.filePath))
      const parsed = JSON.parse(decrypted) as Partial<TwitchToken>
      if (typeof parsed.accessToken !== 'string' || parsed.accessToken.length === 0) {
        return null
      }
      if (typeof parsed.refreshToken !== 'string' || parsed.refreshToken.length === 0) {
        return null
      }
      if (typeof parsed.expiresAt !== 'number' || !Number.isFinite(parsed.expiresAt)) {
        return null
      }
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        expiresAt: parsed.expiresAt,
        login: typeof parsed.login === 'string' ? parsed.login : null,
        userId: typeof parsed.userId === 'string' ? parsed.userId : null,
        scopes: Array.isArray(parsed.scopes)
          ? parsed.scopes.filter((scope): scope is string => typeof scope === 'string')
          : []
      }
    } catch (error) {
      console.error('Impossibile leggere il token Twitch salvato.', error)
      return null
    }
  }

  save(token: TwitchToken): void {
    try {
      if (!safeStorage.isEncryptionAvailable()) {
        console.warn('Cifratura di Windows non disponibile: il token Twitch resterà solo in memoria.')
        return
      }
      mkdirSync(dirname(this.filePath), { recursive: true })
      const temporaryPath = `${this.filePath}.tmp`
      writeFileSync(temporaryPath, safeStorage.encryptString(JSON.stringify(token)))
      renameSync(temporaryPath, this.filePath)
    } catch (error) {
      console.error('Impossibile salvare il token Twitch.', error)
    }
  }

  clear(): void {
    try {
      if (existsSync(this.filePath)) {
        unlinkSync(this.filePath)
      }
    } catch (error) {
      console.error('Impossibile eliminare il token Twitch salvato.', error)
    }
  }
}
