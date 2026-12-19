// Only the hosted site talks to the network. The offline file, local
// development and previews never fetch or count anything.
export const online = () =>
  typeof location !== "undefined" &&
  location.protocol === "https:" &&
  !/^(localhost|127\.|\[::1\])/.test(location.hostname);

/**
 * Anonymous visit counting with GoatCounter (no cookies, no cross-site
 * tracking). Off unless the site was built with VITE_GOATCOUNTER set to a
 * GoatCounter code, and off for visitors who ask not to be tracked.
 */
const code = import.meta.env.VITE_GOATCOUNTER as string | undefined;
const declined = () =>
  navigator.doNotTrack === "1" ||
  (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl ===
    true;
export const counting = () =>
  !!code && /^[a-z0-9-]{2,50}$/.test(code) && online() && !declined();

export function startCounting() {
  if (!counting() || document.querySelector("script[data-goatcounter]")) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  document.head.append(s);
}

/** Count a named moment, such as copying the prompt. No personal data. */
export function track(name: string) {
  if (!counting()) return;
  const gc = (window as { goatcounter?: { count?: (o: object) => void } })
    .goatcounter;
  gc?.count?.({ path: "event/" + name, title: name, event: true });
}
