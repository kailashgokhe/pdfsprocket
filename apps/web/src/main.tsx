import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App.tsx';
import type { ToolSummary } from './api.ts';
import './styles.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element missing');

function readInitialTools(): ToolSummary[] {
  const el = document.getElementById('pdfsprocket-tools');
  if (!el || !el.textContent) return [];
  try {
    const parsed = JSON.parse(el.textContent) as ToolSummary[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const initialTools = readInitialTools();

const tree = (
  <StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App initialTools={initialTools} />
    </BrowserRouter>
  </StrictMode>
);

if (container.hasChildNodes()) {
  hydrateRoot(container, tree);
} else {
  createRoot(container).render(tree);
}
