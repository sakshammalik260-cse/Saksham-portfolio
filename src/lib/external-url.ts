/** Allow only public HTTPS links; never render external data as raw HTML. */
export function safeExternalUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    const allowedHosts = new Set(["github.com", "www.linkedin.com"]);
    return allowedHosts.has(url.hostname) && (!url.port || url.port === "443")
      ? url.href
      : null;
  } catch {
    return null;
  }
}
