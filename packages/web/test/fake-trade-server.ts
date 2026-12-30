import { act } from '@testing-library/react';
import * as server from '@repo/core/testing';

/**
 * Stands in for the backend's `GET /trades` and `GET /trades/count` by
 * replacing `fetch`. Each request waits for what the test sends, and what it
 * sends is rendered before the test goes on.
 */

export const { clearRequests, countRequests } = server;

/** Returns the request for trades with this number, starting from 0. */
export function getRequest(index: number) {
  const request = server.getRequest(index);
  return {
    ...request,
    send: (...step: Parameters<typeof request.send>) =>
      act(() => request.send(...step)),
  };
}

/** Returns the request for a total with this number, starting from 0. */
export function getCountRequest(index: number) {
  const request = server.getCountRequest(index);
  return {
    ...request,
    answer: (...result: Parameters<typeof request.answer>) =>
      act(() => request.answer(...result)),
  };
}
