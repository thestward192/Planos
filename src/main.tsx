import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './estilos.css';
import { App } from './ui/App';
import { aplicarTema, temaGuardado } from './ui/tema';

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('Falta el elemento #raiz en index.html');

aplicarTema(temaGuardado());

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
