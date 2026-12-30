/** A sign-in. It is saved, so the user stays signed in after a reload. */
export interface AuthSession {
  /** Sent to our backend with each request: `Authorization: Bearer <token>`. */
  readonly token: string;
  /** When the user signed in, in milliseconds since 1970. */
  readonly createdAt: number;
}

/**
 * Returns how long ago the user signed in, in milliseconds.
 *
 * @unused Sessions don't expire yet.
 */
export const getAge = (session: AuthSession) => Date.now() - session.createdAt;
