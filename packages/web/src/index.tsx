// First, so modules that log while loading already use the configured levels.
import './app/logging';
import React from 'react';
import { getLogger } from '@repo/commons';
import { RouterProvider } from '@tanstack/react-router';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { router } from './app/router';
import { getEnvironmentVariables } from './config/environment';

import '@repo/ui/fonts';
import './styles.css';
import './app/env-guards';

const { BUILD_ENVIRONMENT, BUNDLER, APP_REACT_VERSION } =
  getEnvironmentVariables();

getLogger('web:app').info('starting', {
  version: APP_REACT_VERSION,
  environment: BUILD_ENVIRONMENT,
  bundler: BUNDLER,
});

export function WebApp(_props: {
  className?: string;
  title: string;
  children: React.ReactNode;
  href: string;
}): React.JSX.Element {
  return (
    <AppErrorBoundary>
      <RouterProvider router={router} />
    </AppErrorBoundary>
  );
}
