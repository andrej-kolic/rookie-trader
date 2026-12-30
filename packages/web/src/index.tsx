// First, so modules that log while loading already use the configured levels.
import './app/logging';
import React from 'react';
import { RouterProvider } from '@tanstack/react-router';
import { router } from './app/router';

import '@repo/ui/fonts';
import './styles.css';

export function WebApp(_props: {
  className?: string;
  title: string;
  children: React.ReactNode;
  href: string;
}): React.JSX.Element {
  return <RouterProvider router={router} />;
}
