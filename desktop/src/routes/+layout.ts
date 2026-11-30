// A desktop app: no server, one page, rendered in the window.
export const ssr = false;
export const prerender = false;

// In a plain browser during development there is no Rust side: use the
// stand-in. The branch is removed from a build.
if (import.meta.env.DEV && typeof window !== 'undefined' && !('__TAURI_INTERNALS__' in window)) {
  const { installMock } = await import('$lib/mock');
  installMock();
}
