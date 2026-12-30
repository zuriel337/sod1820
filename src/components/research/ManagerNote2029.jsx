// 337 · הערת עבודה פנימית. הציבור רואה את הממצא, המקור והקישור; דרגת החוזק, סיבת ההמתנה, המזהים והספירות נשארים למי שמנהל, באותו מקום בדיוק.
// הזכאות היא של החשבון המחובר הקיים. זו תצוגה בלבד: הנתונים עצמם ציבוריים ממילא, ודבר אינו נמחק.
import { useAuth } from "../../lib/AuthContext.jsx";

export const useManagerNotes2029 = () => useAuth()?.isAdmin === true;
export default function ManagerNote2029({ children, instead = null }) { return useManagerNotes2029() ? children : instead; }
