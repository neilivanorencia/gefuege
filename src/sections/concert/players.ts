import { addBuild } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal, playOnScroll } from "@/lib/reveal";

/** The lineup section. */
const section = document.querySelector<HTMLElement>("[data-players]");

if (section) {
  const rows = [...section.querySelectorAll<HTMLButtonElement>("[data-row]")];
  const spots = [...section.querySelectorAll<SVGGElement>("[data-spot]")];
  const faces = [...section.querySelectorAll<HTMLElement>("[data-face]")];
  const place = section.querySelector("[data-spot-place]");
  const name = section.querySelector("[data-spot-name]");
  const role = section.querySelector("[data-spot-role]");
  const sightline = section.querySelector<SVGLineElement>("[data-sightline]");
  const fullMotion = matchMedia("(prefers-reduced-motion: no-preference)");
  /** The player in the spotlight, by seating order from 0. */
  let active = -1;

  /**
   * Lights one player on the plan, presses their row and puts them in the spotlight.
   * @param index - The player, by seating order from 0.
   */
  const show = (index: number) => {
    if (index === active) return;
    const before = active;
    active = index;
    const row = rows[index];
    for (const [other, button] of rows.entries()) {
      button.setAttribute("aria-pressed", other === index ? "true" : "false");
    }
    for (const [other, spot] of spots.entries()) {
      spot.toggleAttribute("data-active", other === index);
    }
    if (place) {
      place.textContent = `Place ${String(index + 1).padStart(2, "0")} of ${String(rows.length).padStart(2, "0")}`;
    }
    if (name) name.textContent = row?.dataset.name ?? "";
    if (role) role.textContent = row?.dataset.role ?? "";
    const face = faces[index];
    const last = faces[before];
    const target = spots[index];
    const end = { x2: target?.dataset.x ?? "0", y2: target?.dataset.y ?? "0" };
    if (!fullMotion.matches) {
      if (sightline) gsap.set(sightline, { attr: end });
      for (const each of faces) each.style.opacity = each === face ? "1" : "0";
      return;
    }
    // The sightline swings to the lit player, and the new portrait slides up over the last one.
    if (sightline) {
      gsap.to(sightline, {
        attr: end,
        duration: 0.6,
        ease: "power3.inOut",
        overwrite: true,
      });
    }
    if (face) {
      gsap.killTweensOf(faces);
      for (const each of faces) {
        if (each !== face && each !== last) gsap.set(each, { opacity: 0 });
      }
      gsap.fromTo(
        face,
        { opacity: 0, yPercent: 18, scale: 1.08 },
        {
          opacity: 1,
          yPercent: 0,
          scale: 1,
          duration: 0.55,
          ease: "power3.out",
        },
      );
      if (last && last !== face) {
        gsap.to(last, { opacity: 0, duration: 0.4, delay: 0.15 });
      }
    }
    gsap.fromTo(
      [place, name, role].filter((element) => element !== null),
      { y: 8, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.45, ease: "power3.out", stagger: 0.04 },
    );
  };

  for (const [index, row] of rows.entries()) {
    row.addEventListener("pointerenter", () => {
      show(index);
    });
    row.addEventListener("focus", () => {
      show(index);
    });
    row.addEventListener("click", () => {
      show(index);
    });
  }
  for (const [index, spot] of spots.entries()) {
    spot.addEventListener("pointerenter", () => {
      show(index);
    });
  }
  show(0);

  withMotion(() => {
    // The panel rises, the stage lands, the audience fills its seats from the stage outwards, then each player drops into place in seating order.
    const entrance = buildReveal(section);
    const figure = section.querySelector("[data-stage]");
    if (figure) addBuild(entrance, figure, 0.05);
    entrance
      .from(
        section.querySelectorAll("[data-centre]"),
        {
          scale: 0.6,
          autoAlpha: 0,
          transformOrigin: "50% 50%",
          duration: 0.9,
          ease: "expo.out",
        },
        0.3,
      )
      .from(
        section.querySelectorAll("[data-seat]"),
        {
          scale: 0,
          transformOrigin: "50% 50%",
          duration: 0.4,
          ease: "back.out(3)",
          stagger: { amount: 0.8, from: "random" },
        },
        0.45,
      )
      .from(
        section.querySelectorAll("[data-spot] [data-dot]"),
        {
          y: -26,
          autoAlpha: 0,
          transformOrigin: "50% 50%",
          duration: 0.7,
          ease: "back.out(2.2)",
          stagger: 0.06,
        },
        0.6,
      );
    if (sightline) {
      entrance.from(sightline, { autoAlpha: 0, duration: 0.5 }, ">-0.2");
    }
    playOnScroll(section, entrance);
  }, section);
}
