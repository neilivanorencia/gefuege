import { loaderDone } from "@/components/layout/loader";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The story's first screen. */
const hero = document.querySelector<HTMLElement>("[data-story-hero]");
/** The share buttons. */
const share = hero?.querySelector<HTMLElement>("[data-share]");

if (share) {
  const status = share.querySelector<HTMLElement>("[data-share-status]");
  const mail = share.querySelector<HTMLAnchorElement>("[data-share-mail]");
  const send = share.querySelector<HTMLElement>("[data-share-send]");
  // The address without a hash, so a shared link opens the story at its top.
  const url = location.origin + location.pathname;
  const title = share.dataset.title ?? "";
  if (mail) mail.href += `&body=${encodeURIComponent(url)}`;

  /** Sets the label back to what it says at rest. */
  const rest = gsap
    .delayedCall(2.4, () => {
      if (status) status.textContent = "Share";
    })
    .pause();
  share.querySelector("[data-share-copy]")?.addEventListener("click", () => {
    navigator.clipboard.writeText(url).then(
      () => {
        if (status) status.textContent = "Copied";
        rest.restart(true);
      },
      // A browser can refuse the clipboard, and then the visitor is told rather than left guessing.
      () => {
        if (status) status.textContent = "Not copied";
        rest.restart(true);
      },
    );
  });
  if (send && "share" in navigator) {
    send.hidden = false;
    send.addEventListener("click", () => {
      navigator.share({ title, url }).catch(() => {
        // Closing the share sheet rejects the promise, which needs no answer.
      });
    });
  }
}

if (hero) {
  withMotion(() => {
    // The copy rises in reading order, and the photo zooms in under it.
    const entrance = buildReveal(hero);
    // Every starting state is set by now, so the copy can show without a flash of the finished screen.
    delete hero.dataset.pending;
    // Waits behind the first-visit loader, so the page is seen being built rather than finished beneath it.
    void loaderDone.then(() => {
      entrance.play();
    });
  }, hero);
}
