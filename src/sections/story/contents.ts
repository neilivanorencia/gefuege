import { BUILD } from "@/lib/build";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";

/** How far the page may scroll under an open list before the list folds away by itself. */
const DRIFT = 200;

/** How far up the bar slides to leave the screen, its height and a little more. Measuring it would give nothing while a wide screen hides it. */
const AWAY = 64;

/** Whether moves are animated, which stays off under reduced motion. */
let motion = false;
withMotion(() => {
  motion = true;
  return () => {
    motion = false;
  };
});

/**
 * Scales a duration down to nothing under reduced motion, so the same moves land at once.
 * @param duration - Seconds under full motion.
 * @returns The seconds to use now.
 */
const seconds = (duration: number) => (motion ? duration : 0);

/**
 * Moves a list's marker onto one of its links, or fades it out when there is none.
 * @param marker - The marker, positioned from the top of the list.
 * @param link - The link to stand at.
 */
export function moveMarker(marker: HTMLElement, link: HTMLElement | undefined) {
  if (!link) {
    delete marker.dataset.set;
    gsap.to(marker, {
      autoAlpha: 0,
      duration: seconds(0.3),
      ease: "none",
      overwrite: true,
    });
    return;
  }
  const row = link.parentElement ?? link;
  const to = { y: row.offsetTop, height: row.offsetHeight };
  // A marker that is not on show yet appears in place rather than flying in from the top.
  if (marker.dataset.set === undefined) {
    marker.dataset.set = "";
    gsap.killTweensOf(marker);
    gsap.set(marker, to);
    gsap.fromTo(
      marker,
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: seconds(0.4), ease: "power1.out" },
    );
    return;
  }
  gsap.to(marker, {
    ...to,
    autoAlpha: 1,
    duration: seconds(0.55),
    ease: "power2.inOut",
    overwrite: true,
  });
}

/**
 * Runs the contents bar of phones and tablets: it names the part being read, fills its ring, and unfolds into the list.
 * @param bar - The bar.
 * @returns Shows how far the reading has come, given the share read and the index of the part, or -1 before the first.
 */
export function contentsBar(
  bar: HTMLElement,
): (progress: number, current: number) => void {
  const find = (name: string) =>
    bar.querySelector<HTMLElement>(`[data-contents-${name}]`);
  const toggle = find("toggle");
  const list = find("list");
  const now = find("now");
  const number = find("number");
  const name = find("name");
  const marker = find("marker");
  const links = gsap.utils.toArray<HTMLElement>("[data-contents-link]", bar);

  let shown = -1;
  let current = -1;
  let rolling = false;
  /** Rolls the bar's words over to the part being read, up on the way down the story and down on the way back. A part passed while the words are moving is skipped, so a long jump never stutters. */
  const roll = () => {
    if (rolling || shown === current || !now) return;
    rolling = true;
    const way = current > shown ? 1 : -1;
    gsap
      .timeline({
        onComplete: () => {
          rolling = false;
          roll();
        },
      })
      .to(now, {
        yPercent: -110 * way,
        duration: seconds(0.28),
        ease: "power2.in",
      })
      .call(() => {
        shown = current;
        const part = links[shown]?.querySelector<HTMLElement>(
          "[data-contents-part]",
        );
        if (number) number.textContent = part?.dataset.contentsPart ?? "";
        if (name)
          name.textContent = part?.textContent ?? now.dataset.label ?? "";
      })
      .fromTo(
        now,
        { yPercent: 110 * way },
        {
          yPercent: 0,
          duration: seconds(0.5),
          ease: "power3.out",
          immediateRender: false,
        },
      );
  };

  // The bar's top corners square off as it reaches the edge of the screen, and round again as it leaves.
  ScrollTrigger.create({
    trigger: bar,
    start: "top top",
    end: "max",
    onToggle: ({ isActive }) => {
      gsap.to(find("card"), {
        "--top": isActive ? "0rem" : "1.25rem",
        duration: seconds(0.4),
        ease: "power2.out",
        overwrite: "auto",
      });
    },
  });

  // One timeline unfolds the list while its rows rise in reading order, and plays backwards to fold it, so a press halfway simply turns it round.
  const unfold = gsap
    .timeline({
      paused: true,
      defaults: { duration: 0.8, ease: "power3.inOut" },
    })
    // The stylesheet folds the card by this share, since a browser cannot blend its two clips itself.
    .fromTo(find("card"), { "--fold": 1 }, { "--fold": 0 })
    .to(find("plus"), { rotation: 90 }, 0)
    .fromTo(
      bar.querySelectorAll("[data-contents-row]"),
      { y: 12, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.9,
        ease: "power3.out",
        stagger: BUILD.step,
      },
      0.2,
    );

  let open = false;
  let openedAt = 0;
  /**
   * Unfolds or folds the list.
   * @param next - Whether it ends up open.
   */
  const setOpen = (next: boolean) => {
    if (next === open) return;
    open = next;
    openedAt = scrollY;
    toggle?.setAttribute("aria-expanded", String(open));
    if (list) list.inert = !open;
    if (open) {
      // The rows may have moved since the marker was last placed.
      if (marker) {
        delete marker.dataset.set;
        moveMarker(marker, links[current]);
      }
      unfold.timeScale(motion ? 1 : 100).play();
    } else unfold.timeScale(motion ? 2 : 100).reverse();
  };

  /**
   * Slides the bar up off the screen or back down onto it.
   * @param away - Whether it ends up off the screen.
   */
  const slide = (away: boolean) => {
    if (away) setOpen(false);
    gsap.to(find("card"), {
      y: away ? -AWAY : 0,
      duration: seconds(away ? BUILD.duration : 0.8),
      ease: away ? "power2.inOut" : "power3.out",
      overwrite: "auto",
    });
  };
  // The contents have nothing to say about the next stories, so the bar leaves as they arrive.
  ScrollTrigger.create({
    trigger: "[data-read-next]",
    start: "top 65%",
    end: "max",
    onToggle: ({ isActive }) => {
      slide(isActive);
    },
  });
  // The keyboard can still reach a bar that is away, which then comes back. A window that is returned to also gives a pressed button its focus again, and that must not bring the bar with it.
  bar.addEventListener("focusin", (event) => {
    if ((event.target as HTMLElement).matches(":focus-visible")) slide(false);
  });

  toggle?.addEventListener("click", () => {
    setOpen(!open);
  });
  for (const [index, link] of links.entries())
    link.addEventListener("click", () => {
      // The marker answers the press before the page sets off, and the list folds behind it.
      if (marker) moveMarker(marker, links[index]);
      gsap.delayedCall(seconds(0.4), () => {
        setOpen(false);
      });
    });
  document.addEventListener("pointerdown", (event) => {
    if (open && !bar.contains(event.target as Node)) setOpen(false);
  });
  bar.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !open) return;
    setOpen(false);
    toggle?.focus();
  });
  bar.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !bar.contains(event.relatedTarget as Node))
      setOpen(false);
  });

  const ring = find("ring");
  return (progress, index) => {
    gsap.set(ring, { strokeDashoffset: 1 - progress });
    if (open && Math.abs(scrollY - openedAt) > DRIFT) setOpen(false);
    if (index === current) return;
    current = index;
    for (const [at, link] of links.entries())
      link.setAttribute("aria-current", String(at === index));
    if (marker) moveMarker(marker, links[index]);
    roll();
  };
}
