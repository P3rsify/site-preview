// The building: one architectural model with four different sides, drawn in WebGL2 without a library.
// Side 0 Banking (+z), 1 Finance (+x), 2 Operations (-z), 3 Strategy and capital (-x)
(() => {
  const STONE = [0.86, 0.82, 0.74];
  const PALE = [0.92, 0.89, 0.83];
  const GLASS = [0.035, 0.09, 0.07];
  const STEEL = [0.055, 0.15, 0.115];
  const LEAF = [0.15, 0.27, 0.17];
  const MOSS = [0.36, 0.42, 0.29];
  const BRASS = [0.50, 0.30, 0.10];
  const WOOD = [0.36, 0.22, 0.12];

  const FLOORS = 7;
  const FLOOR = 2;
  const HALF = 5;
  const OFFICE = 4; // the floor with her office, at the front corner
  const LIFT = 0.55; // the gap between layers of capital, for real estate debt
  const setback = [0, 0, 1.5, 1.5, 3, 3, 4.5]; // the strategy side steps back as it rises

  // Everything is a box, a cylinder or a ball. Each records where it is, its colour, whether it is a window
  // that lights up, which side's landscape it belongs to (and how late it rises), and its floor.
  function build() {
    const parts = { box: [], cylinder: [], ball: [] };
    const details = { box: [], cylinder: [], ball: [] }; // drawn, but too small or far away to cast shadows
    let landscape = -1;
    let floor = -1;
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lit = () => (random() < 0.42 ? 0.55 + 0.45 * random() : 0);
    const add = (shape, centre, half, angle, colour, side = -1, light = 0) => {
      const late = landscape >= 0 && landscape < 4 ? Math.min(Math.max((-centre[0] - 8.5) / 20, 0), 1) : 0;
      parts[shape].push([...centre, ...half, angle, ...colour, side, light, landscape, late, floor]);
    };
    const box = (x0, x1, y0, y1, z0, z1, colour, side, light) =>
      add('box', [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], 0, colour, side, light);
    const beam = (xa, ya, xb, yb, z, thick, deep, colour) =>
      add('box', [(xa + xb) / 2, (ya + yb) / 2, z], [Math.hypot(xb - xa, yb - ya) / 2, thick / 2, deep / 2], Math.atan2(yb - ya, xb - xa), colour);
    const column = (x, z, y0, y1, r, colour) => add('cylinder', [x, (y0 + y1) / 2, z], [r, (y1 - y0) / 2, r], 0, colour);
    const pipe = (x0, x1, y, z, r, colour) => add('cylinder', [(x0 + x1) / 2, y, z], [r, (x1 - x0) / 2, r], Math.PI / 2, colour);
    const tree = (x, z, y, size, colour = LEAF) => {
      column(x, z, y, y + size, 0.06, BRASS);
      add('ball', [x, y + size * 1.25, z], [size * 0.62, size * 0.7, size * 0.62], 0, colour);
    };

    // Base, with a brass path to a door on every side
    box(-8.5, 8.5, -0.5, 0, -8.5, 8.5, PALE);
    box(-0.7, 0.7, 0, 0.05, 5, 8.5, BRASS);
    box(-0.7, 0.7, 0, 0.05, -8.5, -5, BRASS);
    box(5, 8.5, 0, 0.05, -0.7, 0.7, BRASS);
    box(-8.5, -5, 0, 0.05, -0.7, 0.7, BRASS);

    for (floor = 0; floor < FLOORS; floor++) {
      const f = floor;
      const y = f * FLOOR;
      const x = -HALF + setback[f];
      const below = f ? -HALF + setback[f - 1] : x;
      box(x + 0.7, 4.3, y, y + FLOOR, -4.3, f === OFFICE ? -1.65 : 4.3, GLASS);
      box(below - 0.1, 5.1, y - (f ? 0.14 : 0), y + 0.1, -4.7, f === 1 || f === 2 ? 4.5 : 5.1, STONE);

      // The office's windows, and the brass in front of them, are group 9, so they can open
      const before = parts.box.length;
      // Banking: stone, with round columns at the foot and close-set piers above
      // Her office has one wide window instead: the way in and out
      const wide = (px) => f === OFFICE && px > -1.2 && px < 2.4;
      if (f > 2) for (let px = 5; px >= x - 0.01; px -= 1.25) if (!wide(px)) box(px - 0.2, px + 0.2, y, y + FLOOR, 4.35, 5.02, STONE);
      for (let px = 4.375; px > x + 0.6; px -= 1.25) box(px - (wide(px) ? 0.61 : 0.42), px + (wide(px) ? 0.61 : 0.42), y + 0.3, y + FLOOR - 0.3, 4.3, 4.34, GLASS, 0, lit());

      // Finance: windows behind a brass ledger
      for (let pz = -3.75; pz < 4.4; pz += 1.25) box(4.3, 4.34, y + 0.2, y + FLOOR - 0.25, pz - 0.56, pz + 0.56, GLASS, 1, lit());
      for (let pz = -5; pz <= 5.01; pz += 0.625) box(4.5, 5.14, y, y + FLOOR, pz - 0.05, pz + 0.05, BRASS);
      for (let py = 0.5; py < 2.01; py += 0.5) for (const [from, to] of f === OFFICE ? [[-5, -1.7], [-1.7, 5]] : [[-5, 5]]) {
        box(4.6, 5.1, y + py - 0.04, y + py + 0.04, from, to, BRASS);
      }

      // Operations: a pale wall behind a dark steel frame, with a brass stair and pipes
      box(x + 0.3, 4.95, y, y + FLOOR, -4.4, -4.3, PALE);
      for (let px = 3.75; px > x + 0.9; px -= 2.5) box(px - 0.8, px + 0.8, y + 0.45, y + FLOOR - 0.45, -4.45, -4.4, GLASS, 2, lit());
      for (let px = 5; px >= x - 0.01; px -= 2.5) box(px - 0.13, px + 0.13, y, y + FLOOR, -5.3, -5.04, STEEL);
      box(x, 5.1, y + FLOOR - 0.16, y + FLOOR + 0.1, -5.3, -4.4, STEEL);
      if (f < 6) {
        const out = f % 2 ? 1 : -1;
        beam(3.75 - 1.05 * out, y + 0.1, 3.75 + 1.05 * out, y + FLOOR, -5.8, 0.18, 0.7, BRASS);
        box(2.4, 5.1, y + FLOOR - 0.12, y + FLOOR + 0.1, -6.15, -5.3, STEEL);
      }
      for (let px = 2.5; px - 2.5 >= x - 0.01; px -= 2.5) {
        beam(px - 0.1, y + 0.1, px - 2.4, y + FLOOR - 0.1, -5.2, 0.13, 0.13, STEEL);
        beam(px - 0.1, y + FLOOR - 0.1, px - 2.4, y + 0.1, -5.2, 0.13, 0.13, STEEL);
      }
      for (const px of [1, 1.45]) column(px, -5.6, y, y + FLOOR, 0.16, px > 1.2 ? LEAF : PALE);

      // Strategy and capital: planted terraces behind fine fins
      for (let pz = -4.6; pz < 4.8; pz += 1.84) box(x, x + 0.6, y, y + FLOOR, pz - 0.07, pz + 0.07, PALE);
      for (let pz = -3.68; pz < 4; pz += 1.84) box(x + 0.66, x + 0.7, y + 0.15, y + FLOOR - 0.25, pz - 0.8, pz + 0.8, GLASS, 3, lit());
      if (f === OFFICE) {
        for (const row of parts.box.slice(before)) if (row[2] > -1.7 && (row[10] >= 0 || row[0] > 4.7)) row[12] = 9;
      }
      if (f && x > below) {
        box(below - 0.12, below + 0.04, y - 0.5, y + 0.45, -4.7, 5.1, LEAF);
        box(below + 0.1, x, y + 0.1, y + 0.2, -4.6, 5, MOSS);
        for (const pz of [-3.7, -2.2, 0.4, 2, 3.9]) tree(below + 0.75, pz + random() * 0.5, y + 0.15, 0.75 + random() * 0.45);
      }
    }

    office(parts);

    // Banking's portico
    floor = 0;
    for (let px = -4.4; px <= 4.5; px += 1.76) {
      column(px, 6.3, 0.42, 5.3, 0.36, PALE);
      box(px - 0.48, px + 0.48, 5.3, 5.5, 5.82, 6.78, PALE);
    }
    for (let i = 0; i < 3; i++) box(-5.3, 5.3, i * 0.14, (i + 1) * 0.14, 5, 7.7 - i * 0.35, PALE);
    box(-5.1, 5.1, 5.5, 6.15, 4.4, 6.85, STONE);
    for (let i = 0; i < 9; i++) box(-5.2 + i * 0.56, 5.2 - i * 0.56, 6.15 + i * 0.17, 6.33 + i * 0.17, 4.6, 6.95 - (i ? 0.18 : 0), STONE);

    // Doors
    box(-0.7, 0.7, 0.42, 3, 4.4, 4.7, BRASS);
    box(4.7, 5.3, 0, 1.98, -0.62, 0.62, GLASS);
    box(-1.9, -0.5, 0, 1.75, -4.9, -4.4, BRASS);
    box(-5.05, -4.5, 0, 1.75, -0.7, 0.7, BRASS);

    // Roof
    floor = 6;
    const top = FLOORS * FLOOR;
    const rx = -HALF + setback[6];
    box(rx - 0.08, 5.08, top - 0.1, top + 0.12, -5.08, 5.08, STONE);
    box(rx - 0.1, rx + 0.1, top, top + 0.5, -5.1, 5.1, LEAF);
    box(4.9, 5.14, top, top + 0.5, -5.1, 5.1, BRASS);
    box(rx, 5, top, top + 0.5, 4.9, 5.1, STONE);
    box(rx, 5, top, top + 0.5, -5.3, -4.9, STEEL);
    box(1.2, 3.8, top, top + 0.9, -1.3, 1.3, PALE);
    box(1.5, 3.5, top + 0.9, top + 0.96, -1, 1, BRASS);

    // Solar panels, plant and a handrail
    for (let i = 0; i < 3; i++) for (const z of [-3.9, -2.6, 2.4, 3.7]) box(rx + 1 + i * 1.5, rx + 2.2 + i * 1.5, top + 0.2, top + 0.27, z - 0.45, z + 0.45, GLASS);
    box(4.1, 4.6, top + 0.12, top + 0.6, -0.8, 0.8, STEEL);

    // Glazing bars, and blinds drawn part of the way down some windows
    for (floor = 0; floor < FLOORS; floor++) {
      const y = floor * FLOOR;
      const x = -HALF + setback[floor];
      for (let pz = -3.68; pz < 4; pz += 1.84) {
        if (floor === OFFICE && pz > -1.7) continue;
        box(x + 0.61, x + 0.66, y + 0.15, y + FLOOR - 0.25, pz - 0.03, pz + 0.03, STEEL);
        if (random() < 0.4) box(x + 0.62, x + 0.65, y + 1.1 + random() * 0.4, y + FLOOR - 0.25, pz - 0.76, pz + 0.76, PALE);
      }
      if (floor !== OFFICE) for (let px = 4.375; px > x + 0.6; px -= 1.25) box(px - 0.42, px + 0.42, y + 0.62, y + 0.68, 4.33, 4.38, STEEL);
    }

    // The forecourt: hedges, benches, lamps, and scale figures as on an architect's model
    floor = -1;
    for (const [x0, x1, z0, z1] of [[-8.2, -7.7, -8, -1.4], [5.9, 8.1, 7.7, 8.1], [-8.1, -5.9, 7.9, 8.2], [7.8, 8.2, 1.3, 7.2]]) {
      box(x0 - 0.06, x1 + 0.06, 0, 0.14, z0 - 0.06, z1 + 0.06, STONE);
      box(x0, x1, 0.14, 0.52, z0, z1, LEAF);
    }
    for (const z of [-5.6, -3]) { box(-7.1, -6.7, 0.2, 0.3, z - 0.7, z + 0.7, WOOD); for (const n of [-0.5, 0.5]) box(-7.05, -6.75, 0, 0.2, z + n - 0.06, z + n + 0.06, STEEL); }
    for (const [x, z] of [[-6, 7.4], [6.2, 7.3], [-6.2, -7.6]]) { column(x, z, 0, 1.9, 0.05, STEEL); add('ball', [x, 1.98, z], [0.16, 0.16, 0.16], 0, PALE); }

    // Parts that belong to one service. Each has a group number the shader knows, and a turn in the order they arrive (0 to 1).
    const put = (group, turn, shape, centre, half, colour, level = -1, angle = 0, list = parts) => list[shape].push([...centre, ...half, angle, ...colour, -1, 0, group, turn, level]);
    const cube = (group, turn, x0, x1, y0, y1, z0, z1, colour, level) => put(group, turn, 'box', [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], colour, level);

    // People: most stand, some stroll (group 26)
    const coats = [STEEL, BRASS, LEAF, STONE];
    [[-6.3, 0.9, 0], [-6.6, 1.25, 0], [-5.9, -1.9, 1], [-7.2, -7.2, 0], [-2.2, 8.1, 1], [-1.6, 8.15, 1], [2.6, 8.1, 1], [6.8, 6.3, 0], [7.1, 6, 0], [6.6, 1.9, 1], [-6.9, 6.7, 1]].forEach(([x, z, stroll], i) => {
      const group = stroll ? 26 : -1;
      put(group, i / 11, 'cylinder', [x, 0.36, z], [0.11, 0.36, 0.11], coats[i % 4]);
      put(group, i / 11, 'ball', [x, 0.83, z], [0.1, 0.12, 0.1], [0.45, 0.3, 0.2]);
    });

    // Strategy (group 20): pins on a map, and a brass route to the one worth choosing
    [[-9, 18, 1.5, BRASS], [-27, 0, 1, LEAF], [-18, 9, 1, STEEL], [18, 18, 1, LEAF], [-18, -9, 1, STEEL], [18, 0, 1, LEAF], [0, -18, 1, STEEL]].forEach(([x, z, size, colour], i) => {
      const turn = i ? i / 9 : 0.9;
      put(20, turn, 'cylinder', [x, 1.35 * size - 0.4, z], [0.8 * size, 1.35 * size, 0.8 * size], colour);
      put(20, turn, 'ball', [x, 2.95 * size - 0.4, z], [1.02 * size, 1.02 * size, 1.02 * size], colour);
      put(20, turn, 'cylinder', [x, -0.44, z], [0.5, 0.04, 0.5], i ? PALE : BRASS);
    });
    for (let i = 0; i < 10; i++) {
      const [x, z] = [-9, 8.8 + i * 0.92];
      cube(27, i / 10, x - 0.34, x + 0.34, -0.5, -0.36, z - 0.3, z + 0.3, BRASS);
    }

    // Capital raising (group 21): coins stacking up beside the door
    [3, 6, 10, 15].forEach((count, stack) => {
      for (let i = 0; i < count; i++) {
        const turn = (stack * 2 + i) / 21;
        const [x, z] = [-6.95 + 0.05 * Math.sin(i * 7), 2.9 + stack * 1.42 + 0.05 * Math.cos(i * 5)];
        put(21, turn, 'cylinder', [x, 0.1 + i * 0.2, z], [0.62, 0.085, 0.62], BRASS.map((n) => n * (i % 2 ? 1.35 : 1.1)));
      }
    });

    // Fund design (group 23): the building opens in three places, onto homes, warehouses and offices
    for (const level of [1, 3, 5]) {
      const y = (level + 1) * FLOOR;
      const from = -HALF + setback[level] + 0.1;
      const kind = (level - 1) / 2;
      const [wide, apartX] = [[0.52, 1.6], [0.9, 2.3], [0.45, 1.5]][kind];
      cube(23, 0, from, 4.95, y + 0.1, y + 0.16, -4.6, 4.95, MOSS, level);
      const add = (x0, x1, y0, y1, z0, z1, colour) => cube(23, 0, x0, x1, y + y0, y + y1, z0, z1, colour, level);
      let i = 0;
      for (let x = from + wide + 0.35; x < 4.6; x += apartX, i++) for (const z of [4, 2, 0, -2, -4]) {
        if (kind === 0) { // homes
          add(x - 0.52, x + 0.52, 0.16, 0.85, z - 0.55, z + 0.55, PALE);
          add(x - 0.6, x + 0.6, 0.85, 1, z - 0.63, z + 0.63, BRASS);
          add(x - 0.3, x + 0.3, 1, 1.15, z - 0.33, z + 0.33, BRASS);
          add(x - 0.54, x - 0.5, 0.35, 0.65, z - 0.3, z + 0.3, GLASS);
        } else if (kind === 1) { // warehouses
          add(x - 0.9, x + 0.9, 0.16, 0.85, z - 0.7, z + 0.7, PALE);
          add(x - 0.96, x + 0.96, 0.85, 0.98, z - 0.76, z + 0.76, BRASS);
          for (const n of [-0.35, 0.35]) add(x - 0.94, x - 0.88, 0.16, 0.62, z + n - 0.24, z + n + 0.24, STEEL);
          for (const n of [-0.45, 0.45]) add(x + n - 0.3, x + n + 0.3, 0.16, 0.62, z + 0.68, z + 0.74, STEEL);
        } else { // offices
          const floors = 3 + ((i + z / 2) & 1) * 2;
          for (let f = 0; f < floors; f++) {
            add(x - 0.4, x + 0.4, 0.16 + f * 0.28, 0.36 + f * 0.28, z - 0.4, z + 0.4, GLASS);
            add(x - 0.46, x + 0.46, 0.34 + f * 0.28, 0.44 + f * 0.28, z - 0.46, z + 0.46, PALE);
          }
        }
      }
    }

    // Debt (group 22): a measure beside the building, one length for each layer of capital
    [[0, 6, 0, [0.07, 0.19, 0.145]], [6, 10, 1, [0.36, 0.44, 0.35]], [10, 12, 2, [0.5, 0.3, 0.1]], [12, 14.5, 3, STONE]].forEach(([from, to, layer, colour]) => {
      const lift = layer * LIFT;
      cube(22, layer / 4, 7, 7.9, from + lift + 0.06, to + lift - 0.06, -5.4, -4.6, colour);
      for (const y of [from + 0.06, to - 0.18]) cube(22, layer / 4, 5.5, 7, y + lift, y + lift + 0.12, -5.1, -4.9, colour);
    });

    // Platform (group 4): the site around the crane
    for (const [z, y, colour] of [[4.6, 0, LEAF], [4.6, 1, PALE], [2.4, 0, PALE]]) {
      cube(4, 0.1, 6.1, 7.4, y, y + 0.94, z - 0.95, z + 0.95, colour);
      for (const n of [-0.5, 0.3]) cube(4, 0.1, 7.4, 7.44, y + 0.35, y + 0.7, z + n - 0.2, z + n + 0.2, GLASS);
    }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) cube(4, 0.2, 5.8, 8.1, 0.05 + i * 0.17, 0.18 + i * 0.17, -7.6 + k * 0.42, -7.3 + k * 0.42, i % 2 ? BRASS : WOOD);
    // Bare columns on the floor being built (group 24)
    for (let level = 0; level < FLOORS; level++) {
      const y = level * FLOOR;
      const from = -HALF + setback[level] + 0.4;
      for (let x = 4.7; x > from - 0.1; x -= 1.8) for (const z of [-4.6, -1.5, 1.5, 4.7]) cube(24, 0, x - 0.11, x + 0.11, y, y + 2.6, z - 0.11, z + 0.11, STONE, level);
    }

    // Landscapes: each is laid out as if its side faced the reader, running away to the left
    floor = -1;
    for (landscape = 0; landscape < 4; landscape++) {
      const ground = [PALE, PALE, STONE, MOSS][landscape];
      for (let i = 0; i < 10; i++) box(-8.5 - (i + 1) * 1.9, -8.5 - i * 1.9, -0.5, 0, 0.5, 8.5, ground);

      if (landscape === 0) {
        // A long colonnade
        for (let i = 0; i < 9; i++) {
          const x = -10 - i * 2;
          for (const z of [3, 6]) { column(x, z, 0.28, 2.6, 0.22, PALE); box(x - 0.32, x + 0.32, 2.6, 2.74, z - 0.32, z + 0.32, PALE); }
          box(x - 1, x + 1, 0, 0.14, 2, 7, STONE);
          box(x - 1, x + 1, 0.14, 0.28, 2.3, 6.7, STONE);
          box(x - 1, x + 1, 2.74, 3.15, 2.6, 6.4, STONE);
        }
      } else if (landscape === 1) {
        // Brass columns climbing towards the building
        for (let i = 0; i < 16; i++) {
          const x = -9.6 - i * 1.13;
          const tall = 0.3 + 4.4 * ((15 - i) / 15) ** 1.7;
          box(x - 0.36, x + 0.36, 0, tall, 3.4, 5.6, BRASS);
          box(x - 0.36, x + 0.36, tall, tall + 0.09, 3.4, 5.6, PALE);
        }
        for (let i = 0; i < 10; i++) for (let z = 1.2; z < 8.4; z += 0.8) box(-8.5 - (i + 1) * 1.9, -8.5 - i * 1.9, 0, 0.03, z - 0.02, z + 0.02, BRASS);
      } else if (landscape === 2) {
        // A logistics yard: saw-tooth sheds, containers and a gantry
        for (let i = 0; i < 3; i++) {
          const x = -11.4 - i * 3.3;
          box(x - 1.6, x + 1.6, 0, 1.5, 1.2, 5, PALE);
          for (let k = 0; k < 2; k++) beam(x - 1.6 + k * 1.6, 1.5, x + k * 1.6, 2.15, 3.1, 0.14, 3.8, STEEL);
          for (let k = 0; k < 2; k++) box(x - 1.25 + k * 1.5, x - 0.25 + k * 1.5, 0, 0.95, 5, 5.06, STEEL);
        }
        const paint = [STEEL, BRASS, PALE, LEAF];
        for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) for (let level = 0; level < 1 + ((i + k) % 3); level++)
          box(-20.9 - i * 1.65, -19.4 - i * 1.65, level * 0.62, level * 0.62 + 0.58, 2.6 + k * 1.3, 3.6 + k * 1.3, paint[(i * 3 + k + level) % 4]);
        for (const x of [-19, -26.6]) for (const z of [1.9, 5.9]) box(x - 0.09, x + 0.09, 0, 2.7, z - 0.09, z + 0.09, STEEL);
        for (const x of [-19, -26.6]) box(x - 0.12, x + 0.12, 2.7, 2.95, 1.6, 6.2, STEEL);
        for (const z of [3.2, 4.4]) box(-26.6, -19, 2.95, 3.15, z - 0.09, z + 0.09, STEEL);
        for (let i = 0; i < 4; i++) box(-12 - i * 3.6, -10.6 - i * 3.6, 0.12, 0.72, 6.8, 7.5, i % 2 ? BRASS : STEEL);
        for (let i = 0; i < 9; i++) box(-10.4 - i * 2, -9.6 - i * 2, 0, 0.02, 6.2, 6.3, PALE);
      } else {
        // A park with a brass path and small buildings of different kinds
        for (let i = 0; i < 10; i++) box(-8.5 - (i + 1) * 1.9, -8.5 - i * 1.9, 0, 0.05, 4.2, 4.9, BRASS);
        const plots = [[-11.6, 2.2, 1.3, 2.4], [-15.4, 6.6, 1.1, 1.3], [-18.2, 2.1, 1.5, 1.1], [-22, 6.5, 1.2, 0.8], [-24.6, 2.2, 1, 0.7]];
        plots.forEach(([x, z, w, h], i) => {
          box(x - w, x + w, 0, h, z - 0.9, z + 0.9, i % 2 ? STONE : PALE);
          box(x - w * 0.6, x + w * 0.6, h, h + 0.14, z - 0.6, z + 0.6, i % 2 ? BRASS : LEAF);
        });
        for (let i = 0; i < 34; i++) {
          const x = -9.4 - random() * 15;
          const z = 1 + random() * 7;
          if (Math.abs(z - 4.55) < 0.8 || plots.some(([px, pz, w]) => Math.abs(x - px) < w + 0.5 && Math.abs(z - pz) < 1.4)) continue;
          tree(x, z, 0, 0.55 + random() * 0.5, random() < 0.3 ? MOSS : LEAF);
        }
      }
    }

    // Landscape 4 is a tower crane, for the Services page
    column(7, -3, 0, 0.3, 0.9, STEEL);
    box(6.8, 7.2, 0, 18, -3.2, -2.8, STEEL);
    // Its arm (group 25) swings, with a beam on the hook
    landscape = 25;
    box(-5.5, 11, 18, 18.3, -3.12, -2.88, BRASS);
    box(9.6, 11, 17.2, 18, -3.4, -2.6, STEEL);
    beam(7, 20, -3, 18.3, -3, 0.08, 0.08, STEEL);
    beam(7, 20, 10.6, 18.3, -3, 0.08, 0.08, STEEL);
    box(6.9, 7.1, 18, 20, -3.1, -2.9, STEEL);
    box(6.5, 7.5, 17, 17.9, -2.8, -2.1, PALE);
    for (let x = -5; x < 6; x += 1.1) beam(x, 18.3, x + 0.55, 18.75, -3, 0.07, 0.07, BRASS), beam(x + 0.55, 18.75, x + 1.1, 18.3, -3, 0.07, 0.07, BRASS);
    box(-2.04, -1.96, 14.9, 18, -3.04, -2.96, STEEL);
    beam(-2, 14.9, -3.3, 14.3, -3, 0.05, 0.05, STEEL);
    beam(-2, 14.9, -0.7, 14.3, -3, 0.05, 0.05, STEEL);
    box(-3.6, -0.4, 14, 14.3, -3.15, -2.85, BRASS);

    // The city: pale blocks on a grid of streets, so the building stays the only thing in colour.
    // Group 7. Each part carries its block's number, and the side whose landscape takes its place, if any.
    const inCity = (shape, centre, half, colour, detail) =>
      (detail || Math.hypot(centre[0], centre[2]) > 25 ? details : parts)[shape].push([...centre, ...half, 0, ...colour, -1, 0, 7, strip, -2 - block]);
    const slab = (x, z, w, d, y0, y1, colour, detail) => inCity('box', [x, (y0 + y1) / 2, z], [w / 2, (y1 - y0) / 2, d / 2], colour, detail);
    const shade = (colour, by) => colour.map((n) => n * by);
    let strip = 0;
    let block = 0;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {
      const [cx, cz] = [(i - 4.5) * 9, (j - 4.5) * 9];
      const far = Math.hypot(cx, cz);
      if (far < 9 || far > 42) continue;
      block = i + j * 10;
      const [ax, az] = [Math.abs(cx) < 9 ? 0 : cx, Math.abs(cz) < 9 ? 0 : cz];
      strip = far > 25 ? 0 : ax < 0 && cz === 4.5 ? 1 : az > 0 && cx === 4.5 ? 2 : ax > 0 && cz === -4.5 ? 3 : az < 0 && cx === -4.5 ? 4 : 0;
      slab(cx, cz, 8, 8, -0.5, -0.38, PALE);
      const leafy = (x, z, size) => {
        inCity('cylinder', [x, -0.38 + size * 0.5, z], [0.04, size * 0.5, 0.04], BRASS);
        inCity('ball', [x, -0.38 + size * 1.2, z], [size * 0.55, size * 0.6, size * 0.55], random() < 0.35 ? MOSS : LEAF);
      };
      const kind = random();
      if (kind < 0.13) {
        // A square with paths and trees
        slab(cx, cz, 7.2, 7.2, -0.38, -0.34, MOSS);
        slab(cx, cz, 0.6, 7.2, -0.34, -0.32, PALE);
        slab(cx, cz, 7.2, 0.6, -0.34, -0.32, PALE);
        for (let n = 0; n < 20; n++) {
          const [x, z] = [random() * 6.4 - 3.2, random() * 6.4 - 3.2];
          if (Math.abs(x) > 0.6 && Math.abs(z) > 0.6) leafy(cx + x, cz + z, 0.7 + random() * 0.6);
        }
      } else {
        // Two to four buildings, taller further out so they stand behind the model
        const split = random() < 0.5;
        const plots = kind < 0.4 ? [[-2, 0, 3.4, 7.2], [2, 0, 3.4, 7.2]] : kind < 0.6 ? [[0, -2, 7.2, 3.4], [-2, 2, 3.4, 3.4], [2, 2, 3.4, 3.4]] : [[-2, -2, 3.4, 3.4], [2, -2, 3.4, 3.4], [-2, 2, 3.4, 3.4], [2, 2, 3.4, 3.4]];
        for (const plot of plots) {
          const [px, pz, w, d] = split ? [plot[1], plot[0], plot[3], plot[2]] : plot;
          const [x, z] = [cx + px, cz + pz];
          const high = far > 28 ? 1.3 : 0.85;
          const floors = Math.round((3 + random() * 6) * (far > 28 ? 0.75 : 0.85));
          const tone = shade(STONE, 0.86 + random() * 0.16);
          const step = random() < 0.4 ? Math.ceil(floors * 0.6) : 99;
          for (let f = 0; f < floors; f++) {
            const inset = f >= step ? 0.55 : 0;
            const [y, fw, fd] = [-0.38 + f * high, w - inset * 2, d - inset * 2];
            slab(x, z, fw - 0.24, fd - 0.24, y, y + high - 0.1, shade(STONE, 0.42)); // stops inside the slab above, so the two never share a surface
            slab(x, z, fw, fd, y + high - 0.2, y + high, tone);
            // Window piers, only where they are near enough to see
            if (far < 26) {
              for (let n = Math.round(fw / 0.6), i = 1, a; (a = (i / n - 0.5) * fw), i < n; i++) slab(x + a, z, 0.14, fd - 0.04, y, y + high - 0.2, tone, true);
              for (let n = Math.round(fd / 0.6), i = 1, a; (a = (i / n - 0.5) * fd), i < n; i++) slab(x, z + a, fw - 0.04, 0.14, y, y + high - 0.2, tone, true);
            }
          }
          const top = -0.38 + floors * high;
          const inset = floors > step ? 0.55 : 0;
          if (random() < 0.4) {
            slab(x, z, w - inset * 2 - 0.4, d - inset * 2 - 0.4, top, top + 0.06, MOSS);
          } else {
            slab(x + w * 0.12, z - d * 0.1, w * 0.3, d * 0.3, top, top + 0.45, PALE);
            slab(x - w * 0.18, z + d * 0.15, w * 0.16, d * 0.16, top, top + 0.25, tone);
          }
        }
      }
      // Street trees and traffic
      for (let n = 0; n < 5; n++) {
        if (random() < 0.7) leafy(cx - 3.2 + n * 1.6, cz + 3.86, 0.42 + random() * 0.2);
        if (random() < 0.7) leafy(cx + 3.86, cz - 3.2 + n * 1.6, 0.42 + random() * 0.2);
      }
      for (let n = 0; n < 3; n++) {
        const paint = [STEEL, BRASS, PALE, LEAF][Math.floor(random() * 4)];
        const along = random() * 7 - 3.5;
        const [x, z, w, d] = n % 2 ? [cx + 4.3 + 0.35 * (n > 1), cz + along, 0.24, 0.55] : [cx + along, cz + 4.3 + 0.35 * (n > 1), 0.55, 0.24];
        // Parked cars; the ones that drive are below
        slab(x, z, w, d, -0.46, -0.32, paint);
        slab(x, z, w * 0.7, d * 0.7, -0.32, -0.23, GLASS, true);
      }
    }
    // Traffic (groups 28 along x, 29 along z), keeping to its side of the road. Its turn is where on the road it starts.
    for (let n = 0; n < 56; n++) {
      const alongX = n % 2;
      const way = random() < 0.5 ? 1 : -1;
      const road = [-27, -18, -9, 9, 18, 27][n % 6] + way * (alongX ? 0.24 : -0.24);
      const paint = [STEEL, BRASS, PALE, LEAF, STONE][Math.floor(random() * 5)];
      const start = random();
      const long = random() < 0.2 ? 0.55 : 0.32;
      for (const [size, y0, y1, colour] of [[1, -0.46, -0.27, paint], [0.65, -0.27, -0.14, GLASS]]) {
        const [a, b] = [long * size, 0.15 * (size < 1 ? 0.85 : 1)];
        put(28 + (alongX ? 0 : 1), start, 'box', [alongX ? 0 : road, (y0 + y1) / 2, alongX ? road : 0], [alongX ? a : b, (y1 - y0) / 2, alongX ? b : a], colour, way, 0, details);
      }
    }
    return [parts, details];
  }

  // Her office: group 8, lit from inside. A metre is about 0.6 here.
  function office(parts) {
    const y = OFFICE * FLOOR + 0.1;
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const put = (shape, centre, half, colour, glow = 0, angle = 0) => parts[shape].push([...centre, ...half, angle, ...colour, -1, glow, 8, 0, OFFICE]);
    const box = (x0, x1, y0, y1, z0, z1, colour, glow) =>
      put('box', [(x0 + x1) / 2, y + (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], colour, glow);
    const post = (x, z, y0, y1, r, colour, glow) => put('cylinder', [x, y + (y0 + y1) / 2, z], [r, (y1 - y0) / 2, r], colour, glow);
    const ball = (x, h, z, r, colour, glow) => put('ball', [x, y + h, z], [r, r, r], colour, glow);
    const [left, right, back, front, top] = [-1.3, 4.3, -1.6, 4.3, 1.74];
    const bright = (by) => PALE.map((n) => n * by); // walls and ceiling get little light of their own

    // Boards, ceiling, back wall, and frames round the windows
    for (let x = left; x < right - 0.01; x += 0.28) box(x + 0.004, x + 0.276, 0, 0.02, back, front - 0.05, WOOD.map((n) => n * (1 + random() * 0.35)));
    box(left, right, top, top + 0.02, back, front, bright(1.75));
    box(left, right, 0, top, back - 0.05, back, bright(1.3));
    box(left, right, 0, 0.09, back, back + 0.03, STONE);
    box(left, right, 0, 0.2, front - 0.04, front, PALE);
    box(left, right, 1.6, top + 0.1, front - 0.04, front, PALE);
    for (let z = back; z < front; z += 0.625) if (Math.round((z + 1.6) / 0.625) % 2 === 0) box(right - 0.05, right, 0, top, z + 0.29, z + 0.43, STEEL);
    for (const z of [-0.92, 0.92, 2.76]) box(left, left + 0.05, 0, top, z - 0.12, z + 0.12, STEEL);
    box(right - 0.05, right, 0, 0.1, back, front, STEEL);
    box(right - 0.05, right, 1.6, top, back, front, STEEL);

    // Bookshelves
    const [s0, s1, deep] = [2.05, 4.1, back + 0.26];
    box(s0, s1, 0.02, 1.56, back, back + 0.03, WOOD);
    for (const x of [s0, (s0 + s1) / 2, s1]) box(x - 0.018, x + 0.018, 0.02, 1.56, back, deep, WOOD);
    for (let h = 0.04; h < 1.6; h += 0.304) box(s0, s1, h, h + 0.025, back, deep, WOOD);
    for (let shelf = 0; shelf < 5; shelf++) for (const from of [s0, (s0 + s1) / 2]) {
      for (let x = from + 0.03; x < from + 0.93;) {
        const w = 0.022 + random() * 0.03;
        const tall = 0.15 + random() * 0.09;
        const kind = random();
        if (kind > 0.86) { x += 0.12; continue; }
        const book = [LEAF, BRASS, STONE, STEEL, MOSS, PALE][Math.floor(random() * 6)];
        box(x, x + w, 0.065 + shelf * 0.304, 0.065 + shelf * 0.304 + tall, back + 0.03, back + 0.16 + random() * 0.05, book);
        x += w + 0.004;
      }
    }

    // A picture of a skyline
    box(1.3, 1.88, 0.86, 1.4, back, back + 0.03, BRASS);
    box(1.33, 1.85, 0.89, 1.37, back + 0.03, back + 0.035, PALE);
    [0.16, 0.3, 0.22, 0.12].forEach((h, i) => box(1.38 + i * 0.11, 1.47 + i * 0.11, 0.95, 0.95 + h, back + 0.035, back + 0.04, [MOSS, LEAF, BRASS, MOSS][i]));

    // A clock; its hands (turn 1 and 2) keep time while the page moves
    const wall = (r, z, colour, glow) => { for (let i = 0; i < 6; i++) put('box', [1.08, y + 1.22, back + z], [r, r * 0.268, 0.008], colour, glow, (i * Math.PI) / 6); };
    wall(0.115, 0.012, BRASS);
    wall(0.1, 0.022, PALE);
    parts.box.push([1.08, y + 1.22, back + 0.034, 0.007, 0.033, 0.003, 0, ...STEEL, -1, 0, 8, 1, OFFICE], [1.08, y + 1.22, back + 0.042, 0.005, 0.044, 0.003, 0, ...BRASS, -1, 0, 8, 2, OFFICE]);
    // A low cabinet with a trailing plant, under the picture
    box(0.35, 1.25, 0.06, 0.42, back + 0.02, back + 0.3, WOOD.map((n) => n * 1.3));
    box(0.79, 0.81, 0.09, 0.39, back + 0.3, back + 0.305, BRASS);
    post(0.55, back + 0.16, 0.42, 0.53, 0.05, STONE);
    for (let i = 0; i < 5; i++) ball(0.55 + Math.cos(i * 2.2) * 0.05, 0.57 + (i % 3) * 0.035, back + 0.16 + Math.sin(i * 2.2) * 0.05, 0.05, i % 2 ? LEAF : MOSS);
    for (let i = 0; i < 3; i++) box(0.92, 1.18 - i * 0.02, 0.42 + i * 0.03, 0.447 + i * 0.03, back + 0.07, back + 0.24, [STEEL, BRASS, STONE][i]);
    // A mug and pens on the desk, cushions on the chairs, an open book on the table
    post(3.18, -0.12, 0.465, 0.52, 0.022, STONE);
    post(2.64, -0.42, 0.465, 0.54, 0.02, STEEL);
    for (const n of [-0.008, 0.008]) post(2.64 + n, -0.42 + n, 0.54, 0.585, 0.004, BRASS);
    for (const [x, way] of [[1.75, 1], [3.1, -1]]) box(x - 0.13 * way - 0.03, x - 0.13 * way + 0.03, 0.27, 0.46, 1.33, 1.53, way > 0 ? BRASS : LEAF);
    box(2.33, 2.4, 0.265, 0.274, 1.5, 1.6, PALE);
    box(2.405, 2.475, 0.265, 0.274, 1.5, 1.6, PALE);

    // Desk with a laptop, papers, a lamp and a small model of the building
    box(2.1, 3.65, 0.43, 0.465, -0.55, 0.12, WOOD.map((n) => n * 1.5));
    for (const x of [2.16, 3.59]) box(x - 0.02, x + 0.02, 0.02, 0.43, -0.5, 0.07, STEEL);
    box(2.18, 3.57, 0.2, 0.43, -0.5, -0.48, STEEL);
    box(2.75, 3.05, 0.465, 0.475, -0.42, -0.22, STONE);
    box(2.75, 3.05, 0.475, 0.66, -0.22, -0.21, STEEL);
    box(2.765, 3.035, 0.485, 0.65, -0.221, -0.22, LEAF); // the side she sees
    for (let i = 0; i < 4; i++) box(2.775, 3.025, 0.475, 0.478, -0.375 + i * 0.03, -0.352 + i * 0.03, STEEL); // keys
    box(2.36, 2.56, 0.465, 0.472, -0.4, -0.12, PALE);
    box(2.4, 2.6, 0.472, 0.478, -0.36, -0.08, PALE);
    for (let i = 0; i < 4; i++) box(3.28 + i * 0.025, 3.5, 0.465 + i * 0.06, 0.52 + i * 0.06, -0.16, 0.04, i % 2 ? LEAF : BRASS);
    post(2.25, -0.38, 0.465, 0.82, 0.008, BRASS);
    post(2.25, -0.38, 0.465, 0.48, 0.05, BRASS);
    post(2.25, -0.38, 0.78, 0.9, 0.085, PALE, 0.9);
    // Her chair
    box(2.72, 3.08, 0.26, 0.31, -1.02, -0.68, LEAF);
    box(2.72, 3.08, 0.31, 0.78, -1.06, -1, LEAF);
    post(2.9, -0.85, 0.04, 0.26, 0.02, STEEL);
    post(2.9, -0.85, 0.02, 0.05, 0.16, STEEL);

    // Two armchairs and a low table, for visitors
    box(1.35, 3.5, 0.02, 0.028, 0.55, 2.35, LEAF);
    box(1.4, 3.45, 0.028, 0.031, 0.6, 2.3, MOSS);
    for (const [x, way] of [[1.75, 1], [3.1, -1]]) {
      const [a, b] = way > 0 ? [x - 0.25, x - 0.17] : [x + 0.17, x + 0.25];
      box(x - 0.25, x + 0.25, 0.12, 0.27, 1.18, 1.68, STONE);
      box(a, b, 0.27, 0.56, 1.18, 1.68, STONE);
      box(x - 0.25, x + 0.25, 0.27, 0.38, 1.18, 1.25, STONE);
      box(x - 0.25, x + 0.25, 0.27, 0.38, 1.61, 1.68, STONE);
      for (const z of [1.23, 1.63]) for (const leg of [-0.2, 0.2]) post(x + leg, z, 0.03, 0.12, 0.014, BRASS);
    }
    post(2.42, 1.43, 0.24, 0.265, 0.21, WOOD.map((n) => n * 1.4));
    post(2.42, 1.43, 0.03, 0.24, 0.02, BRASS);
    post(2.42, 1.43, 0.03, 0.045, 0.12, BRASS);
    post(2.36, 1.38, 0.265, 0.31, 0.025, PALE);
    post(2.5, 1.47, 0.265, 0.31, 0.025, PALE);
    // Pendant lamp and plants
    post(2.42, 1.43, 1.3, top, 0.006, STEEL);
    post(2.42, 1.43, 1.16, 1.31, 0.17, PALE, 0.8);
    for (const [x, z, size] of [[3.98, -0.75, 1], [1.8, -1.35, 0.8], [3.95, 2.7, 0.9]]) {
      post(x, z, 0.02, 0.2 * size, 0.1 * size, PALE);
      post(x, z, 0.2 * size, 0.5 * size, 0.012, BRASS);
      for (let i = 0; i < 6; i++) ball(x + Math.cos(i * 2.1) * 0.09 * size, (0.5 + i * 0.075) * size, z + Math.sin(i * 2.1) * 0.09 * size, (0.15 - i * 0.012) * size, i % 2 ? LEAF : [0.2, 0.36, 0.2]);
    }
  }

  // Unit shapes: corner then normal, six numbers a point
  function shapes() {
    const box = [];
    for (let axis = 0; axis < 3; axis++) for (const sign of [-1, 1]) {
      const corner = (u, v) => { const c = [0, 0, 0]; c[axis] = sign; c[(axis + 1) % 3] = u * sign; c[(axis + 2) % 3] = v; return c; };
      const normal = [0, 0, 0]; normal[axis] = sign;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) box.push(...corner(u, v), ...normal);
    }
    const cylinder = [];
    const AROUND = 18;
    for (let i = 0; i < AROUND; i++) {
      const [a, b] = [i, i + 1].map((n) => (n / AROUND) * Math.PI * 2);
      const [p, q] = [a, b].map((t) => [Math.sin(t), Math.cos(t)]);
      for (const [[x, z], y] of [[p, -1], [q, -1], [q, 1], [p, -1], [q, 1], [p, 1]]) cylinder.push(x, y, z, x, 0, z);
      for (const y of [-1, 1]) for (const [x, z] of y > 0 ? [[0, 0], p, q] : [[0, 0], q, p]) cylinder.push(x, y, z, 0, y, 0);
    }
    const ball = [];
    const [RINGS, SLICES] = [6, 9];
    const point = (r, s) => {
      const [a, b] = [(r / RINGS) * Math.PI, (s / SLICES) * Math.PI * 2];
      return [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)];
    };
    for (let r = 0; r < RINGS; r++) for (let s = 0; s < SLICES; s++) {
      const [a, b, c, d] = [point(r, s), point(r + 1, s), point(r + 1, s + 1), point(r, s + 1)];
      for (const v of [a, b, c, a, c, d]) ball.push(...v, ...v);
    }
    return { box, cylinder, ball };
  }

  // Column-major 4x4 helpers
  const multiply = (a, b) => {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    }
    return out;
  };
  const normalise = (v) => { const l = Math.hypot(...v); return v.map((n) => n / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function lightMatrix(d, centre, reach) {
    const right = normalise(cross(Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], d));
    const up = cross(d, right);
    const row = (v, s) => [v[0] * s, v[1] * s, v[2] * s, -s * (v[0] * centre[0] + v[1] * centre[1] + v[2] * centre[2])];
    const [a, b, c] = [row(right, 1 / reach), row(up, 1 / reach), row(d, -1 / reach)];
    return new Float32Array([a[0], b[0], c[0], 0, a[1], b[1], c[1], 0, a[2], b[2], c[2], 0, a[3], b[3], c[3], 1]);
  }

  // The light for each time of day; html[data-time] says which.
  // sun, indoors: where it comes from outside and in her office; sunlight, skylight, shade, room: their colours; lit: how brightly the windows show
  const LIGHTS = {
    morning: { sun: [-0.8, 0.4, 0.56], indoors: [0.8, 0.25, 0.02], sunlight: [1, 0.83, 0.62], skylight: [0.43, 0.475, 0.51], shade: [0.08, 0.085, 0.09], room: [0.275, 0.27, 0.25], lit: 0 },
    day: { sun: [-0.62, 0.72, 0.62], indoors: [0.8, 0.33, 0.22], sunlight: [0.86, 0.81, 0.71], skylight: [0.42, 0.455, 0.47], shade: [0.075, 0.07, 0.06], room: [0.27, 0.255, 0.22], lit: 0 },
    evening: { sun: [0.82, 0.36, 0.5], indoors: [0.8, 0.2, 0.32], sunlight: [0.95, 0.66, 0.27], skylight: [0.3, 0.325, 0.36], shade: [0.055, 0.055, 0.055], room: [0.165, 0.145, 0.115], lit: 1 },
  };

  const SKY = 24;
  const VERTEX = `#version 300 es
    layout(location=0) in vec3 corner; layout(location=1) in vec3 facing;
    layout(location=2) in vec3 centre; layout(location=3) in vec3 half_; layout(location=4) in float angle;
    layout(location=5) in vec3 colour; layout(location=6) in vec2 window_;
    layout(location=7) in vec2 landscape; layout(location=8) in float level;
    uniform mat4 view; uniform float grow[8];
    uniform float reach; uniform float clock, flood, apart, stack, built, inside, lit; uniform vec2 toward;
    out vec3 vPos; out vec3 vNormal; out vec3 vColour; out float vGlow; out float vFade; out float vIndoor;
    void main() {
      float c = cos(angle), s = sin(angle);
      mat3 spin = mat3(c, s, 0., -s, c, 0., 0., 0., 1.);
      if (landscape.x == 8. && landscape.y > 0.) { // clock hands turn about one end
        float a = landscape.y < 2. ? .9 - clock * .03 : -.6 - clock * .35;
        spin = mat3(cos(a), sin(a), 0., -sin(a), cos(a), 0., 0., 0., 1.);
      }
      vec3 p = centre + spin * ((corner + vec3(0., landscape.x == 8. && landscape.y > 0. ? .8 : 0., 0.)) * half_);
      vec3 n = normalize(spin * (facing / half_));
      vColour = colour;

      vFade = 1.;
      if (landscape.x == 7.) {
        // City blocks lie low between the reader and the building, and stand up behind it
        float number = -level - 2.;
        vec2 block = (vec2(mod(number, 10.), floor(number / 10.)) - 4.5) * 9.;
        float up = mix(1., .1, smoothstep(-.45, .3, dot(normalize(block), toward)));
        up = mix(up, 1., smoothstep(.75, 1., inside)); // seen from the office, it is all standing
        if (landscape.y > 0.) up *= 1. - smoothstep(0., .6, grow[int(landscape.y) - 1]);
        p.y = -.5 + (p.y + .5) * up;
        p *= step(.001, up);
        vFade = 1. - smoothstep(20. + 14. * reach, 40. + 4. * reach, length(p.xz));
      } else if (landscape.x >= 0. && landscape.x < 5.) {
        // Rises out of the table, nearest the building first
        int which = int(landscape.x);
        float up = smoothstep(landscape.y * .6, landscape.y * .6 + .4, grow[which]);
        p = vec3(centre.x + (p.x - centre.x) * min(up * 2., 1.), p.y * up, centre.z + (p.z - centre.z) * min(up * 2., 1.));
        float t = which < 4 ? landscape.x * 1.5707963 : 0.;
        mat3 quarter = mat3(cos(t), 0., -sin(t), 0., 1., 0., sin(t), 0., cos(t));
        p = quarter * p;
        n = quarter * n;
      }
      // Parts for one service: each arrives in its turn, a little after the one before
      if (landscape.x >= 20.) {
        int kind = int(landscape.x);
        float amount = kind == 20 || kind == 27 ? grow[5] : kind == 21 ? grow[6] : kind == 22 ? grow[7] : 1.;
        float up = kind == 27 ? step(landscape.y * .5 + .4, amount * .92) : smoothstep(landscape.y * .6, landscape.y * .6 + .4, amount);
        if (kind == 20) { // pins narrow to a point, and drop onto the map
          if (half_.y > .1 && abs(n.y) < 1.01 && corner.y < 1.01 && half_.x < half_.y) p.xz = mix(centre.xz, p.xz, mix(.12, 1., corner.y * .5 + .5));
          if (half_.y > .1) p.y += (1. - up) * 9. + (landscape.y > .8 ? .22 * (1. - cos(clock * 1.1)) : 0.);
        } else if (kind == 21) p.y += (1. - up) * 5.;
        else if (kind == 22) p.y *= up;
        else if (kind == 23) { // held inside the floors
          float base = (level + 1.) * ${FLOOR.toFixed(1)};
          up = smoothstep(.6, 2.2, apart);
          p.y = base + (p.y - base) * up;
        } else if (kind == 24) up = step(.02, built - level) * (1. - smoothstep(.7, .95, built - level)) * step(.5, grow[4]);
        else if (kind == 25) {
          up = smoothstep(0., .4, grow[4]);
          p.y = p.y * up + (centre.y < 15.6 ? .5 * (1. - cos(clock * .5)) : 0.);
          float a = .3 * sin(clock * .3) + (built - 3.45) * .16;
          mat2 slew = mat2(cos(a), sin(a), -sin(a), cos(a));
          p.xz = vec2(7., -3.) + slew * (p.xz - vec2(7., -3.));
          n.xz = slew * n.xz;
        } else if (kind == 26) p.x += (centre.z > 7. ? .9 : .25) * sin(clock * .35 + landscape.y * 6.) - (centre.z > 7. ? .9 : .25) * sin(landscape.y * 6.);
        else if (kind >= 28) {
          float road = mod(landscape.y * 78. + level * clock * 1.5, 78.) - 39.;
          if (kind == 28) p.x += road; else p.z += road;
          vFade = 1. - smoothstep(20., 38., length(p.xz));
        }
        p = mix(centre, p, step(.001, up));
        if (up < .001) p = vec3(0., -.4, 0.);
      }
      // The office windows slide up as the reader comes close
      if (landscape.x == 9.) {
        float open = smoothstep(.2, .5, inside);
        p.y = mix(p.y, centre.y + half_.y, open);
        p = mix(p, centre, step(.999, open));
      }
      vIndoor = landscape.x == 8. ? 1. : 0.;
      if (level >= 0. && landscape.x < 28. && landscape.x != 24.) {
        // Floors can be built up, lifted apart or coloured as layers
        float done = clamp(built - level, 0., 1.);
        float base = level * ${FLOOR.toFixed(1)};
        float open = step(1.5, level) + step(3.5, level) + step(5.5, level);
        p.y = base + (p.y - base) * done + apart * open * (1. + .025 * sin(clock * .8));
        p.y += stack * ${LIFT} * (step(2.5, level) + step(4.5, level) + step(5.5, level));
        p.xz *= step(landscape.x == 8. ? .999 : .001, done); // the office furnishes itself once its floor is finished
        vec3 layer = level < 3. ? vec3(.07, .19, .145) : level < 5. ? vec3(.36, .44, .35) : level < 6. ? vec3(.5, .3, .1) : vec3(.92, .89, .83);
        vColour = mix(vColour, layer, smoothstep(level * .1, level * .1 + .4, stack) * step(colour.g, colour.r * 1.1)); // from the ground up
      }
      vPos = p;
      vNormal = n;
      vGlow = landscape.x == 8. ? window_.y : window_.x < 0. ? 0. : smoothstep(level * .1, level * .1 + .4, flood) * (.45 + .5 * window_.y); // floor by floor
      if (window_.x >= 0. && landscape.x != 8.) vGlow = max(vGlow, lit * 1.15 * window_.y); // lamps on, here and there
      if (landscape.x == 9. && window_.x == 0.) vGlow = max(vGlow, .5); // her window at the front is always lit
      gl_Position = view * vec4(p, 1.);
    }`;
  const DEPTH_FRAGMENT = `#version 300 es
    precision mediump float; void main() {}`;
  // Sunlight casts one sharp shadow; 24 sky directions give the soft shading in corners and under slabs
  const LIGHT = `#version 300 es
    precision highp float; precision highp sampler2DShadow; precision highp sampler2DArrayShadow;
    in vec3 vPos; in vec3 vNormal; in vec3 vColour; in float vGlow; in float vFade; in float vIndoor;
    uniform sampler2DShadow sunMap; uniform sampler2DArrayShadow skyMap;
    uniform mat4 sunView; uniform vec3 sun; uniform mat4 skyView[${SKY}]; uniform vec3 sky[${SKY}];
    uniform vec4 around; // centre and reach of the lit area
    out vec4 colour;
    float sunlight(vec3 n) {
      float facing = dot(n, sun);
      if (facing <= 0.) return 0.;
      vec3 q = (sunView * vec4(vPos + n * .0033 * around.w, 1.)).xyz * .5 + .5;
      if (any(greaterThan(abs(q - .5), vec3(.499)))) return facing;
      float sum = 0.;
      for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++)
        sum += texture(sunMap, vec3(q.xy + vec2(x, y) * .0006, q.z - .0012));
      return facing * sum / 9.;
    }
    float skylight(vec3 n) {
      float sum = 0.;
      for (int i = 0; i < ${SKY}; i++) {
        float facing = dot(n, sky[i]);
        if (facing <= 0.) continue;
        vec3 q = (skyView[i] * vec4(vPos + n * .006 * around.w, 1.)).xyz * .5 + .5;
        sum += facing * (any(greaterThan(abs(q - .5), vec3(.498))) ? 1. : texture(skyMap, vec4(q.xy, float(i), q.z - .003)));
      }
      return sum / ${(SKY / 2).toFixed(1)};
    }
    vec3 display(vec3 c) { return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
  `;
  const BUILDING = `${LIGHT}
    uniform vec3 sunlit, skylit, shade, room; uniform float lit;
    float lamp(vec3 n, vec3 at) { vec3 d = at - vPos; return (.35 + .65 * max(dot(n, normalize(d)), 0.)) / (1. + 2.2 * dot(d, d)); }
    void main() {
      vec3 n = normalize(vNormal);
      vec3 light = sunlight(n) * sunlit + skylight(n) * skylit + shade + vIndoor * room;
      if (vIndoor * lit > 0.) light += lit * vec3(.95, .62, .28) * (lamp(n, vec3(2.42, ${(OFFICE * FLOOR + 1.25).toFixed(2)}, 1.43)) + .5 * lamp(n, vec3(2.25, ${(OFFICE * FLOOR + 0.9).toFixed(2)}, -.38)));
      colour = vec4(display(vColour * light + vGlow * vec3(.72, .42, .13)), 1.) * vFade;
    }`;
  // The table the model stands on is the page itself, so only its shadow is drawn
  const GROUND = `${LIGHT}
    void main() {
      vec3 up = vec3(0., 1., 0.);
      float light = sunlight(up) / max(sun.y, .01) * .55 + skylight(up) * .45;
      float edge = 1. - smoothstep(.5, .78, length(vPos.xz - around.xz) / around.w);
      float shade = (1. - clamp(light, 0., 1.)) * .5 * edge;
      colour = vec4(vec3(.11, .14, .125) * shade, shade);
    }`;

  window.createModel = async (canvas, { preserve = false } = {}) => {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: preserve });
    if (!gl) return null;

    const program = (vertex, fragment) => {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].forEach(([type, source]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(p, shader);
      });
      gl.linkProgram(p);
      // Asking for a location is slow, so each is looked up once
      const known = {};
      return { p, at: (name) => (known[name] ??= gl.getUniformLocation(p, name)) };
    };
    const depth = program(VERTEX, DEPTH_FRAGMENT);
    const building = program(VERTEX, BUILDING);
    const ground = program(VERTEX, GROUND);
    const programs = [depth, building, ground];

    // Let the graphics driver compile in the background where it can, so the page never freezes
    const background = gl.getExtension('KHR_parallel_shader_compile');
    while (background && !gl.isContextLost() && !programs.every(({ p }) => gl.getProgramParameter(p, background.COMPLETION_STATUS_KHR))) {
      await new Promise((done) => setTimeout(done, 16));
    }
    if (!programs.every(({ p }) => gl.getProgramParameter(p, gl.LINK_STATUS))) return null;

    // Each shape is stored once and drawn many times
    const instanced = (points, rows) => {
      const array = gl.createVertexArray();
      gl.bindVertexArray(array);
      const attribute = (data, layout, divisor) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        const stride = layout.reduce((sum, [, size]) => sum + size, 0) * 4;
        let offset = 0;
        layout.forEach(([index, size]) => {
          gl.enableVertexAttribArray(index);
          gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride, offset);
          gl.vertexAttribDivisor(index, divisor);
          offset += size * 4;
        });
      };
      attribute(points, [[0, 3], [1, 3]], 0);
      attribute(rows.flat(), [[2, 3], [3, 3], [4, 1], [5, 3], [6, 2], [7, 2], [8, 1]], 1);
      return () => { gl.bindVertexArray(array); gl.drawArraysInstanced(gl.TRIANGLES, 0, points.length / 6, rows.length); };
    };
    // Set up in short steps, so taps and scrolling are not held up
    const breathe = () => new Promise((done) => setTimeout(done));
    await breathe();

    // Ask for every location now: once drawing has started, each question waits for the graphics card to catch up
    for (const { p, at } of programs) {
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) at(gl.getActiveUniform(p, i).name.replace('[0]', ''));
    }
    await breathe();

    const unit = shapes();
    const [drawParts, drawDetails] = build().map((list) => Object.entries(list).map(([shape, rows]) => instanced(unit[shape], rows)));
    const drawSolid = () => drawParts.forEach((draw) => draw());
    const drawBuilding = () => [...drawParts, ...drawDetails].forEach((draw) => draw());
    const drawGround = instanced(unit.box, [[0, -0.51, 0, 40, 0.001, 40, 0, 0, 0, 0, -1, 0, -1, 0, -1]]);

    await breathe();

    const depthTexture = (target, unit, size, layers) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(target, texture);
      if (layers) gl.texStorage3D(target, 1, gl.DEPTH_COMPONENT16, size, size, layers);
      else gl.texStorage2D(target, 1, gl.DEPTH_COMPONENT24, size, size);
      gl.texParameteri(target, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    };
    const SUN_SIZE = 2048;
    const SKY_SIZE = 512;
    const sunMap = depthTexture(gl.TEXTURE_2D, 0, SUN_SIZE);
    const skyMap = depthTexture(gl.TEXTURE_2D_ARRAY, 1, SKY_SIZE, SKY);
    const target = gl.createFramebuffer();

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    const sky = [];
    for (let i = 0; i < SKY; i++) {
      const y = 0.06 + 0.92 * ((i + 0.5) / SKY);
      const angle = i * 2.39996;
      const r = Math.sqrt(1 - y * y);
      sky.push([Math.cos(angle) * r, y, Math.sin(angle) * r]);
    }
    const skyViews = new Float32Array(16 * SKY);
    for (const { p, at } of [building, ground]) {
      gl.useProgram(p);
      gl.uniform1i(at('sunMap'), 0);
      gl.uniform1i(at('skyMap'), 1);
      gl.uniform3fv(at('sky'), sky.flat());
    }
    await breathe();

    const focal = (degrees) => 1 / Math.tan((degrees * Math.PI) / 360);
    const time = LIGHTS[document.documentElement.dataset.time] ?? LIGHTS.day;
    const SUN = normalise(time.sun);
    const SUN_INDOORS = normalise(time.indoors);
    for (const { p, at } of programs) {
      gl.useProgram(p);
      gl.uniform1f(at('lit'), time.lit);
    }
    gl.useProgram(building.p);
    gl.uniform3fv(building.at('sunlit'), time.sunlight);
    gl.uniform3fv(building.at('skylit'), time.skylight);
    gl.uniform3fv(building.at('shade'), time.shade);
    gl.uniform3fv(building.at('room'), time.room);

    let shape = '';
    let stale = 0; // sky shadows still to redraw after the model changed shape
    let next = 0;

    // Returns true while there is still shading to finish.
    // view: turn and tilt in degrees; clock = seconds that traffic, people and the crane have been moving; x, y = centre and size = radius, as shares of half the canvas height
    return (view) => {
      const { width, height } = canvas;
      const turn = (view.turn * Math.PI) / 180;
      const tilt = (view.tilt * Math.PI) / 180;
      const [ct, st, ce, se] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)];
      const middle = 6 + view.apart * 1.5 + view.stack * LIFT;
      // Coming in: the distance shrinks evenly, so the building grows at a steady rate, and the lens widens
      const outside = (focal(20) * 11) / view.size;
      const distance = outside * (view.near / outside) ** view.inside;
      const away = (distance - view.near) / (outside - view.near);
      const FOCAL = focal(20 + 30 * view.inside ** 2);
      const room = [view.across, OFFICE * FLOOR + view.up, view.deep];
      const aim = [0, middle, 0].map((n, i) => room[i] + (n - room[i]) * away);
      const spin = new Float32Array([ct, 0, -st, 0, 0, 1, 0, 0, st, 0, ct, 0, 0, 0, 0, 1]);
      const lean = new Float32Array([1, 0, 0, 0, 0, ce, se, 0, 0, -se, ce, 0, 0, 0, 0, 1]);
      const drop = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -aim[0], -aim[1], -aim[2], 1]);
      const back = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -distance, 1]);
      const near = distance > 47 ? distance - 46 : Math.max(distance * 0.03, 0.05);
      const far = distance + 46;
      const aspect = width / height;
      const lens = new Float32Array([FOCAL / aspect, 0, 0, 0, 0, FOCAL, 0, 0, -view.x / aspect, -view.y, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
      const matrix = multiply(lens, multiply(back, multiply(lean, multiply(spin, drop))));

      // Light only as much ground as the model covers, so shadows stay crisp
      const [a, b, c, d] = view.grow;
      const spread = Math.min(a + b + c + d, 1);
      const around = [(c - a) * 9, middle + view.grow[4], (b - d) * 9, 21 + 3 * spread + 2 * view.apart + 3 * view.grow[4]];
      around[3] += (30 - around[3]) * Math.min(Math.max(a + b + c + d - 1, 0), 1);
      // Indoors, all the shadow detail goes to the room
      const near01 = Math.min(Math.max((view.inside - 0.48) / 0.3, 0), 1);
      [1.5, OFFICE * FLOOR + 1, 1.3, 6].forEach((n, i) => { around[i] += (n - around[i]) * near01; });

      const setShape = ({ at }) => {
        gl.uniform1fv(at('grow'), view.grow);
        gl.uniform2f(at('toward'), -st, ct);
        gl.uniform1f(at('clock'), view.clock ?? 0);
        gl.uniform1f(at('reach'), view.reach ?? 0);
        for (const name of ['flood', 'apart', 'stack', 'built', 'inside']) gl.uniform1f(at(name), view[name]);
      };
      const drawDepth = (light, size) => {
        gl.viewport(0, 0, size, size);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(depth.at('view'), false, light);
        drawSolid();
      };
      gl.disable(gl.BLEND);
      gl.useProgram(depth.p);
      setShape(depth);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);

      // The light stays put while the model turns. Indoors it comes low through the side windows.
      const sun = normalise([SUN[0] * ct - SUN[2] * st, SUN[1], SUN[0] * st + SUN[2] * ct].map((n, i) => n + (SUN_INDOORS[i] - n) * near01));
      const sunView = lightMatrix(sun, around, around[3]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sunMap, 0);
      drawDepth(sunView, SUN_SIZE);

      // Sky shadows change when the model changes shape, or turns (city blocks rise and fall around it).
      // They are redrawn a few at a time
      const now = [...view.grow, view.apart, view.stack, view.built, view.inside, view.turn].map((n) => n.toFixed(2)).join();
      if (now !== shape) { shape = now; stale = SKY; }
      for (let n = Math.min(stale, 6); n > 0; n--) {
        const light = lightMatrix(sky[next], around, around[3]);
        skyViews.set(light, next * 16);
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, skyMap, 0, next);
        drawDepth(light, SKY_SIZE);
        next = (next + 1) % SKY;
        stale--;
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const [step, draw] of [[building, drawBuilding], [ground, drawGround]]) {
        gl.useProgram(step.p);
        setShape(step);
        gl.uniformMatrix4fv(step.at('view'), false, matrix);
        gl.uniformMatrix4fv(step.at('sunView'), false, sunView);
        gl.uniformMatrix4fv(step.at('skyView'), false, skyViews);
        gl.uniform3fv(step.at('sun'), sun);
        gl.uniform4fv(step.at('around'), around);
        draw();
      }
      return stale > 0;
    };
  };

  // What the model does for each part of the site.
  // grow: the four landscapes, then the crane, map pins, coins and measure
  // across, up, deep: where the camera looks in the office; near: from how far
  const still = { turn: 22, tilt: 16, zoom: 1, flood: 0, apart: 0, stack: 0, built: 7, inside: 0, near: 3.9, across: 2.35, up: 0.72, deep: 0.7, grow: [0, 0, 0, 0, 0, 0, 0, 0] };
  const indoors = { ...still, inside: 1 };
  window.MODEL_VIEWS = {
    corner: still,
    office: { ...still, turn: 24, tilt: 5, inside: 1 },
    outside: { ...still, turn: 26, tilt: 10, inside: 0.5 }, // only in pictures: beside the words, the camera passes it on its way out
    where: { ...still, turn: 38, tilt: 38, zoom: 0.45, grow: [1, 1, 1, 1, 0, 1, 0, 0] },
    raise: { ...still, turn: 58, tilt: 10, zoom: 0.96, flood: 1, grow: [0, 0, 0, 0, 0, 0, 1, 0] },
    product: { ...still, turn: 38, tilt: 17, zoom: 0.7, apart: 2.5 },
    debt: { ...still, turn: -24, tilt: 12, zoom: 0.84, stack: 1, grow: [0, 0, 0, 0, 0, 0, 0, 1] },
    platform: { ...still, turn: -52, tilt: 14, zoom: 0.72, built: 3.45, grow: [0, 0, 0, 0, 1, 0, 0, 0] },
    complete: { ...still, turn: -66, tilt: 12, zoom: 0.94, flood: 0.8 },
    // About: round her office, one corner at a time
    room: { ...indoors, turn: -20, tilt: 5, near: 3.6, across: 2.35, up: 0.66, deep: 0.5 },
    wall: { ...indoors, turn: 10, tilt: 3, near: 2, across: 1.35, up: 0.92, deep: -1.5 },
    shelves: { ...indoors, turn: -14, tilt: 3, near: 1.95, across: 3, up: 0.96, deep: -1.5 },
    desk: { ...indoors, turn: 28, tilt: 14, near: 1.9, across: 2.9, up: 0.55, deep: -0.2 },
    chairs: { ...indoors, turn: 18, tilt: 14, near: 2.3, across: 2.42, up: 0.4, deep: 1.43 },
    // Contact: from her chair, square on to the laptop
    laptop: { ...indoors, turn: 180, tilt: 20, near: 0.37, across: 2.9, up: 0.6675, deep: -0.221 },
  };
  // Where the laptop's screen appears: its width at the narrower end, and how far it reaches above and below the middle.
  // In shares of half the canvas height, like x, y and size
  window.MODEL_SCREEN = ({ tilt, near }) => {
    const lean = (tilt * Math.PI) / 180;
    const lens = 1 / Math.tan((50 * Math.PI) / 360);
    const reach = (way) => (lens * 0.0825 * Math.cos(lean)) / (near - way * 0.0825 * Math.sin(lean));
    return { width: (lens * 0.27) / (near + 0.0825 * Math.sin(lean)), above: reach(1), below: reach(-1) };
  };
  // Beside the words on wide screens, where there is more room
  window.MODEL_WIDE = {
    where: { zoom: 0.51 },
    product: { zoom: 0.71 },
    platform: { zoom: 0.68 },
  };
  // On wide screens, where the camera comes from when Contact opens
  window.MODEL_ARRIVAL = { laptop: { turn: 162, tilt: 16, near: 0.78 } };
  // On phones and tablets, how each picture starts before it moves into the view above
  window.MODEL_STARTS = {
    corner: { turn: 2 },
    office: { turn: 34 },
    outside: { turn: 24, tilt: 5, inside: 0.96 },
    where: { turn: 8, tilt: 24, zoom: 0.62, grow: [0, 0, 0, 0, 0, 0, 0, 0] },
    raise: { turn: 30, flood: 0, grow: still.grow },
    product: { turn: 8, apart: 0 },
    debt: { turn: 6, stack: 0, grow: still.grow },
    platform: { turn: -18, built: 0.4 },
    room: { turn: -32 },
    wall: { turn: 22 },
    shelves: { turn: -26 },
    desk: { turn: 14 },
    chairs: { turn: 32 },
  };
})();
