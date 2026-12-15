const fs = require("node:fs"),
  path = require("node:path");
const maps = require("./atlas-maps.json"),
  locations = require("../docs/art/direction/locations.json");
const out = path.join(__dirname, "../dist/Atlas");
for (let m of maps) {
  const id = m.id;
  m.group =
    !m.room && !m.env && !m.dungeon
      ? ""
      : m.env
        ? "Classic expeditions"
        : id.startsWith("twilight-lighthouse")
          ? "Lighthouse"
          : id.startsWith("hogwarts-greenhouse")
            ? "Greenhouses"
            : id.startsWith("hogwarts")
              ? "Hogwarts"
              : id.startsWith("holiday")
                ? "Holiday towns"
                : id.startsWith("castle")
                  ? "Greyhaven"
                  : id.startsWith("scooby")
                    ? "Mysteries"
                    : m.dungeon ||
                        ["caverns", "shadow", "smugglers-hollow"].includes(id)
                      ? "Underground"
                      : "Destinations";
  m.places = locations
    .filter(
      (j) =>
        !j.env &&
        !j.dungeon &&
        !j.interior &&
        !j.overview &&
        !j.ride &&
        j.x >= m.x &&
        j.x < m.x + m.w &&
        j.y >= m.y &&
        j.y < m.y + m.h &&
        (m.room
          ? j.room === m.room
          : ["wild", "void"].includes(id) &&
            !j.room &&
            (!j.twilight || id === "void")),
    )
    .map(({ name, x, y }) => ({ name: name.replaceAll("â€™", "’"), x, y }));
  if (["wild", "void"].includes(id))
    m.places.push({ name: "Twilight Lighthouse", x: 9530, y: -7740 });
  if (id === "court")
    m.places = [
      { name: "Homestead", x: 8200, y: 7050 },
      { name: "Playground", x: 7000, y: 8100 },
      { name: "Creek bridge", x: 8410, y: 11100 },
    ];
  m.places.sort((a, b) => a.name.localeCompare(b.name));
}
fs.mkdirSync(out, { recursive: true });
for (let f of ["index.html", "viewer.js"])
  fs.copyFileSync(path.join(__dirname, "../atlas", f), path.join(out, f));

console.log(maps.length + " maps");
(async () => {
  const { wildLandsDesign } = await import("../src/wild-lands.mjs");
  const { buildTrainRoute } = await import("../src/train-track.mjs");
  const { homes, cars, trees, X, Y } = await import("../src/maple-court.mjs");
  const { WILD_LANDS_GATES } = await import("../src/wild-lands-world.mjs");
  const design = wildLandsDesign();
  const rails = design.routes.map((r) =>
    buildTrainRoute(design, r.id)
      .points.filter((_, i) => i % 4 === 0)
      .map((p) => [Math.round(p.x), Math.round(p.y)]),
  );
  for (let m of maps) {
    const outside = ["wild", "void"].includes(m.id);
    m.terrain = outside
      ? "wild"
      : ["court", "shadow", "caverns"].includes(m.id)
        ? m.id
        : null;
    m.layers = {};
    m.places = m.places.filter(
      (p, i, a) => a.findIndex((q) => q.name === p.name) === i,
    );
    for (let p of m.places) {
      const ref = locations.find((j) => j.x === p.x && j.y === p.y);
      const kind =
        {
          "Railway stations": "Stations",
          "Shops and inns": "Shops",
          "Holiday buildings": "Buildings",
          Tideglass: "Coastal sites",
          Twilight: "Twilight sites",
        }[ref?.group] || "Landmarks";
      (m.layers[kind] ??= []).push(p);
    }
    if (outside) {
      m.layers["Realm gates"] = WILD_LANDS_GATES.map(({ x, y, name }) => ({
        x,
        y,
        name,
      }));
      m.rail = true;
    }
    if (m.id === "court")
      for (let [name, items] of Object.entries({
        Homes: homes,
        Cars: cars,
        Trees: trees,
      }))
        m.layers[name] = items.map(([x, y], i) => ({
          x: X(x),
          y: Y(y),
          name: name.slice(0, -1) + " " + (i + 1),
        }));
  }
  fs.writeFileSync(
    path.join(out, "maps.js"),
    "const maps=" +
      JSON.stringify(maps) +
      ",rails=" +
      JSON.stringify(rails) +
      ";",
  );
})();
