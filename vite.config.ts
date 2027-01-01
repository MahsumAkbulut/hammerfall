import { defineConfig } from 'vite'

export default defineConfig(({ command, isPreview, mode }) => ({
  plugins: mode === 'youtube' ? [{
    name: 'playables-sdk',
    transformIndexHtml(html) {
      return html.replace('<head>', '<head>\n    <script src="https://www.youtube.com/game_api/v1"></script>')
    },
  }] : [],
  base: mode === 'youtube' ? './' : command === 'build' || isPreview ? '/hammerfall/' : '/',
  build: {
    outDir: mode === 'youtube' ? 'dist-youtube' : 'dist',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'geometry', test: /three[\\/]build[\\/]three\.core\.js/ },
            { name: 'webgl', test: /three[\\/]build[\\/]three\.module\.js/ },
          ],
        },
      },
    },
  },
}))
