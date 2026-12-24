// The Hall in the light it stands in: the approved night picture, and a daylight study of the same axis. `end` is where the eye arrives.
import nightTall from "../../../../../public/royal337/hall-tall.webp";
import nightWide from "../../../../../public/royal337/hall.webp";
import dayTall from "./art/hall-day-tall.webp";
import dayWide from "./art/hall-day-wide.webp";
export const hallOf = (light, wide) => (light === "dark" ? { src: wide ? nightWide : nightTall, end: "50% 54%" } : { src: wide ? dayWide : dayTall, end: wide ? "50% 58%" : "50% 59.5%" });
export const printed = word => word.replace(/יהוה/g, "ידו״ד");
