// En local (localhost), garde '' pour utiliser proxy.config.json vers http://localhost:3000.
// En ligne (GitHub Pages / Vercel), remplacez l'URL ci-dessous par votre URL Render.
export const API_BASE_URL =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? ''
    : 'https://VOTRE-BACKEND.onrender.com';
