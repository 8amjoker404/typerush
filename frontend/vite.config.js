import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET } = loadEnv(mode, '.', 'API_')
  return {
    server: { proxy: { '/api': API_PROXY_TARGET || 'http://127.0.0.1:3001' } },
    devtools: false,
    plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  }
})
