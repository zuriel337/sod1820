// The one public reader of the search wall. Until the approved SQL is live the build does not open it, and the place shows examples that say they are examples.
import { PUBLIC_WALL } from "../publicNotice337.js";
export async function readSearchWall({ open = PUBLIC_WALL, sample = () => import("../../components/gauges2029/structurePreview337.js").then(m => m.WALL_ANSWER) } = {}) {
  if (!open) return sample();
  const { supabase } = await import("../supabase.js"), { data, error } = await supabase.rpc("public_search_wall_v1");
  if (error) throw error;
  return data;
}
