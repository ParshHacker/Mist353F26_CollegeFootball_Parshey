import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The UI runs on localhost:5173 and calls the FastAPI server on localhost:8000 directly
// (see src/api/client.js). main_apis.py allows that with CORS, so no proxy is needed here.
// strictPort: fail instead of moving to another port, because CORS only allows 5173.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
});
