import { app } from 'electron'
import { join } from 'node:path'

export function resourcePath(fileName: string): string {
  return app.isPackaged
    ? join(process.resourcesPath, fileName)
    : join(__dirname, '../../resources', fileName)
}
