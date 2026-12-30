import { getWsToken } from '../auth-api';

const fetchMock = vi.spyOn(globalThis, 'fetch');
const request = () => getWsToken('https://api.test', 'auth-token');

describe('getWsToken', () => {
  it('returnsTheToken_forTheSignedInUser', async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ result: { token: 'ws-token' } }),
    );

    expect(await request()).toBe('ws-token');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.test/ws-token',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer auth-token',
        }) as unknown,
      }),
    );
  });

  it('failsWithTheServersMessageAndStatus_whenRejected', async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json(
        { status: 'error', message: 'Invalid authentication token' },
        { status: 401 },
      ),
    );

    await expect(request()).rejects.toMatchObject({
      message: 'Invalid authentication token',
      statusCode: 401,
    });
  });

  it.each(['{}', '{"result":{}}', '{"result":{"token":""}}', '<html>'])(
    'fails_whenTheReplyHasNoToken: %s',
    async (body) => {
      fetchMock.mockResolvedValueOnce(new Response(body));

      await expect(request()).rejects.toThrow(
        'The server did not send a WebSocket token.',
      );
    },
  );
});
