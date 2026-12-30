/** Root route: the header and the sign-in dialog, around every page. */

import { useState } from 'react';
import { createRootRoute, Outlet } from '@tanstack/react-router';
import { Header } from '../components/Header';
import { LoginContainer } from '../components/LoginContainer';
import { NotFound } from '../components/NotFound';
import { useAuth } from '../hooks/use-auth';

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
});

function RootLayout() {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  return (
    // As tall as the window on desktop, a scrolling stack on phones
    <div className="grid h-screen grid-cols-1 grid-rows-[auto_1fr] gap-4 overflow-hidden p-4 max-md:flex max-md:h-auto max-md:min-h-screen max-md:flex-col max-md:overflow-visible">
      <Header
        title="Rookie"
        isAuthenticated={isAuthenticated}
        isLoading={isLoading}
        onLogout={() => void logout()}
        onLoginClick={() => {
          setIsLoginOpen(true);
        }}
      />

      <LoginContainer
        isOpen={isLoginOpen}
        onClose={() => {
          setIsLoginOpen(false);
        }}
      />

      <Outlet />
    </div>
  );
}
