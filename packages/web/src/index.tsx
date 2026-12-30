// First, so modules that log while loading already use the configured levels.
import './app/logging';
import React, { useState } from 'react';
import { useAuth } from './hooks/use-auth';
import { useRoute } from './hooks/use-route';
import * as authService from './services/auth-service';

import '@repo/ui/fonts';
import './styles.css';
import { appLayout } from './app.styles';
import { Header } from './components/Header';
import { LoginContainer } from './containers/LoginContainer';
import { HistoryPage } from './pages/HistoryPage';
import { TradePage } from './pages/TradePage';

export function WebApp(_props: {
  className?: string;
  title: string;
  children: React.ReactNode;
  href: string;
}): React.JSX.Element {
  const { isAuthenticated, isLoading } = useAuth();
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const { page } = useRoute();
  const s = appLayout({ page });

  const handleLogout = () => {
    void authService.logout();
  };

  return (
    <div className={s.root()}>
      <Header
        title="Rookie"
        page={page}
        isAuthenticated={isAuthenticated}
        isLoading={isLoading}
        onLogout={handleLogout}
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

      {page === 'history' ? <HistoryPage /> : <TradePage />}
    </div>
  );
}
