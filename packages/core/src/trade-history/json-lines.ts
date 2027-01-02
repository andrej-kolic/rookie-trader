/**
 * Reads a response body with one JSON value per line, while it is still
 * arriving.
 * Each result holds the lines completed since the last one.
 *
 * A chunk can end anywhere, even in the middle of a line, so the unfinished
 * rest is kept and joined with the next chunk:
 *
 * `{"id":1}\n{"i` and then `d":2}\n` → `[{ id: 1 }]` and then `[{ id: 2 }]`
 */
export async function* readJsonLines(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<unknown[]> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = (rest + decoder.decode(value, { stream: true })).split(
        '\n',
      );
      rest = lines.pop() ?? '';
      const values = lines
        .filter((line) => line !== '')
        .map((line) => JSON.parse(line) as unknown);
      if (values.length > 0) yield values;
    }
  } finally {
    // Stops the download when the caller leaves the loop early. After an error
    // the stream is closed already, and cancelling it again would throw.
    await reader.cancel().catch(() => undefined);
  }
}
