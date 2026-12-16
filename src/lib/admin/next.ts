/** Where to go after signing in. Only dashboard pages are allowed, never another website or a sign-in step. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !/^\/admin(\/[A-Za-z0-9_-]+)+(\?m=[0-9a-f-]{36})?$/.test(next)) return null;
  return /^\/admin\/(login|auth|google|set-password)(\/|\?|$)|^\/admin\/xero\//.test(next) ? null : next;
}
