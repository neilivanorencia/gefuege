import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

// SplitText copies a date span into every piece it cuts, so the dates are rolled forward before any module can split text, or each copy would get the full date.
import "@/lib/rolling-dates";

// Plugins register once here, so no other module has to.
gsap.registerPlugin(ScrollTrigger, CustomEase, SplitText, Flip);

// The house ease from the Motion Map: every move overshoots a little, then locks into place.
CustomEase.create("lock", "M0,0 C0.18,0 0.12,1.06 0.5,1.04 0.7,1.02 0.8,1 1,1");

// Every tween that sets no ease or duration of its own takes the `lock` ease and 0.64 seconds.
gsap.defaults({ ease: "lock", duration: 0.64 });

// Web fonts change line heights once they load, which moves every trigger position.
document.fonts.addEventListener("loadingdone", () => {
  ScrollTrigger.refresh();
});

// Re-exported from here so every module gets the copy with the plugins and the `lock` ease registered.
export { gsap } from "gsap";
export { Flip } from "gsap/Flip";
export { ScrollTrigger } from "gsap/ScrollTrigger";
export { SplitText } from "gsap/SplitText";
