import { useEffect, useRef } from "react";

/**
 * On a phone "Back" means "close this". While something lies over the page, Back closes it and the buyer stays in the shop.
 * `after` runs once the browser is back at the page's own place in its history.
 */
export function useBackCloses(open: boolean, close: () => void, after?: () => void) {
  const latest = useRef({ close, after });
  latest.current = { close, after };
  useEffect(() => {
    if (!open) return;
    const was = history.scrollRestoration;
    history.scrollRestoration = "manual"; // Closing must not move the page.
    history.pushState({ ...history.state, over: true }, "");
    const settle = () => { removeEventListener("popstate", back, true); history.scrollRestoration = was; };
    const back = (e: PopStateEvent) => {
      e.stopImmediatePropagation(); // The page itself has not changed, so the router has nothing to do.
      settle();
      latest.current.close();
      latest.current.after?.();
    };
    addEventListener("popstate", back, true);
    // Closed another way: take the extra step back out, unless a link has already led on.
    return () => { if (history.state?.over) history.back(); else settle(); };
  }, [open]);
}
