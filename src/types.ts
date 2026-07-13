export interface CrewMember {
  id: string;
  name: string;
  role: "Commander" | "Xenobiologist" | "Combat Engineer" | "Cyberneticist";
  portrait: string; // Icon identifier or styled representation
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  oxygen: number; // 0-100
  maxOxygen: number;
  skills: {
    science: number; // 1-10
    survival: number; // 1-10
    engineering: number; // 1-10
    combat: number; // 1-10
  };
  specialAbility: {
    name: string;
    description: string;
    cooldown: number; // in turns
    currentCooldown: number;
  };
  status: "Healthy" | "Wounded" | "Asphyxiated" | "Exhausted" | "Deceased";
  equipment: string[];
}

export type TileType = "lander" | "empty" | "hazard" | "mineral" | "ruin" | "relic" | "anomaly";
export type BiomeType = "Radioactive Spires" | "Crystallized Sinks" | "Bioluminescent Marsh" | "Acidic Dunes" | "Volcanic Crags";

export interface PlanetTile {
  id: string;
  x: number;
  y: number;
  type: TileType;
  biome: BiomeType;
  elevation: number; // 1 (low), 2 (medium), 3 (high)
  scanned: boolean;
  revealed: boolean;
  hazardLevel: number; // 0 (none) to 5 (extreme)
  resourceAmount: number; // exo-materials or nanites
  resourceType: "exo-materials" | "nanites" | "none";
  techDataPoints: number; // Scannable technology points
  alienRelicFound: boolean; // True if relic can be secured here
  relicName?: string;
  hazardDescription?: string;
}

export interface Technology {
  id: string;
  name: string;
  description: string;
  cost: number;
  category: "Life Support" | "Quantum Sensors" | "Engineering" | "Alien Decryption";
  unlocked: boolean;
  effect: string;
  requirements: string[];
}

export interface GameEventChoice {
  id: string;
  text: string;
  requiredSkill?: "science" | "survival" | "engineering" | "combat";
  difficulty: number; // 1-10
  successProbability: number; // 0-1
  successOutcome: {
    narrative: string;
    healthEffect: number; // change to active crew member
    energyEffect: number;
    oxygenEffect: number;
    resources: {
      nanites: number;
      materials: number;
      techPoints: number;
      relics: number;
    };
  };
  failureOutcome: {
    narrative: string;
    healthEffect: number;
    energyEffect: number;
    oxygenEffect: number;
    resources: {
      nanites: number;
      materials: number;
      techPoints: number;
      relics: number;
    };
  };
}

export interface AlienEncounter {
  title: string;
  description: string;
  biome: BiomeType;
  dangerLevel: number;
  choices: GameEventChoice[];
}

export interface GameState {
  crew: CrewMember[];
  tiles: PlanetTile[];
  techTree: Technology[];
  selectedCrewId: string | null;
  activeTileCoordinates: { x: number; y: number } | null;
  day: number;
  timeOfDay: "Dawn" | "Midday" | "Dusk" | "Midnight";
  oxygenSupply: number; // Shared Lander reserves, or local crew capacity
  energySupply: number; // Shared Lander reserves
  nanites: number;
  exoMaterials: number;
  techPoints: number; // Available research points
  securedRelics: number;
  totalRelicsToFind: number;
  missionStatus: "Exploring" | "Victory" | "Defeat";
  logs: {
    id: string;
    timestamp: string;
    message: string;
    type: "info" | "warning" | "success" | "danger" | "story";
  }[];
}
