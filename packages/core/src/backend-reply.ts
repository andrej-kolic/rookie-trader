/** Reads what our own backend sends back, checked before it is used. */

import * as z from 'zod';

/** `{"status":"error","message":"Too many requests"}` */
const errorReplySchema = z.object({ message: z.string().min(1) });

/**
 * Returns the reason a failed response gives:
 * `{"message":"Too many requests"}` → `Too many requests`. Without one, as when
 * a server in between sends an HTML page, it returns
 * `The server answered with an error (502).`
 */
export async function readErrorMessage(response: Response): Promise<string> {
  try {
    return errorReplySchema.parse(await response.json()).message;
  } catch {
    return `The server answered with an error (${response.status}).`;
  }
}

/**
 * Returns the response's JSON after checking it against `schema`.
 *
 * @throws Error with `errorMessage` when the response is not JSON or does not
 *   match. The page shows this message, so it must make sense to a user.
 */
export async function readReply<T>(
  response: Response,
  schema: z.ZodType<T>,
  errorMessage: string,
): Promise<T> {
  try {
    return schema.parse(await response.json());
  } catch (cause) {
    throw new Error(errorMessage, { cause });
  }
}
