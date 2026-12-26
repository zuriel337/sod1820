// The plan of the palace, from the map: a space is a building, a family is its floors, a room is a window. One plan for the scene in space and for the drawing.
export const PITCH = 1.3, FLOOR = 2.05, ROW = 6;
// Where a building stands on the hill. The Hall is the keep at the top; what comes after the known places takes the next free ground.
const GROUND = { hall: [0, 6.4, -9], books: [9.2, 3.2, -3], world: [-9.2, 3.2, -3], number: [0, 0, 7.5], posts: [-7.6, 0, 5], people: [7.4, 0, 5.5], study: [13.2, 0, 2] }, FREE = [[-14, 0, 1], [18.6, 0, -4], [-19, 0, -4]];
export function planOf(kingdom) {
  let free = 0; const windows = [], buildings = kingdom.spaces.map(space => {
    // The families with the most rooms carry the others, so the building narrows as it rises. A long family takes two rows.
    const rows = [...space.families].sort((a, b) => b.rooms.length - a.rooms.length).flatMap(family => { const { rooms } = family, n = Math.ceil(rooms.length / ROW), per = Math.ceil(rooms.length / n); return Array.from({ length: n }, (_, i) => ({ family, rooms: rooms.slice(i * per, (i + 1) * per) })); });
    const at = GROUND[space.id] || FREE[free++ % FREE.length], floors = rows.map((r, i) => ({ ...r, y: i * FLOOR + .5, w: Math.max(2.6, ...rows.slice(i).map(q => q.rooms.length * PITCH + 1)), d: 0 }));
    floors.forEach(f => { f.d = Math.max(2.4, f.w * .62); });
    const b = { space, at, floors, w: floors[0]?.w || 2.8, d: floors[0]?.d || 2.8, h: floors.length * FLOOR + .5 };
    floors.forEach(f => f.rooms.forEach((node, i) => { const x = ((f.rooms.length - 1) / 2 - i) * PITCH; windows.push({ node, b, x: at[0] + x, y: at[1] + f.y + .95, z: at[2] + f.d / 2 + .02 }); }));
    if (!floors.length) windows.push({ node: space, b, x: at[0], y: at[1] + 1.4, z: at[2] + 1.42, gate: true });
    return b;
  });
  return { buildings, windows };
}
