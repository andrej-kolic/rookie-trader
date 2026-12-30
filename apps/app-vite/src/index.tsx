import React from 'react';
import ReactDOM from 'react-dom/client';
import { AppCore } from '@repo/app-core';
import './index.css';

// TODO: // remove
export const Wrapper = () => {
  return (
    <AppCore title="app-vite" href="#">
      <div>trt</div>
    </AppCore>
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
