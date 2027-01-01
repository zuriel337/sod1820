import Sod2029Shell from "./Sod2029Shell.jsx";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import { CORE_PUBLIC_LAUNCH_2029 } from "../../lib/publicLaunch2029.js";

export default function HomeFrame2029({ children, composed = true }) {
  return <Sod2029Shell surface="home" pageOwnsEmblem introVariant={composed ? "none" : undefined}
    symbol={<NavigationIcon2029 name="home" />} eyebrow="גלה · עכשיו · המשך"
    title={CORE_PUBLIC_LAUNCH_2029 ? "סוד 1820" : "בית"}
    description={CORE_PUBLIC_LAUNCH_2029 ? "פוסטים, ELS, גימטריה ושיחות הקהילה." : "מה מתגלה עכשיו, מה נפתח בעולם, ואיך ממשיכים מאותה נקודה."}>
    {children}
  </Sod2029Shell>;
}
