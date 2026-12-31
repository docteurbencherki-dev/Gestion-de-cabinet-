import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'lucide-react',
      'motion/react',
      'qrcode.react',
      'socket.io-client',
      'firebase/app',
      'firebase/firestore',
      'html2canvas',
      'jspdf',
      'jsqr',
      '@fullcalendar/react',
      '@fullcalendar/daygrid',
      '@fullcalendar/timegrid',
      '@fullcalendar/list',
      '@fullcalendar/interaction',
      '@fullcalendar/core/locales/fr',
      '@fullcalendar/core/locales/ar',
    ],
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
  },
});
