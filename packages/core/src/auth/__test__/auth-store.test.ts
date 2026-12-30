import { NEVER } from 'rxjs';
import { createAuthStore, type AuthStorage } from '../auth-store';

// Signing out resets the WebSocket token, so the store loads the stream code
vi.mock('ts-kraken', () => ({
  publicWsSubscription: () => NEVER,
  publicWsStatus$: NEVER,
  publicWsConnected$: NEVER,
  publicWsDisconnected$: NEVER,
  publicWsHeartbeat$: NEVER,
}));

const KEY = 'kraken_auth_session';
const SAVED = '{"token":"saved-token","createdAt":1795168800000}';
const fetchMock = vi.spyOn(globalThis, 'fetch');

function createStore(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const storage: AuthStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
  const store = createAuthStore({
    baseUrl: 'https://api.test',
    getStorage: () => storage,
  });
  return { items, store };
}

const createStoreWithBlockedStorage = () =>
  createAuthStore({
    baseUrl: 'https://api.test',
    getStorage: () => {
      throw new Error('The operation is insecure.');
    },
  });

describe('restoreSession', () => {
  it('isLoading_untilTheSessionIsRestored', () => {
    const { store } = createStore({ [KEY]: SAVED });
    expect(store.getState()).toMatchObject({
      isLoading: true,
      isAuthenticated: false,
    });

    store.getState().restoreSession();

    expect(store.getState()).toMatchObject({
      isLoading: false,
      isAuthenticated: true,
      session: { token: 'saved-token', createdAt: 1795168800000 },
    });
  });

  it('staysSignedOut_whenNothingIsSaved', () => {
    const { store } = createStore();

    store.getState().restoreSession();

    expect(store.getState()).toMatchObject({
      isLoading: false,
      isAuthenticated: false,
      session: null,
    });
  });

  it('staysSignedOutAndRemovesTheSession_whenItIsNotJson', () => {
    const { items, store } = createStore({ [KEY]: '{"token":' });

    store.getState().restoreSession();

    expect(store.getState()).toMatchObject({
      isLoading: false,
      isAuthenticated: false,
    });
    expect(items.has(KEY)).toBe(false);
  });

  it('staysSignedOut_whenStorageIsBlocked', () => {
    const store = createStoreWithBlockedStorage();

    store.getState().restoreSession();

    expect(store.getState()).toMatchObject({
      isLoading: false,
      isAuthenticated: false,
    });
  });
});

describe('login', () => {
  it('sendsTheKeyAndSavesTheSession', async () => {
    const { items, store } = createStore();
    fetchMock.mockResolvedValueOnce(Response.json({ token: 'new-token' }));

    await store.getState().login('key', 'secret');

    const [url, init] = fetchMock.mock.lastCall ?? [];
    expect(url).toBe('https://api.test/login');
    expect(JSON.parse(init?.body as string)).toEqual({
      apiKey: 'key',
      apiSecret: 'secret',
    });
    expect(store.getState()).toMatchObject({
      isLoading: false,
      isAuthenticated: true,
      session: { token: 'new-token' },
    });
    expect(JSON.parse(items.get(KEY) ?? '')).toEqual({
      token: 'new-token',
      createdAt: expect.any(Number) as number,
    });
  });

  it('keepsTheServersMessageAndThrows_whenTheKeyIsRejected', async () => {
    const { items, store } = createStore();
    fetchMock.mockResolvedValueOnce(
      new Response('Invalid key', { status: 401 }),
    );

    await expect(store.getState().login('key', 'secret')).rejects.toThrow(
      'Invalid key',
    );

    expect(store.getState()).toMatchObject({
      isLoading: false,
      isAuthenticated: false,
      error: 'Invalid key',
    });
    expect(items.has(KEY)).toBe(false);

    store.getState().clearError();
    expect(store.getState().error).toBeNull();
  });

  it('signsIn_whenStorageIsBlocked', async () => {
    const store = createStoreWithBlockedStorage();
    fetchMock.mockResolvedValueOnce(Response.json({ token: 'new-token' }));

    await store.getState().login('key', 'secret');

    expect(store.getState().isAuthenticated).toBe(true);
  });

  it('staysSignedIn_whenRestoringWithBlockedStorage', async () => {
    const store = createStoreWithBlockedStorage();
    fetchMock.mockResolvedValueOnce(Response.json({ token: 'new-token' }));
    await store.getState().login('key', 'secret');

    store.getState().restoreSession();

    expect(store.getState()).toMatchObject({
      isAuthenticated: true,
      session: { token: 'new-token' },
    });
  });
});

describe('logout', () => {
  it('removesTheSession', async () => {
    const { items, store } = createStore({ [KEY]: SAVED });
    store.getState().restoreSession();

    await store.getState().logout();

    expect(store.getState()).toMatchObject({
      isLoading: false,
      isAuthenticated: false,
      session: null,
    });
    expect(items.has(KEY)).toBe(false);
  });
});
