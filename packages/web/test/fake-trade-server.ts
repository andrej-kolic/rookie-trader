import { act } from '@testing-library/react';

/**
 * Stands in for the backend's `GET /trades` and `GET /trades/count` by
 * replacing `fetch`. Each request waits for what the test sends.
 */

type Step =
  | { rows: number }
  | { end: true }
  /** The server answers with this error. Only possible before any rows. */
  | { error: string }
  /** The connection breaks after some rows. */
  | { breaks: true };

interface Position {
  time: string;
  id: number;
}

interface FakePeriod {
  market: string | null;
  from: string | null;
  to: string | null;
}

interface FakeRequest {
  query: FakePeriod & { limit: number; after?: Position; before?: Position };
  signal: AbortSignal;
  /** Sends the next trades, ends the response or breaks it. */
  send: (step: Step) => Promise<void>;
}

interface FakeCountRequest {
  query: FakePeriod;
  signal: AbortSignal;
  /** Sends the number of trades, or fails with an error. */
  answer: (result: number | Error) => Promise<void>;
}

const requests: FakeRequest[] = [];
const countRequestsMade: FakeCountRequest[] = [];

/** Returns the request for a total with this number, starting from 0. */
export function getCountRequest(index: number): FakeCountRequest {
  const request = countRequestsMade[index];
  if (!request) throw new Error(`Count request ${index} was not made`);
  return request;
}

/** Returns the request with this number, starting from 0. */
export function getRequest(index: number): FakeRequest {
  const request = requests[index];
  if (!request) throw new Error(`Request ${index} was not made`);
  return request;
}

export const countRequests = () => requests.length;

export function clearRequests() {
  requests.length = 0;
  countRequestsMade.length = 0;
}

const errorResponse = (message: string) =>
  Response.json({ message }, { status: 500 });

/** Lets the app read what was sent and render it. */
const settle = (send: () => void) =>
  act(async () => {
    send();
    await new Promise((resolve) => setTimeout(resolve));
  });

function readPeriod(params: URLSearchParams): FakePeriod {
  return {
    market: params.get('market'),
    from: params.get('from'),
    to: params.get('to'),
  };
}

/** `2026-03-01T00:00:00Z,42` → `{ time: '2026-03-01T00:00:00Z', id: 42 }` */
function readPosition(value: string | null): Position | undefined {
  if (value === null) return undefined;
  const [time = '', id] = value.split(',');
  return { time, id: Number(id) };
}

function answerCount(params: URLSearchParams, signal: AbortSignal) {
  return new Promise<Response>((resolve) => {
    countRequestsMade.push({
      query: readPeriod(params),
      signal,
      answer: (result) =>
        settle(() => {
          resolve(
            typeof result === 'number'
              ? Response.json({ count: result })
              : errorResponse(result.message),
          );
        }),
    });
  });
}

/**
 * Trade ids continue from the requested trade: 1, 2, 3… after it, or -1, -2,
 * -3… before it.
 */
function answerTrades(params: URLSearchParams, signal: AbortSignal) {
  const after = readPosition(params.get('after'));
  const before = readPosition(params.get('before'));
  let id = (after ?? before)?.id ?? 0;
  const nextLine = () => {
    id += before ? -1 : 1;
    return `{"time":"2026-03-01T00:00:00.000000Z","price":1,"volume":1,"side":"buy","order_type":"limit","trade_id":${id}}\n`;
  };

  return new Promise<Response>((resolve) => {
    let stream: ReadableStreamDefaultController<Uint8Array> | undefined;
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => {
        stream = controller;
      },
    });
    const response = new Response(body);
    const write = (text: string) => {
      resolve(response);
      stream?.enqueue(new TextEncoder().encode(text));
    };

    requests.push({
      query: {
        ...readPeriod(params),
        limit: Number(params.get('limit')),
        after,
        before,
      },
      signal,
      send: (step) =>
        settle(() => {
          if ('rows' in step) {
            write(Array.from({ length: step.rows }, nextLine).join(''));
          } else if ('end' in step) {
            write('{"done":true}\n');
            stream?.close();
          } else if ('error' in step) {
            resolve(errorResponse(step.error));
          } else {
            stream?.error(new Error('network error'));
          }
        }),
    });
  });
}

vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  const signal = init?.signal ?? new AbortController().signal;
  return url.pathname === '/trades/count'
    ? answerCount(url.searchParams, signal)
    : answerTrades(url.searchParams, signal);
});
