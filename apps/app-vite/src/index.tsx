import React from 'react';
import ReactDOM from 'react-dom/client';
import { WebApp } from '@repo/web';
import './index.css';

// TODO: // remove
export const Wrapper = () => {
  return (
    <WebApp title="app-vite" href="#">
      <div>trt</div>
    </WebApp>
  );
};

const root = document.getElementById('root');

if (!root) {
  throw new Error('no root element');
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Wrapper />
  </React.StrictMode>,
);
