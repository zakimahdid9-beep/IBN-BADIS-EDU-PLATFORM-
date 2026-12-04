// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — SECURE CLIENT-SIDE ROUTER NAVIGATION
// Protected against Open Redirects, Schema Traversal & XSS Injections
// ==============================================================================

export const navigateTo = (path: string): void => {
  if (!path || typeof path !== 'string') return;

  const trimmed = path.trim();

  // SECURITY: Prevent Open Redirects & Script Schemes (//evil.com, javascript:, data:)
  // Path MUST start with a single '/' and not '//'
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    console.warn('Blocked potentially unsafe navigation path:', trimmed);
    return;
  }

  if (window.location.pathname === trimmed) return;
  window.history.pushState({}, '', trimmed);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
