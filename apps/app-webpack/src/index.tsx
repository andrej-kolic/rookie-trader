import { createRoot } from 'react-dom/client';
import { WebApp } from '@repo/web';
import './index.css';

const rootNode = document.getElementById('app');

if (!rootNode) {
  throw new Error('no root element');
}

createRoot(rootNode).render(
  <WebApp href="#" title="app-webpack">
    Content!
  </WebApp>,
);
