import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The error page's first screen. */
const section = document.querySelector<HTMLElement>("[data-error]");
/** The room drawn beside the copy. */
const room = section?.querySelector<SVGSVGElement>("[data-room]");

/**
 * Seconds a cell waits, so every move spreads out from the centre of the room.
 * @param step - Seconds per unit of distance from the centre.
 * @returns A stagger function for GSAP.
 */
function fromCentre(step: number) {
  return (_index: number, target: SVGElement) =>
    Number(target.dataset.depth) * step;
}

if (section && room) {
  withMotion(() => {
    const tops = gsap.utils.toArray<SVGPathElement>("[data-face='top']", room);
    const blocks = gsap.utils.toArray<SVGGElement>("[data-rise='block']", room);
    const placeholder = room.querySelector<SVGGElement>(
      "[data-rise='placeholder']",
    );
    const rising = placeholder ? [...blocks, placeholder] : blocks;
    // Every block starts pushed down through the floor by its own height, so its clip leaves only the top, lying on the floor.
    gsap.set(rising, {
      y: (_index: number, block: SVGGElement) => Number(block.dataset.height),
    });
    // The tops start uncoloured, so the floor reads as a plan drawn on ink, and their fill transition is held off so they drop the colours at once instead of fading out in view.
    gsap.set(tops, { transition: "none" });
    delete room.dataset.built;
    // Reading layout makes the browser apply the uncoloured tops now, before the transition comes back.
    room.getBoundingClientRect();
    gsap.set(tops, { clearProps: "transition" });

    const entrance = buildReveal(section)
      // 01 Floor: each tile traces its outline from its back corner down both sides until they meet at the front, from the centre out.
      .fromTo(
        tops,
        { strokeDasharray: "0 1 0" },
        {
          strokeDasharray: "0.5 0 0.5",
          duration: 0.7,
          ease: "power2.out",
          stagger: fromCentre(0.12),
          clearProps: "strokeDasharray",
        },
        0.15,
      )
      // 02 Rise: the blocks climb out of the floor ring by ring while their tops take their colours.
      .call(
        () => {
          room.dataset.built = "";
        },
        undefined,
        0.95,
      )
      .to(
        blocks,
        { y: 0, duration: 0.8, ease: "power3.out", stagger: fromCentre(0.08) },
        0.95,
      );
    // 03 Lock: the hatched placeholder rises last and locks with the house overshoot, where the platform should be.
    if (placeholder) entrance.to(placeholder, { y: 0, ease: "lock" }, ">-0.1");
    // 03 Fail: the loose platform is pressed down flush with the floor as if to lock, then springs back up because it will not hold.
    const loose = room.querySelector<SVGGElement>("[data-loose]");
    const drop = loose
      ? Number(loose.dataset.height) -
        Math.min(...blocks.map((block) => Number(block.dataset.height)))
      : 0;
    if (loose) {
      entrance
        .to(loose, { y: drop, duration: 0.3, ease: "power2.in" }, ">0.15")
        .to(loose, { y: 0, duration: 0.7, ease: "back.out(2.6)" });
    }
    // Every starting state is set by now, so the copy and the room can be shown without a flash of the finished page.
    delete section.dataset.pending;
    entrance.play();

    // A pointer over the room lifts a dashed ghost of the missing platform out of its placeholder, and it sinks back when the pointer leaves.
    const ghost = room.querySelector<SVGGElement>("[data-ghost]");
    const lift =
      ghost &&
      gsap.fromTo(
        ghost,
        { y: 0, autoAlpha: 0 },
        {
          y: -16,
          autoAlpha: 1,
          duration: 0.5,
          ease: "power3.out",
          paused: true,
          immediateRender: false,
        },
      );
    // A pointer over the room rattles the loose platform, like a wedge knocking in its slot.
    const rattle =
      loose &&
      gsap.to(loose, {
        keyframes: { y: [0, -5, 0, -2.5, 0, -1, 0] },
        duration: 0.6,
        ease: "power1.out",
        paused: true,
      });
    /** Lifts the ghost or rattles the loose platform once the room has finished building. */
    const show = () => {
      if (entrance.isActive()) return;
      lift?.reversed(false).resume();
      if (rattle && !rattle.isActive()) rattle.restart();
    };
    /** Sinks the ghost back into its placeholder. */
    const hide = () => {
      lift?.reversed(true).resume();
    };
    room.addEventListener("pointerenter", show);
    room.addEventListener("pointerleave", hide);
    // Puts the colours back and drops the listeners when reduced motion is switched on, since matchMedia only reverts tweens.
    return () => {
      delete section.dataset.pending;
      room.dataset.built = "";
      room.removeEventListener("pointerenter", show);
      room.removeEventListener("pointerleave", hide);
    };
  }, section);
}
