export function sanitizeUsername(username: string): string {
  return username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
}

export function isValidChessUsername(username: string): boolean {
  const sanitized = sanitizeUsername(username);
  return sanitized.length >= 3 && sanitized.length <= 30;
}
