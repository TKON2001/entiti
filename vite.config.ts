import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { copyFile } from 'node:fs/promises';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-extension-manifest',
      writeBundle: async () => {
        await copyFile(resolve(__dirname, 'manifest.json'), resolve(__dirname, 'dist/manifest.json'));
      }
    }
  ],
  build: {
    emptyOutDir: true,
    outDir: 'dist',
    rollupOptions: {
      input: {
        sidepanel: resolve(__dirname, 'sidepanel.html'),
        popup: resolve(__dirname, 'popup.html'),
        background: resolve(__dirname, 'src/background/background.ts'),
        chatgptContent: resolve(__dirname, 'src/content/chatgptContent.ts'),
        flowContent: resolve(__dirname, 'src/content/flowContent.ts')
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]'
      }
    }
  }
});
