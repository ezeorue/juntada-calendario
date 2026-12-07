import { copyFile, access } from 'node:fs/promises'
import { constants } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const indexFile = path.join(root, 'dist', 'index.html')
const notFoundFile = path.join(root, 'dist', '404.html')

try {
  await access(indexFile, constants.F_OK)
} catch {
  console.error('[404] No se encontró dist/index.html. Ejecutá el build de Vite primero.')
  process.exit(1)
}

await copyFile(indexFile, notFoundFile)
console.log('[404] Fallback de SPA creado en dist/404.html')
