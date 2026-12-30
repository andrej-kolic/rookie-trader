/**
 * Authentication API Service - Data Layer
 *
 * Handles all HTTP communication with the kraken-proxy for authentication.
 * This service is responsible for:
 * - User login (encrypting and storing credentials)
 * - WebSocket token retrieval
 * - Logout operations
 */

import * as z from 'zod';
import { readErrorMessage, readReply } from '../backend-reply';

export interface LoginCredentials {
  apiKey: string;
  apiSecret: string;
}

const loginReplySchema = z.object({ token: z.string().min(1) });

export type LoginResponse = z.infer<typeof loginReplySchema>;

const wsTokenReplySchema = z.object({
  result: z.object({ token: z.string().min(1) }),
});

export class AuthServiceError extends Error {
  readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.name = 'AuthServiceError';
    this.statusCode = statusCode;
  }
}

/**
 * Login with API credentials
 * Sends credentials to kraken-proxy which encrypts them into a stateless token
 *
 * @param baseUrl - The kraken-proxy's URL
 * @param credentials - User's Kraken API key and secret
 * @returns Promise with encrypted token
 * @throws AuthServiceError if login fails
 */
export async function login(
  baseUrl: string,
  credentials: LoginCredentials,
): Promise<LoginResponse> {
  try {
    const response = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      throw new AuthServiceError(
        await readErrorMessage(response),
        response.status,
      );
    }

    return await readReply(
      response,
      loginReplySchema,
      'The server did not send a sign-in token.',
    );
  } catch (error) {
    if (error instanceof AuthServiceError) {
      throw error;
    }
    throw new AuthServiceError(
      error instanceof Error ? error.message : 'Failed to connect to server',
    );
  }
}

/**
 * Get WebSocket authentication token
 * Uses the stored auth token to fetch a WebSocket-specific token from Kraken
 *
 * @param baseUrl - The kraken-proxy's URL
 * @param authToken - The encrypted authentication token from login
 * @returns Promise with WebSocket token
 * @throws AuthServiceError if token fetch fails
 */
export async function getWsToken(
  baseUrl: string,
  authToken: string,
): Promise<string> {
  try {
    const response = await fetch(`${baseUrl}/ws-token`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    });

    if (!response.ok) {
      throw new AuthServiceError(
        await readErrorMessage(response),
        response.status,
      );
    }

    const { result } = await readReply(
      response,
      wsTokenReplySchema,
      'The server did not send a WebSocket token.',
    );
    return result.token;
  } catch (error) {
    if (error instanceof AuthServiceError) {
      throw error;
    }
    throw new AuthServiceError(
      error instanceof Error
        ? error.message
        : 'Failed to fetch WebSocket token',
    );
  }
}

/**
 * Logout - clears local session
 * Currently no server-side session to invalidate (stateless tokens)
 *
 * @returns Promise that resolves when logout is complete
 */
export async function logout(): Promise<void> {
  // Currently stateless - just resolve
  // TODO: If we add server-side session management, invalidate token here
  return Promise.resolve();
}
