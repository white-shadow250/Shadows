import { PlanetTile, TileType, BiomeType } from "../types";

const BIOMES: BiomeType[] = [
  "Radioactive Spires",
  "Crystallized Sinks",
  "Bioluminescent Marsh",
  "Acidic Dunes",
  "Volcanic Crags"
];

const RELIC_NAMES = [
  "Aetheric Induction Matrix",
  "Chronos-Continuum Reliquary",
  "Quantum Phase Tachyon Displacer"
];

export function generatePlanetMap(size = 9): PlanetTile[] {
  const tiles: PlanetTile[] = [];
  const center = Math.floor(size / 2); // 4 for size=9

  // Determine biome zones based on grid angles/distances to create logical clusters
  const getBiomeForLocation = (x: number, y: number): BiomeType => {
    if (x === center && y === center) return "Bioluminescent Marsh"; // Safe starting biome
    
    const dx = x - center;
    const dy = y - center;
    const angle = Math.atan2(dy, dx) + Math.PI; // 0 to 2PI

    // Cluster based on angle sectors
    if (angle < (2 * Math.PI) / 5) return "Radioactive Spires";
    if (angle < (4 * Math.PI) / 5) return "Crystallized Sinks";
    if (angle < (6 * Math.PI) / 5) return "Bioluminescent Marsh";
    if (angle < (8 * Math.PI) / 5) return "Acidic Dunes";
    return "Volcanic Crags";
  };

  // Pre-designate positions for our 3 special relics (ensure they are placed in far corners/quadrants)
  const relicPositions = [
    { x: 1, y: 1, name: RELIC_NAMES[0] },
    { x: 7, y: 1, name: RELIC_NAMES[1] },
    { x: 1, y: 7, name: RELIC_NAMES[2] },
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const isLander = x === center && y === center;
      const distance = Math.sqrt(Math.pow(x - center, 2) + Math.pow(y - center, 2));
      const maxDistance = Math.sqrt(Math.pow(center, 2) + Math.pow(center, 2));
      const normalizedDist = distance / maxDistance;

      const biome = getBiomeForLocation(x, y);

      let type: TileType = "empty";
      let resourceType: "exo-materials" | "nanites" | "none" = "none";
      let resourceAmount = 0;
      let techDataPoints = 0;
      let isRelicTile = false;
      let relicName: string | undefined;

      // Check if this is a pre-designated relic tile
      const relicMatch = relicPositions.find((pos) => pos.x === x && pos.y === y);

      if (isLander) {
        type = "lander";
      } else if (relicMatch) {
        type = "relic";
        isRelicTile = true;
        relicName = relicMatch.name;
        techDataPoints = 100;
      } else {
        // Procedurally allocate types based on distance from center
        const rand = Math.random();
        if (rand < 0.15) {
          type = "hazard";
        } else if (rand < 0.35) {
          type = "mineral";
          resourceType = Math.random() > 0.5 ? "exo-materials" : "nanites";
          resourceAmount = Math.floor(25 + Math.random() * 50 + normalizedDist * 40);
        } else if (rand < 0.50) {
          type = "anomaly";
          techDataPoints = Math.floor(15 + Math.random() * 30 + normalizedDist * 30);
        } else if (rand < 0.58) {
          type = "ruin";
          techDataPoints = Math.floor(30 + Math.random() * 50);
          if (Math.random() > 0.7) {
            resourceType = "nanites";
            resourceAmount = Math.floor(15 + Math.random() * 25);
          }
        }
      }

      // Elevation: higher farther from base
      const elevation = isLander ? 1 : Math.min(3, Math.floor(1 + normalizedDist * 2.5 + Math.random() * 0.5));

      // Hazard Level escalates with distance from center
      const baseHazard = isLander ? 0 : Math.floor(1 + normalizedDist * 3.5);
      const hazardLevel = isLander ? 0 : Math.min(5, baseHazard + (type === "hazard" ? 1 : 0));

      // Assign hazard descriptions based on biome
      let hazardDescription: string | undefined;
      if (hazardLevel > 0) {
        if (biome === "Radioactive Spires") {
          hazardDescription = "Intense localized ionizing radiation spires emitting gamma pulses.";
        } else if (biome === "Crystallized Sinks") {
          hazardDescription = "Brittle structural crystalline ground prone to instant collapse.";
        } else if (biome === "Bioluminescent Marsh") {
          hazardDescription = "Sinking organic sludge pockets and acidic swamp gases.";
        } else if (biome === "Acidic Dunes") {
          hazardDescription = "High abrasive silica sandstorms and corrosive sub-surface rivers.";
        } else if (biome === "Volcanic Crags") {
          hazardDescription = "Pyroclastic pressure venting cracks and superheated thermal currents.";
        }
      }

      tiles.push({
        id: `tile_${x}_${y}`,
        x,
        y,
        type,
        biome,
        elevation,
        scanned: isLander, // Lander is scanned initially
        revealed: isLander || distance <= 1.5, // Adjacents to lander are revealed initially
        hazardLevel,
        resourceAmount,
        resourceType,
        techDataPoints,
        alienRelicFound: isRelicTile,
        relicName,
        hazardDescription
      });
    }
  }

  return tiles;
}
