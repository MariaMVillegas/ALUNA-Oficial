import { authService } from "../application/services";

// The Astro entry point and React can arrive in either order. Share just the
// initial validation; explicit retries always consult the server again.
let initial: ReturnType<typeof authService.me> | undefined;
let consumed = false;

export function checkSession() {
  prepareWorkspace();
  const request = initial ?? authService.me({ allowAnonymous: true });
  consumed = true;
  initial = undefined;
  return request;
}

type Page = typeof import("./RolePage").RolePage;
let page: Page | undefined;
let loading: Promise<{ default: Page }> | undefined;

export function loadWorkspace() {
  return loading ??= import("./RolePage").then(({ RolePage }) => {
    page = RolePage;
    return { default: RolePage };
  }).catch((error) => {
    loading = undefined;
    throw error;
  });
}

export function preparedPage() {
  return page;
}

export function prepareWorkspace() {
  if (consumed || initial || !document.documentElement.hasAttribute("data-aluna-restore")) return;
  initial = authService.me({ allowAnonymous: true });
  // React observes the original rejection even if it arrives before hydration.
  void initial.catch(() => {});
  // Only fetch code here. Private data loaders run after session validation.
  void loadWorkspace().catch(() => {});
}
