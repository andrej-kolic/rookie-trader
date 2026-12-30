import React from 'react';
import ReactDOM from 'react-dom/client';
import { WebApp } from '@repo/web';
import './index.css';
// import './index.html';

const root = document.getElementById('root');

if (!root) {
  throw new Error('no root element');
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <WebApp title="app-esbuild" href="#">
      <div>trt</div>
    </WebApp>
  </React.StrictMode>,
);
