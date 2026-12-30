import React from 'react';
import { getLogger } from '@repo/commons';
import { LoginForm } from '../components/LoginForm';
import { useAuth } from '../hooks/use-auth';

const log = getLogger('web:containers:login-container');

interface LoginContainerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LoginContainer: React.FC<LoginContainerProps> = ({
  isOpen,
  onClose,
}) => {
  const { login, isLoading, error, isAuthenticated } = useAuth();

  const handleLogin = async (apiKey: string, apiSecret: string) => {
    try {
      await login(apiKey, apiSecret);
      onClose();
    } catch (err) {
      // The store already has the message to show; the log keeps the stack
      log.error('Login failed:', err);
    }
  };

  if (!isOpen || isAuthenticated) {
    return null;
  }

  return (
    <LoginForm
      onSubmit={handleLogin}
      onClose={onClose}
      isLoading={isLoading}
      error={error}
    />
  );
};
