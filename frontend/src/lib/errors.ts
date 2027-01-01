import { isAxiosError } from 'axios';

function firstText(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) || (value && typeof value === 'object')) {
    for (const item of Object.values(value)) {
      const text = firstText(item);
      if (text) return text;
    }
  }
  return undefined;
}

/** Turn any API error into one sentence for the user. */
export function errorMessage(error: unknown): string {
  if (!isAxiosError(error)) return 'Something went wrong. Please try again.';
  if (!error.response) return 'Cannot reach the server. Check your connection.';
  if (error.response.status === 429) return 'Too many attempts. Please wait a minute.';
  if (error.response.status >= 500) return 'The server had a problem. Please try again.';
  return firstText(error.response.data) ?? 'Something went wrong. Please try again.';
}
