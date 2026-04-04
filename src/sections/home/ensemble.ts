import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { playOnScroll, revealOnScroll } from "@/lib/reveal";

// Motion Map 05, fan: the players open out from the centre one after another, then sway gently out of phase while in view.
/** The ensemble section. */
const section = document.querySelector<HTMLElement>("[data-ensemble]");
/** The arc of portraits that opens out and sways. */
const fan = section?.querySelector<HTMLElement>("[data-fan]");

if (section && fan) {
  withMotion(() => {
    revealOnScroll(section);
    // Whether the fan has finished opening, which lets the sway resume.
    let opened = false;
    const players = gsap.utils.toArray<HTMLElement>("[data-player]", fan);
    // Each player bobs up and down, and the stagger puts them out of phase so the fan never moves as one.
    const sway = gsap
      .fromTo(
        players,
        { y: -6 },
        {
          y: 6,
          duration: 2,
          ease: "sine.inOut",
          stagger: { each: 0.33, repeat: -1, yoyo: true },
        },
      )
      .pause();

    // Rotates each player up from upright to its own angle, which the inline style already holds.
    // The fade runs on its own gentler curve, shorter than the swing, so a pill never pops to full strength in the first frames.
    const stagger = { each: 0.07, from: "center" } as const;
    const fanIn = gsap
      .timeline({
        paused: true,
        onStart: () => {
          // Parks the sway at its start while the fan opens.
          sway.pause(0);
        },
        onComplete: () => {
          // Starts the sway once the fan is open.
          opened = true;
          sway.play();
        },
        onReverseComplete: () => {
          // A fully folded fan counts as not opened.
          opened = false;
        },
      })
      .from(
        players,
        {
          rotation: 0,
          yPercent: 30,
          duration: 1.6,
          ease: "power3.out",
          stagger,
        },
        0,
      )
      .from(
        players,
        { autoAlpha: 0, duration: 0.9, ease: "power1.out", stagger },
        0,
      )
      .from(
        fan.querySelectorAll("img"),
        { scale: 1.2, duration: 1.8, ease: "power3.out", stagger },
        0,
      );
    // Scrolling back up folds the fan away again, so it opens anew on the way down.
    playOnScroll(fan, fanIn);

    // The sway only runs while the fan is on screen.
    ScrollTrigger.create({
      trigger: fan,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => {
        // Off screen the sway pauses, and back on screen it resumes only once the fan has opened.
        if (!self.isActive) sway.pause();
        else if (opened) sway.play();
      },
    });
  }, section);
}
