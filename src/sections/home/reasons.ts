import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { revealOnScroll } from "@/lib/reveal";

// Motion Map 06, index: opening a reason closes the others, wipes its photo in on a slope while the badge and caption swap out and back in.
/** The Why Come section. */
const section = document.querySelector<HTMLElement>("[data-reasons]");
/** Matches visitors who have not asked their system for reduced motion. */
const fullMotion = globalThis.matchMedia(
  "(prefers-reduced-motion: no-preference)",
);

if (section) {
  /** The index rows, one per reason. */
  const items = [...section.querySelectorAll<HTMLElement>("[data-index-item]")];
  /** The stacked photos, one per reason. */
  const images = [
    ...section.querySelectorAll<HTMLElement>("[data-reason-image]"),
  ];
  /** The badges in the photo's cutout, one per reason. */
  const badges = [
    ...section.querySelectorAll<HTMLElement>("[data-reason-badge]"),
  ];
  /** The caption text in the photo's tag, which changes with each reason. */
  const tagText = section.querySelector<HTMLElement>("[data-reason-tag-text]");

  /**
   * Opens or closes one index item, keeping its button and panel in step.
   * @param item - The index item to change.
   * @param open - Whether it ends up open.
   */
  const setOpen = (item: HTMLElement, open: boolean) => {
    if (open) item.dataset.open = "";
    else delete item.dataset.open;
    item.querySelector("button")?.setAttribute("aria-expanded", String(open));
    const panel = item.querySelector<HTMLElement>("[id$='-panel']");
    if (panel) panel.inert = !open;
  };

  /** The photo and badge change in flight, finished at once if another reason opens mid-way. */
  let swap: gsap.core.Timeline | undefined;

  /**
   * Shows the photo, tag and badge that belong to one reason.
   * @param id - The index item id of the reason.
   */
  const showMedia = (id: string) => {
    const image = images.find((entry) => entry.dataset.reasonImage === id);
    const badge = badges.find((entry) => entry.dataset.reasonBadge === id);
    // An id with no photo or no badge leaves the section as it is.
    if (!image || !badge) return;
    // The badge on show now, which leaves before the new one enters.
    const shown = badges.find((entry) => !entry.classList.contains("hidden"));
    const caption = image.dataset.reasonCaption ?? "";
    /** Hides every photo except the one now showing, once it has covered them. */
    const hideOthers = () => {
      for (const entry of images) {
        if (entry !== image) entry.classList.add("invisible");
      }
    };
    /** Shows the chosen badge and writes its caption into the tag. */
    const swapLabels = () => {
      for (const entry of badges)
        entry.classList.toggle("hidden", entry !== badge);
      if (tagText) tagText.textContent = caption;
    };

    // A swap still in flight is finished at once.
    swap?.progress(1);
    // The new photo becomes visible first, so it can wipe in over the old one.
    image.classList.remove("invisible");
    // Reduced motion swaps everything at once.
    if (!fullMotion.matches) {
      swapLabels();
      hideOthers();
      return;
    }

    // The old badge and caption leave in full before the new ones enter, while the new photo wipes in on top of the old one.
    const labels = [shown, tagText].filter(
      (entry) => entry !== undefined && entry !== null,
    );
    swap = gsap
      .timeline({ defaults: { ease: "power3.inOut" } })
      .fromTo(
        image,
        {
          clipPath: "polygon(0% 100%, 100% 115%, 100% 115%, 0% 100%)",
          scale: 1.08,
          zIndex: 1,
        },
        {
          clipPath: "polygon(0% -15%, 100% 0%, 100% 115%, 0% 100%)",
          scale: 1,
          duration: 1.3,
          onComplete: hideOthers,
          clearProps: "clipPath,transform,zIndex",
        },
        0,
      )
      // The incoming photo's washes start clear and fade up while it wipes in, so its colour grade settles in with it, not on top of it.
      .fromTo(
        image.querySelectorAll("[data-photo-wash]"),
        { opacity: 0 },
        {
          opacity: 1,
          duration: 1.6,
          ease: "power2.inOut",
          stagger: 0.12,
        },
        0.2,
      )
      .to(labels, { yPercent: 120, duration: 0.5, ease: "power3.in" }, 0)
      // The labels swap at 0.5 seconds, once the old ones have left.
      .call(swapLabels, undefined, 0.5)
      .fromTo(
        tagText ? [badge, tagText] : badge,
        { yPercent: -120 },
        {
          yPercent: 0,
          // Off, or the caption would jump above its mask before its own roll-out plays.
          immediateRender: false,
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.06,
          clearProps: "transform",
        },
        0.55,
      );
  };

  // Opening a reason closes the others, and clicking the open one closes it.
  for (const item of items) {
    item.querySelector("button")?.addEventListener("click", () => {
      const opening = item.dataset.open === undefined;
      for (const other of items) setOpen(other, other === item && opening);
      // Only an opening reason brings in its photo.
      if (opening) showMedia(item.dataset.indexItem ?? "");
    });
  }

  withMotion(() => {
    revealOnScroll(section);
  }, section);
}
