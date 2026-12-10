import { defineConfig } from 'vite'
import { cpSync, existsSync } from 'node:fs'

export default defineConfig({
  plugins: [{
    name: 'publish-demo-screenshots',
    closeBundle() {
      if (existsSync('docs/screenshots')) cpSync('docs/screenshots', 'dist/demo', { recursive: true })
    }
  }]
})
