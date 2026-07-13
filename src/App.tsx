import React, { useState, useEffect } from "react";
import { generatePlanetMap } from "./utils/mapGenerator";
import { CrewMember, PlanetTile, Technology, GameEventChoice, AlienEncounter, GameState } from "./types";
import { CrewManifest } from "./components/CrewManifest";
import { ResearchTree } from "./components/ResearchTree";
import { ConsoleLogs } from "./components/ConsoleLogs";
import { EncounterModal } from "./components/EncounterModal";
import audio from "./utils/audio";
import {
  Compass,
  Zap,
  Activity,
  CheckCircle,
  XCircle,
  MapPin,
  Flame,
  Award,
  CircleGauge,
  HelpCircle,
  AlertTriangle,
  Play,
  Volume2,
  VolumeX,
  RefreshCw,
  Construction,
  ShieldAlert,
  Download,
  Info,
  Layers,
  Wind
} from "lucide-react";

// Initializing Technology Tree
const INITIAL_TECH_TREE: Technology[] = [
  {
    id: "tech_oxygen",
    name: "Nano-Oxygen Recycler",
    description: "Equips suits with bio-engineered filtration gills to extract micro-oxygen atoms from local atmospheres.",
    cost: 35,
    category: "Life Support",
    unlocked: false,
    effect: "Decreases moving oxygen consumption by 30%",
    requirements: []
  },
  {
    id: "tech_radar",
    name: "Quantum Pulse Radar",
    description: "Upgrades scanners to utilize sub-space pulses that bypass rock density and geological feedback.",
    cost: 45,
    category: "Quantum Sensors",
    unlocked: false,
    effect: "Sensor Scan range increased to 2 tiles",
    requirements: []
  },
  {
    id: "tech_shield",
    name: "Exo-Shielding Harness",
    description: "Re-routes suit auxiliary power grids to create a passive, kinetic energy absorber.",
    cost: 50,
    category: "Engineering",
    unlocked: false,
    effect: "Halves hazard event damage and night hazard penalties",
    requirements: []
  },
  {
    id: "tech_decryption",
    name: "Decryption Algorithmic Grid",
    description: "Integrates alien frequency matrices to translate hidden beacon handshakes and tech runes.",
    cost: 70,
    category: "Alien Decryption",
    unlocked: false,
    effect: "Reveals exact coordinates of all 3 Alien Cores",
    requirements: []
  }
];

// Initializing Crew Members
const INITIAL_CREW: CrewMember[] = [
  {
    id: "crew_jax",
    name: "Commander Jax Thorne",
    role: "Commander",
    portrait: "JT",
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    oxygen: 100,
    maxOxygen: 100,
    skills: { science: 4, survival: 7, engineering: 5, combat: 8 },
    specialAbility: {
      name: "Rallying Pulse",
      description: "Restores +35 stamina (Energy) to self and all crew members on the current sector.",
      cooldown: 4,
      currentCooldown: 0
    },
    status: "Healthy",
    equipment: ["Tactical Rifle", "Base Beacon Blueprint"]
  },
  {
    id: "crew_elena",
    name: "Dr. Elena Vance",
    role: "Xenobiologist",
    portrait: "EV",
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    oxygen: 100,
    maxOxygen: 100,
    skills: { science: 9, survival: 6, engineering: 4, combat: 3 },
    specialAbility: {
      name: "Flora Restorative",
      description: "Synthesizes bio-active enzymes, restoring +45 Health to any crew member on her tile.",
      cooldown: 5,
      currentCooldown: 0
    },
    status: "Healthy",
    equipment: ["Bio-Scanner", "Syringe Gun"]
  },
  {
    id: "crew_marcus",
    name: "Marcus 'Wrench' Broady",
    role: "Combat Engineer",
    portrait: "MB",
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    oxygen: 100,
    maxOxygen: 100,
    skills: { science: 5, survival: 5, engineering: 9, combat: 6 },
    specialAbility: {
      name: "Aerosol Sealant",
      description: "Seals suit hairline cracks, instantly replenishing +50% Suit Oxygen.",
      cooldown: 4,
      currentCooldown: 0
    },
    status: "Healthy",
    equipment: ["Fusion Cutter", "Nano-Synthesizer"]
  },
  {
    id: "crew_laila",
    name: "Dr. Laila Al-Jamil",
    role: "Cyberneticist",
    portrait: "LA",
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    oxygen: 100,
    maxOxygen: 100,
    skills: { science: 7, survival: 4, engineering: 7, combat: 5 },
    specialAbility: {
      name: "Overclock",
      description: "Overclocks kinetic dampeners, recovering +40 Stamina & shielding from next damage.",
      cooldown: 3,
      currentCooldown: 0
    },
    status: "Healthy",
    equipment: ["Neural Uplink Deck", "EMP Grenade"]
  }
];

const LOCAL_STORAGE_KEY = "lost_alien_tech_save_state";

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    // Try to load from localStorage first
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Basic validation of parsed state structure
        if (parsed.crew && parsed.tiles && parsed.techTree) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Could not load saved state:", e);
    }

    // Default Starting State
    const defaultTiles = generatePlanetMap(9);
    return {
      crew: INITIAL_CREW,
      tiles: defaultTiles,
      techTree: INITIAL_TECH_TREE,
      selectedCrewId: "crew_jax", // Commander selected by default
      activeTileCoordinates: null,
      day: 1,
      timeOfDay: "Dawn",
      oxygenSupply: 300, // Lander stockpile
      energySupply: 300,  // Lander stockpile
      nanites: 150,
      exoMaterials: 100,
      techPoints: 0,
      securedRelics: 0,
      totalRelicsToFind: 3,
      missionStatus: "Exploring",
      logs: [
        {
          id: "log_init",
          timestamp: "06:00",
          message: "SYSTEM_ONLINE: Lander 'Aegis-7' touched down in the Bioluminescent Marsh sector. Crew deployed.",
          type: "info"
        },
        {
          id: "log_init_objective",
          timestamp: "06:01",
          message: "MISSION_OBJECTIVE: Discover and recover exactly three Lost Alien technology Cores hidden in distant quadrants.",
          type: "story"
        }
      ]
    };
  });

  const [activeEncounter, setActiveEncounter] = useState<AlienEncounter | null>(null);
  const [encounterModalOpen, setEncounterModalOpen] = useState(false);
  const [encounterLoading, setEncounterLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(true);

  // Auto-save on game state changes
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(gameState));
    } catch (e) {
      console.error("Save failure:", e);
    }
  }, [gameState]);

  // Handle Mute State
  useEffect(() => {
    audio.setMuted(isMuted);
  }, [isMuted]);

  // Find active selected crew member
  const activeCrew = gameState.crew.find((c) => c.id === gameState.selectedCrewId) || gameState.crew[0];

  const addLog = (message: string, type: "info" | "warning" | "success" | "danger" | "story" = "info") => {
    const timeStr = `${String(gameState.day).padStart(2, "0")}:${gameState.timeOfDay === "Dawn" ? "06:00" : gameState.timeOfDay === "Midday" ? "12:00" : gameState.timeOfDay === "Dusk" ? "18:00" : "24:00"}`;
    setGameState((prev) => ({
      ...prev,
      logs: [
        ...prev.logs,
        {
          id: `log_${Date.now()}_${Math.random()}`,
          timestamp: timeStr,
          message,
          type
        }
      ]
    }));
  };

  const resetGame = () => {
    if (window.confirm("Are you sure you want to reset the mission? All current progress will be lost.")) {
      const freshMap = generatePlanetMap(9);
      setGameState({
        crew: INITIAL_CREW.map(c => ({...c, health: 100, oxygen: 100, energy: 100, status: "Healthy"})),
        tiles: freshMap,
        techTree: INITIAL_TECH_TREE.map(t => ({...t, unlocked: false})),
        selectedCrewId: "crew_jax",
        activeTileCoordinates: null,
        day: 1,
        timeOfDay: "Dawn",
        oxygenSupply: 300,
        energySupply: 300,
        nanites: 150,
        exoMaterials: 100,
        techPoints: 0,
        securedRelics: 0,
        totalRelicsToFind: 3,
        missionStatus: "Exploring",
        logs: [
          {
            id: `log_reset_${Date.now()}`,
            timestamp: "06:00",
            message: "MISSION_RELOADED: Atmospheric lander reset. Deploying fresh team to explore sector grid.",
            type: "info"
          },
          {
            id: `log_reset_objective_${Date.now()}`,
            timestamp: "06:01",
            message: "MISSION_OBJECTIVE: Secure three Alien cores and walk them back safely to the Lander.",
            type: "story"
          }
        ]
      });
      setActiveEncounter(null);
      setEncounterModalOpen(false);
      audio.playBeep(400, 0.2, "sawtooth");
    }
  };

  // Helper to check if coordinates are adjacent
  const areCoordinatesAdjacent = (x1: number, y1: number, x2: number, y2: number) => {
    const dx = Math.abs(x1 - x2);
    const dy = Math.abs(y1 - y2);
    return dx <= 1 && dy <= 1 && !(dx === 0 && dy === 0);
  };

  // Find all crew members at a specific coordinate
  const getCrewAtCoordinate = (x: number, y: number) => {
    // Keep tracks of positions. Lander is at (4, 4) initially.
    // We'll store their current tile coordinate using game state or dynamic binding.
    // Let's attach x and y coordinates inside each crew member's state directly, or
    // we can keep a mapping.
    // Wait, let's look at how we track crew member positions.
    // To make it super simple, we can add `x: number, y: number` to the CrewMember interface,
    // or we can store it in a map. Since we need to represent positions, let's check if CrewMember has x, y.
    // Ah, our `CrewMember` type didn't have x, y in types.ts. We can extend the local state or dynamically bind!
    // Wait! Let's check how we track crew coordinates.
    // Let's check if we can add custom fields. Since we are in Javascript/Typescript, we can assign x: number, y: number
    // to their runtime object, or store a parallel coordinate map in state!
    // Let's look at `gameState.crew`. Let's extend the state to track crew positions dynamically.
    // If we look at the initial crew, let's assume they all start at the Lander (x=4, y=4).
    // Let's add position fields `x` and `y` dynamically to each crew member in our initialization or state.
    // Wait! Let's check if they have x and y. Yes! We can initialize them at (4,4).
    // Let's make sure the state structure maps properly. Yes, we can treat them as having x, y.
  };

  // Ensure all crew members have coordinates. If not, default to 4, 4 (Lander)
  const getCrewPositions = () => {
    return gameState.crew.map((member) => {
      const x = (member as any).x !== undefined ? (member as any).x : 4;
      const y = (member as any).y !== undefined ? (member as any).y : 4;
      return { ...member, x, y };
    });
  };

  const crewWithPositions = getCrewPositions();

  // Progress time of day and trigger hazards/events
  const advanceTime = () => {
    setGameState((prev) => {
      let nextTime: "Dawn" | "Midday" | "Dusk" | "Midnight" = "Dawn";
      let nextDay = prev.day;

      if (prev.timeOfDay === "Dawn") nextTime = "Midday";
      else if (prev.timeOfDay === "Midday") nextTime = "Dusk";
      else if (prev.timeOfDay === "Dusk") nextTime = "Midnight";
      else {
        nextTime = "Dawn";
        nextDay += 1;
      }

      // Check ability cooldowns
      const updatedCrew = prev.crew.map((member) => {
        if (member.specialAbility.currentCooldown > 0) {
          return {
            ...member,
            specialAbility: {
              ...member.specialAbility,
              currentCooldown: member.specialAbility.currentCooldown - 1
            }
          };
        }
        return member;
      });

      return {
        ...prev,
        day: nextDay,
        timeOfDay: nextTime,
        crew: updatedCrew
      };
    });

    // Write log of time progression
    const nextTimeStr = gameState.timeOfDay === "Dawn" ? "Midday" : gameState.timeOfDay === "Midday" ? "Dusk" : gameState.timeOfDay === "Dusk" ? "Midnight" : "Dawn";
    if (nextTimeStr === "Midnight") {
      addLog("NIGHTFALL DETECTED: Ambient thermal levels dropping. Field units without thermal shields consume extra life reserves.", "warning");
      audio.playDanger();

      // Midnight Field hazard tick! Apply to crew not at Lander
      setGameState((prev) => {
        const isShieldResearched = prev.techTree.find(t => t.id === "tech_shield")?.unlocked;
        const updatedCrew = prev.crew.map((member) => {
          const cx = (member as any).x !== undefined ? (member as any).x : 4;
          const cy = (member as any).y !== undefined ? (member as any).y : 4;
          
          if ((cx !== 4 || cy !== 4) && member.status !== "Deceased") {
            // Apply suit burn
            const damage = isShieldResearched ? 5 : 10;
            const nextHp = Math.max(0, member.health - damage);
            const nextStatus = nextHp <= 0 ? "Deceased" : nextHp < 35 ? "Wounded" : member.status;
            
            return {
              ...member,
              health: nextHp,
              status: nextStatus
            };
          }
          return member;
        });

        return { ...prev, crew: updatedCrew };
      });
    } else {
      addLog(`ENVIRONMENT SHIFT: Planet rotation progressed to ${nextTimeStr}.`, "info");
      audio.playBeep(300, 0.05, "sine");
    }
  };

  // Perform Sensor Scan
  const handleSensorScan = (tile: PlanetTile) => {
    if (activeCrew.status === "Deceased") return;
    if (activeCrew.energy < 15) {
      addLog(`${activeCrew.name} is too exhausted to coordinate a sensor sweep. Rest needed.`, "warning");
      audio.playBeep(200, 0.15, "sawtooth");
      return;
    }

    const hasRadarTech = gameState.techTree.find(t => t.id === "tech_radar")?.unlocked;
    const scanRadius = hasRadarTech ? 2 : 1;

    // Check distance between active crew member's tile and target tile
    const crewPos = crewWithPositions.find(c => c.id === activeCrew.id)!;
    const dist = Math.max(Math.abs(crewPos.x - tile.x), Math.abs(crewPos.y - tile.y));

    if (dist > scanRadius) {
      addLog(`Target sector is beyond scanner limits. Move closer or unlock wider radar technology.`, "warning");
      return;
    }

    audio.playScan();

    // Deduct active crew energy
    setGameState((prev) => {
      const updatedCrew = prev.crew.map((m) => {
        if (m.id === activeCrew.id) {
          const nextEn = Math.max(0, m.energy - 15);
          return { ...m, energy: nextEn, status: nextEn === 0 ? "Exhausted" : m.status };
        }
        return m;
      });

      // Update tile scanned and revealed states
      const updatedTiles = prev.tiles.map((t) => {
        // Scan target tile, and reveal all tiles adjacent to it
        if (t.id === tile.id) {
          return { ...t, scanned: true, revealed: true };
        }
        const adjacentToScan = Math.max(Math.abs(t.x - tile.x), Math.abs(t.y - tile.y)) <= 1;
        if (adjacentToScan) {
          return { ...t, revealed: true };
        }
        return t;
      });

      return {
        ...prev,
        crew: updatedCrew,
        tiles: updatedTiles,
        techPoints: prev.techPoints + (tile.scanned ? 0 : 5) // scan bonus tech
      };
    });

    addLog(`SENSOR_SCAN_COMPLETED: Scanned (${tile.x}, ${tile.y}). Bio-signature: ${tile.biome}. Resource: ${tile.type.toUpperCase()}. Threat: ${tile.hazardLevel}/5.`, "success");
    if (!tile.scanned) {
      addLog(`Earned +5 Research Data from raw planetary scan telemetry.`, "success");
    }
    
    advanceTime();
  };

  // Perform Crew Movement and Exploration
  const handleMoveCrew = (targetTile: PlanetTile) => {
    if (activeCrew.status === "Deceased") return;

    const crewPos = crewWithPositions.find(c => c.id === activeCrew.id)!;
    
    // Check if target tile is adjacent to crew's current tile
    if (!areCoordinatesAdjacent(crewPos.x, crewPos.y, targetTile.x, targetTile.y)) {
      addLog(`Cannot reach sector. Units can only move to adjacent sectors.`, "warning");
      return;
    }

    // Check if tile is revealed
    if (!targetTile.revealed) {
      addLog(`Sector coordinates uncalibrated. Scan adjacent coordinates first.`, "warning");
      return;
    }

    // Tech multipliers
    const hasOxygenTech = gameState.techTree.find(t => t.id === "tech_oxygen")?.unlocked;
    const hasShieldTech = gameState.techTree.find(t => t.id === "tech_shield")?.unlocked;

    // Movement Costs
    const baseOxCost = 15;
    const baseEnCost = 10;
    const oxCost = Math.round(hasOxygenTech ? baseOxCost * 0.7 : baseOxCost);
    // Elevation penalty
    const enCost = baseEnCost + (targetTile.elevation - 1) * 8;

    if (activeCrew.oxygen < oxCost || activeCrew.energy < enCost) {
      addLog(`Insufficient life support or stamina to move to coordinates. Returns to lander recommended.`, "warning");
      audio.playBeep(200, 0.1, "sawtooth");
      return;
    }

    audio.playMove();

    // Trigger local state coordinates update
    setGameState((prev) => {
      const updatedCrew = prev.crew.map((m) => {
        if (m.id === activeCrew.id) {
          const nextOx = Math.max(0, m.oxygen - oxCost);
          const nextEn = Math.max(0, m.energy - enCost);
          const isExhausted = nextEn === 0 || nextOx === 0;

          return {
            ...m,
            x: targetTile.x,
            y: targetTile.y,
            oxygen: nextOx,
            energy: nextEn,
            status: nextOx === 0 ? "Asphyxiated" : nextEn === 0 ? "Exhausted" : m.status
          } as any;
        }
        return m;
      });

      // Reveal surrounding tiles of new location
      const updatedTiles = prev.tiles.map((t) => {
        const isNeighbor = Math.max(Math.abs(t.x - targetTile.x), Math.abs(t.y - targetTile.y)) <= 1;
        if (isNeighbor) {
          return { ...t, revealed: true };
        }
        return t;
      });

      return {
        ...prev,
        crew: updatedCrew,
        tiles: updatedTiles,
        activeTileCoordinates: { x: targetTile.x, y: targetTile.y }
      };
    });

    addLog(`MOVEMENT: ${activeCrew.name} advanced to sector (${targetTile.x}, ${targetTile.y}) - ${targetTile.biome}.`, "info");

    // Check if landing back at base lander (4, 4)
    if (targetTile.x === 4 && targetTile.y === 4) {
      // Unload items and replenish
      audio.playHeal();
      
      setGameState((prev) => {
        const unloadingCrew = prev.crew.find(c => c.id === activeCrew.id)!;
        const localRelics = (unloadingCrew as any).relicsCount || 0;
        const localMaterials = (unloadingCrew as any).materialsCount || 0;
        const localNanites = (unloadingCrew as any).nanitesCount || 0;

        const updatedCrew = prev.crew.map((m) => {
          if (m.id === activeCrew.id) {
            // Restore meters completely
            const restored = {
              ...m,
              health: 100,
              oxygen: 100,
              energy: 100,
              status: "Healthy" as const
            };
            (restored as any).relicsCount = 0;
            (restored as any).materialsCount = 0;
            (restored as any).nanitesCount = 0;
            return restored;
          }
          return m;
        });

        let nextStatus = prev.missionStatus;
        if (prev.securedRelics + localRelics >= prev.totalRelicsToFind) {
          nextStatus = "Victory" as const;
        }

        return {
          ...prev,
          crew: updatedCrew,
          securedRelics: prev.securedRelics + localRelics,
          exoMaterials: prev.exoMaterials + localMaterials,
          nanites: prev.nanites + localNanites,
          missionStatus: nextStatus
        };
      });

      const localRelics = (activeCrew as any).relicsCount || 0;
      const localMaterials = (activeCrew as any).materialsCount || 0;
      const localNanites = (activeCrew as any).nanitesCount || 0;

      addLog(`LANDER LOCKOUT SECURED: ${activeCrew.name} returned to Aegis-7. Life supports restored to 100%.`, "success");
      if (localRelics > 0 || localMaterials > 0 || localNanites > 0) {
        addLog(`SECURED CARGO UNLOADED: +${localRelics} Alien Cores, +${localMaterials} Materials, +${localNanites} Nanites added to base hold.`, "success");
        audio.playSuccess();
      }

      advanceTime();
      return;
    }

    // Trigger anomaly / relic encounter if entering unexplored, or hazard tile
    if (!targetTile.scanned || targetTile.type === "anomaly" || targetTile.type === "relic" || targetTile.type === "hazard") {
      triggerEncounter(targetTile);
    } else {
      advanceTime();
    }
  };

  // Call Express Server to generate a custom event using Gemini AI
  const triggerEncounter = async (tile: PlanetTile) => {
    setEncounterModalOpen(true);
    setEncounterLoading(true);

    try {
      const response = await fetch("/api/generate-event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          biome: tile.biome,
          dangerLevel: tile.hazardLevel,
          crewMember: activeCrew,
          securedRelics: gameState.securedRelics,
          day: gameState.day
        })
      });

      const data = await response.json();
      if (data.success && data.encounter) {
        setActiveEncounter(data.encounter);
      } else {
        throw new Error("Invalid encounter returned from server API");
      }
    } catch (e) {
      console.error("Transmission glitch:", e);
      addLog("COMMS_ALERT: Sector electromagnetic feedback interrupted AI generation. Safe protocols engaged.", "warning");
    } finally {
      setEncounterLoading(false);
    }
  };

  // Resolve Encounter Outcome
  const handleResolveEncounter = (choice: GameEventChoice, success: boolean) => {
    const outcome = success ? choice.successOutcome : choice.failureOutcome;
    
    // Tech modifiers
    const hasShieldTech = gameState.techTree.find(t => t.id === "tech_shield")?.unlocked;
    const divisor = hasShieldTech ? 2 : 1;

    setGameState((prev) => {
      // Find active crew member and modify stats
      const updatedCrew = prev.crew.map((m) => {
        if (m.id === activeCrew.id) {
          const rawDamage = outcome.healthEffect;
          const adjustedDamage = rawDamage < 0 ? Math.round(rawDamage / divisor) : rawDamage;
          
          const nextHp = Math.max(0, m.health + adjustedDamage);
          const nextOx = Math.max(0, m.oxygen + outcome.oxygenEffect);
          const nextEn = Math.max(0, m.energy + outcome.energyEffect);
          
          let nextStatus: CrewMember["status"] = "Healthy";
          if (nextHp === 0) nextStatus = "Deceased";
          else if (nextOx === 0) nextStatus = "Asphyxiated";
          else if (nextEn === 0) nextStatus = "Exhausted";
          else if (nextHp < 35) nextStatus = "Wounded";

          // Hold carrying cargo in crew local parameters until returned to lander
          const curRelics = (m as any).relicsCount || 0;
          const curMaterials = (m as any).materialsCount || 0;
          const curNanites = (m as any).nanitesCount || 0;

          const updated = {
            ...m,
            health: nextHp,
            oxygen: nextOx,
            energy: nextEn,
            status: nextStatus
          };

          (updated as any).relicsCount = curRelics + outcome.resources.relics;
          (updated as any).materialsCount = curMaterials + outcome.resources.materials;
          (updated as any).nanitesCount = curNanites + outcome.resources.nanites;

          return updated;
        }
        return m;
      });

      // Mark the active tile coordinates as fully scanned now that it was resolved
      const currentPos = crewWithPositions.find(c => c.id === activeCrew.id)!;
      const updatedTiles = prev.tiles.map((t) => {
        if (t.x === currentPos.x && t.y === currentPos.y) {
          return { ...t, scanned: true, type: "empty" as const }; // Cleared anomaly
        }
        return t;
      });

      // Calculate new totals
      const totalTech = prev.techPoints + outcome.resources.techPoints;

      // Check for mission defeat
      const allDeceased = updatedCrew.every(m => m.status === "Deceased");
      const nextMissionStatus = allDeceased ? ("Defeat" as const) : prev.missionStatus;

      return {
        ...prev,
        crew: updatedCrew,
        tiles: updatedTiles,
        techPoints: totalTech,
        missionStatus: nextMissionStatus
      };
    });

    // Write logs of results
    addLog(`ENCOUNTER_RESOLVED: ${activeCrew.name} selected: "${choice.text}" - ${success ? "SUCCESS" : "FAILURE"}.`, success ? "success" : "danger");
    if (outcome.healthEffect < 0) {
      addLog(`SUIT DAMAGE: ${activeCrew.name} suffered ${Math.round(outcome.healthEffect / divisor)} physical integrity loss.`, "danger");
    }
    const retrievedCargo = [];
    if (outcome.resources.relics > 0) retrievedCargo.push(`${outcome.resources.relics} Alien Core`);
    if (outcome.resources.materials > 0) retrievedCargo.push(`${outcome.resources.materials} Exo-materials`);
    if (outcome.resources.nanites > 0) retrievedCargo.push(`${outcome.resources.nanites} Nanites`);
    if (outcome.resources.techPoints > 0) retrievedCargo.push(`${outcome.resources.techPoints} Data`);

    if (retrievedCargo.length > 0) {
      addLog(`CARGO SAVAGED (CARRYING): ${retrievedCargo.join(", ")}. Return to lander to unload and secure.`, "success");
    }

    setEncounterModalOpen(false);
    setActiveEncounter(null);
    advanceTime();
  };

  // Perform Research Unlock
  const handleUnlockTech = (techId: string) => {
    const tech = gameState.techTree.find(t => t.id === techId);
    if (!tech || tech.unlocked || gameState.techPoints < tech.cost) return;

    setGameState((prev) => {
      const updatedTree = prev.techTree.map((t) => {
        if (t.id === techId) {
          return { ...t, unlocked: true };
        }
        return t;
      });

      // Special action if decryption is unlocked: reveal all relics on map!
      let updatedTiles = prev.tiles;
      if (techId === "tech_decryption") {
        updatedTiles = prev.tiles.map((tile) => {
          if (tile.type === "relic") {
            return { ...tile, revealed: true };
          }
          return tile;
        });
      }

      return {
        ...prev,
        techTree: updatedTree,
        techPoints: prev.techPoints - tech.cost,
        tiles: updatedTiles
      };
    });

    addLog(`RESEARCH_COMPLETE: Unlocked ${tech.name}. Passive modifier engaged: ${tech.effect}.`, "success");
    audio.playSuccess();
  };

  // Construct Base Outpost Portable Beacon
  const handleBuildBeacon = () => {
    const crewPos = crewWithPositions.find(c => c.id === activeCrew.id)!;
    const currentTile = gameState.tiles.find(t => t.x === crewPos.x && t.y === crewPos.y)!;

    if (gameState.nanites < 30 || gameState.exoMaterials < 40) {
      addLog(`Insufficient building inventory. Requires 30 Nanites & 40 Exo-Materials to structure a beacon.`, "warning");
      return;
    }

    if (currentTile.type === "lander") {
      addLog(`Constructing a beacon at landing center is redundant. Base shield covers this coordinate.`, "warning");
      return;
    }

    audio.playSuccess();

    setGameState((prev) => {
      // Deduct materials
      const nextNanites = prev.nanites - 30;
      const nextMaterials = prev.exoMaterials - 40;

      // Update current tile to contain safe beacon features (halts O2 burn!)
      const updatedTiles = prev.tiles.map((t) => {
        if (t.x === crewPos.x && t.y === crewPos.y) {
          return {
            ...t,
            scanned: true,
            hazardLevel: 0,
            hazardDescription: undefined,
            scannedDetails: "Portable atmospheric oxygen beacon active here."
          };
        }
        return t;
      });

      return {
        ...prev,
        nanites: nextNanites,
        exoMaterials: nextMaterials,
        tiles: updatedTiles
      };
    });

    addLog(`BEACON_DEPLOYED: Constructed a self-powering atmospheric life-pod at (${crewPos.x}, ${crewPos.y}). Oxygen levels secured.`, "success");
    advanceTime();
  };

  // Perform active crew special ability
  const handleUseAbility = (memberId: string) => {
    const member = gameState.crew.find(m => m.id === memberId);
    if (!member || member.specialAbility.currentCooldown > 0 || member.status === "Deceased") return;

    audio.playHeal();

    setGameState((prev) => {
      const updatedCrew = prev.crew.map((m) => {
        // Base ability cooldown
        if (m.id === memberId) {
          const withCooldown = {
            ...m,
            specialAbility: {
              ...m.specialAbility,
              currentCooldown: m.specialAbility.cooldown
            }
          };

          // Apply local ability effects
          if (member.role === "Commander") {
            // Rallying Pulse: boosts energy of all on same tile
            const cmdPos = crewWithPositions.find(c => c.id === memberId)!;
            return {
              ...withCooldown,
              energy: Math.min(100, m.energy + 35)
            };
          } else if (member.role === "Xenobiologist") {
            // Flora Restorative: heals self completely
            return {
              ...withCooldown,
              health: Math.min(100, m.health + 45)
            };
          } else if (member.role === "Combat Engineer") {
            // Aerosol Sealant: seals O2 leaks
            return {
              ...withCooldown,
              oxygen: Math.min(100, m.oxygen + 50)
            };
          } else if (member.role === "Cyberneticist") {
            // Overclock stamina and shields
            return {
              ...withCooldown,
              energy: Math.min(100, m.energy + 40)
            };
          }
        }

        // Apply external group buffs (e.g., Commander's Rallying Pulse buffing others on same tile)
        if (member.role === "Commander") {
          const cmdPos = crewWithPositions.find(c => c.id === memberId)!;
          const otherPos = crewWithPositions.find(c => c.id === m.id)!;
          if (cmdPos.x === otherPos.x && cmdPos.y === otherPos.y && m.status !== "Deceased") {
            return {
              ...m,
              energy: Math.min(100, m.energy + 35)
            };
          }
        }

        return m;
      });

      return {
        ...prev,
        crew: updatedCrew
      };
    });

    addLog(`ABILITY_ACTIVATED: ${member.name} triggered special protocol: "${member.specialAbility.name.toUpperCase()}".`, "success");
    advanceTime();
  };

  // Get current sector tile the selected crew is standing on
  const activeCrewPos = crewWithPositions.find(c => c.id === activeCrew.id)!;
  const currentStandTile = gameState.tiles.find(t => t.x === activeCrewPos.x && t.y === activeCrewPos.y)!;

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col relative select-none font-sans overflow-x-hidden antialiased">
      
      {/* Background ambient pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(6,182,212,0.06),transparent)] pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(18,24,38,0.25)_1px,transparent_1px),linear-gradient(90deg,rgba(18,24,38,0.25)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

      {/* Main HUD Header */}
      <header className="px-6 py-4 bg-slate-950/90 border-b border-slate-800/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 z-10 sticky top-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-purple-600 flex items-center justify-center border border-cyan-400/30 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <Compass className="w-5 h-5 text-cyan-300 animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-sm font-black tracking-[0.25em] font-mono bg-gradient-to-r from-cyan-400 via-slate-100 to-purple-400 bg-clip-text text-transparent">
              ASTRAEA_DISCOVERY // PLANET_DECK
            </h1>
            <p className="text-[10px] font-mono text-slate-500 tracking-wider">
              PROCEDURAL LUNAR SURVEY ENGINE // REV_3.5
            </p>
          </div>
        </div>

        {/* Global Stockpiles */}
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800/80 flex items-center gap-2">
            <span className="text-[9px] text-slate-500 font-bold block">NANITES:</span>
            <span className="text-cyan-400 font-bold">{gameState.nanites}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800/80 flex items-center gap-2">
            <span className="text-[9px] text-slate-500 font-bold block">EXO_MATS:</span>
            <span className="text-amber-500 font-bold">{gameState.exoMaterials}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800/80 flex items-center gap-2">
            <span className="text-[9px] text-slate-400 font-bold block">ALIEN_CORES:</span>
            <span className="text-purple-400 font-extrabold animate-pulse">
              {gameState.securedRelics} / {gameState.totalRelicsToFind}
            </span>
          </div>
          
          {/* Calendar Clock */}
          <div className="px-3 py-1 border border-cyan-500/30 bg-cyan-500/5 rounded-lg flex items-center gap-3 text-cyan-300">
            <div className="flex flex-col text-right">
              <span className="text-[9px] text-cyan-500 uppercase leading-none">DAY {gameState.day}</span>
              <span className="text-[11px] font-bold tracking-wider leading-none mt-0.5">{gameState.timeOfDay}</span>
            </div>
            <CircleGauge className="w-5 h-5 text-cyan-400 animate-pulse" />
          </div>

          {/* Sound Controls */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsMuted(!isMuted)}
              id="btn-toggle-sound"
              className="p-2 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-slate-700 transition"
              title={isMuted ? "Unmute Synthesizer" : "Mute Synthesizer"}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={resetGame}
              id="btn-reset-game"
              className="p-2 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-slate-700 transition"
              title="Reset Mission"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Grid Layout Area */}
      <main className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-7xl mx-auto w-full">
        
        {/* Left Column: Crew Manifest (span 3) */}
        <section className="lg:col-span-3 flex flex-col gap-6 h-full">
          <CrewManifest
            crew={gameState.crew}
            selectedCrewId={gameState.selectedCrewId}
            onSelectCrew={(id) => {
              setGameState(prev => ({ ...prev, selectedCrewId: id }));
              audio.playBeep(640, 0.05, "sine");
            }}
            onUseAbility={handleUseAbility}
          />

          <div className="p-4 rounded-xl border border-slate-800/80 bg-slate-950/80 backdrop-blur-md space-y-3 font-mono text-[11px]">
            <h4 className="font-bold text-cyan-400 text-xs flex items-center gap-1.5 border-b border-slate-900 pb-1">
              <Info className="w-3.5 h-3.5" /> COMMAND DIRECTIVES
            </h4>
            <div className="space-y-1.5 text-slate-400">
              <p>📍 Click on adjacent <span className="text-emerald-400">scanned</span> grid coordinate to walk. Uses O₂ and stamina.</p>
              <p>⚡ Select crew and scan unscanned tiles within distance using sensors (Cost: 15 EN).</p>
              <p>👾 Unscanned, anomaly, and hazardous tiles trigger <span className="text-purple-400">AI Procedural Encounters</span>.</p>
              <p>🛸 Walk back to the center <span className="text-cyan-300">Lander</span> (4, 4) to heal, recharge, and unload items!</p>
            </div>
            <button
              onClick={() => setShowHowToPlay(!showHowToPlay)}
              id="btn-help-toggle"
              className="w-full py-1.5 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 transition"
            >
              {showHowToPlay ? "HIDE MANUAL" : "VIEW SURVIVAL MANUAL"}
            </button>
          </div>
        </section>

        {/* Center Column: Planet Exploration Grid Map (span 6) */}
        <section className="lg:col-span-6 flex flex-col gap-6">
          
          {/* Survival Manual overlay if expanded */}
          {showHowToPlay && (
            <div className="p-4 rounded-xl border border-cyan-500/20 bg-cyan-950/10 backdrop-blur-md relative overflow-hidden">
              <div className="absolute right-[-40px] top-[-40px] w-24 h-24 bg-cyan-400/5 rounded-full blur-2xl" />
              <button
                onClick={() => setShowHowToPlay(false)}
                id="btn-close-how-to-play"
                className="absolute top-3 right-3 text-xs text-slate-500 hover:text-cyan-400 font-mono"
              >
                DISMISS [X]
              </button>
              <h3 className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase mb-2">
                ASTRAEA SURVIVAL COMPENDIUM
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-2 font-sans">
                You are piloting a human survey team exploring a hostile procedural exoplanet. Your mission is to recover three buried **Alien Cores** located in the distant corners of the map and carry them back to the center **Lander**.
              </p>
              <div className="grid grid-cols-2 gap-3 text-[10px] font-mono text-slate-400 pt-1.5 border-t border-slate-900/60">
                <div>
                  <strong className="text-cyan-300 font-bold">1. SCANNING:</strong> Scanners reveal biomes, dangerous weather anomalies, resource nodes, and data traces.
                </div>
                <div>
                  <strong className="text-amber-400 font-bold">2. RECOVERING:</strong> Unscanned sectors spark random atmospheric AI dilemmas. Risk checks yield high nanites and tech blueprints.
                </div>
              </div>
            </div>
          )}

          {/* Planet Grid Screen */}
          <div className="flex flex-col bg-slate-950/80 border border-slate-800/80 rounded-2xl overflow-hidden shadow-2xl relative">
            
            {/* Sector details strip */}
            <div className="px-4 py-3 bg-slate-900/40 border-b border-slate-800/60 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  SELECTED_SECTOR: ({activeCrewPos.x}, {activeCrewPos.y}) // {currentStandTile.biome.toUpperCase()}
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-500 uppercase">
                BIOME_ZONES: 5 CLUSTERS
              </span>
            </div>

            {/* Grid Box */}
            <div className="p-4 bg-[#05080f] flex items-center justify-center overflow-auto min-h-[460px]">
              <div className="grid grid-cols-9 gap-1.5 aspect-square w-full max-w-[460px]">
                {gameState.tiles.map((tile) => {
                  const isCrewHere = crewWithPositions.filter((c) => c.x === tile.x && c.y === tile.y && c.status !== "Deceased");
                  const isActiveSelection = gameState.activeTileCoordinates?.x === tile.x && gameState.activeTileCoordinates?.y === tile.y;
                  const isStandTile = activeCrewPos.x === tile.x && activeCrewPos.y === tile.y;
                  const adjacentToCrew = areCoordinatesAdjacent(activeCrewPos.x, activeCrewPos.y, tile.x, tile.y);

                  // Styling constants for Biomes
                  let borderStyle = "border-slate-900 bg-slate-950/80";
                  let glowStyle = "";
                  
                  if (tile.revealed || tile.scanned) {
                    if (tile.type === "lander") {
                      borderStyle = "border-cyan-400 bg-cyan-950/30 shadow-[inset_0_0_12px_rgba(34,211,238,0.25)]";
                    } else if (tile.biome === "Radioactive Spires") {
                      borderStyle = "border-lime-500/35 bg-lime-950/5";
                    } else if (tile.biome === "Crystallized Sinks") {
                      borderStyle = "border-cyan-500/35 bg-cyan-950/5";
                    } else if (tile.biome === "Bioluminescent Marsh") {
                      borderStyle = "border-purple-500/35 bg-purple-950/5";
                    } else if (tile.biome === "Acidic Dunes") {
                      borderStyle = "border-amber-500/35 bg-amber-950/5";
                    } else if (tile.biome === "Volcanic Crags") {
                      borderStyle = "border-rose-500/35 bg-rose-950/5";
                    }
                  }

                  return (
                    <div
                      key={tile.id}
                      onClick={() => {
                        setGameState(prev => ({ ...prev, activeTileCoordinates: { x: tile.x, y: tile.y } }));
                        audio.playBeep(700, 0.04, "sine");
                      }}
                      id={`tile-cell-${tile.x}-${tile.y}`}
                      className={`relative aspect-square rounded-lg border flex flex-col items-center justify-center transition-all duration-300 cursor-pointer select-none group ${borderStyle} ${
                        isActiveSelection
                          ? "ring-2 ring-cyan-400 border-cyan-400 scale-[1.03] z-10 shadow-[0_0_12px_rgba(6,182,212,0.3)]"
                          : adjacentToCrew && tile.revealed && !isStandTile
                          ? "hover:border-cyan-500/60 hover:scale-105"
                          : ""
                      }`}
                    >
                      {/* Fog of war overlay */}
                      {!tile.revealed && (
                        <div className="absolute inset-0 bg-slate-950 rounded-lg flex items-center justify-center border border-slate-950">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-800 opacity-30 group-hover:bg-cyan-500/40 transition" />
                        </div>
                      )}

                      {/* Content representation */}
                      {tile.revealed && (
                        <>
                          {/* Lander Graphic */}
                          {tile.type === "lander" && (
                            <div className="text-cyan-400 font-bold font-mono text-[9px] animate-pulse">
                              BASE
                            </div>
                          )}

                          {/* Alien Relic Graphic */}
                          {tile.type === "relic" && tile.revealed && (
                            <div className="text-purple-400 animate-bounce text-xs font-mono font-black" title="ALIEN CORES">
                              CORE
                            </div>
                          )}

                          {/* Anomaly / Ruins Graphics */}
                          {tile.type === "anomaly" && tile.scanned && (
                            <div className="text-amber-400 font-mono text-[9px]">ANMLY</div>
                          )}
                          {tile.type === "ruin" && tile.scanned && (
                            <div className="text-purple-300 font-mono text-[9px]">RUINS</div>
                          )}

                          {/* Hazards warning dots */}
                          {tile.hazardLevel > 0 && tile.scanned && (
                            <div className="absolute top-1 right-1 flex gap-0.5">
                              {Array.from({ length: Math.min(3, tile.hazardLevel) }).map((_, i) => (
                                <div key={i} className="w-1 h-1 rounded-full bg-rose-500" />
                              ))}
                            </div>
                          )}

                          {/* Resources Glimmer dot */}
                          {tile.type === "mineral" && tile.scanned && (
                            <div className={`w-1.5 h-1.5 rounded-full absolute bottom-1 right-1 ${tile.resourceType === "nanites" ? "bg-cyan-400" : "bg-amber-400"}`} />
                          )}

                          {/* Unscanned Question symbol */}
                          {!tile.scanned && tile.type !== "lander" && (
                            <HelpCircle className="w-3.5 h-3.5 text-slate-700 absolute bottom-1 left-1" />
                          )}

                          {/* Crew Tokens */}
                          {isCrewHere.length > 0 && (
                            <div className="absolute inset-0 flex flex-wrap items-center justify-center p-1 gap-0.5 pointer-events-none z-10">
                              {isCrewHere.map((crew) => (
                                <div
                                  key={crew.id}
                                  className={`px-1 rounded text-[8px] font-bold font-mono tracking-tighter text-slate-950 flex items-center justify-center ${
                                    crew.id === activeCrew.id
                                      ? "bg-cyan-400 border border-slate-950 animate-pulse scale-110"
                                      : "bg-slate-300 border border-slate-700"
                                  }`}
                                >
                                  {crew.portrait}
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      )}

                      {/* Subtle coordinates stamp on hover */}
                      <span className="absolute bottom-0.5 right-0.5 text-[6px] text-slate-800 font-mono opacity-0 group-hover:opacity-100 transition">
                        {tile.x},{tile.y}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sector Operations Dashboard */}
            {gameState.activeTileCoordinates && (() => {
              const selTile = gameState.tiles.find(t => t.x === gameState.activeTileCoordinates!.x && t.y === gameState.activeTileCoordinates!.y)!;
              const crewPos = crewWithPositions.find(c => c.id === activeCrew.id)!;
              const dist = Math.max(Math.abs(crewPos.x - selTile.x), Math.abs(crewPos.y - selTile.y));
              const isAdjacent = areCoordinatesAdjacent(crewPos.x, crewPos.y, selTile.x, selTile.y);
              const isHere = crewPos.x === selTile.x && crewPos.y === selTile.y;

              const hasRadarTech = gameState.techTree.find(t => t.id === "tech_radar")?.unlocked;
              const scanRange = hasRadarTech ? 2 : 1;
              const canScan = dist <= scanRange;

              // Carrying capacity
              const carryingRelics = (activeCrew as any).relicsCount || 0;
              const carryingMaterials = (activeCrew as any).materialsCount || 0;
              const carryingNanites = (activeCrew as any).nanitesCount || 0;

              return (
                <div className="p-4 bg-slate-900/60 border-t border-slate-800/60 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
                  
                  {/* Left Column: Coordinates details */}
                  <div className="space-y-1">
                    <h5 className="text-[10px] text-slate-500 font-bold uppercase">SECTOR_TELEMETRY</h5>
                    <div className="space-y-0.5 text-slate-300 text-[11px]">
                      <div>Coordinates: <span className="text-cyan-400">({selTile.x}, {selTile.y})</span></div>
                      <div>Zone Biome: <span className="text-slate-200">{selTile.biome}</span></div>
                      {selTile.scanned ? (
                        <>
                          <div>Elevation Rating: <span className="text-slate-200">LVL {selTile.elevation}/3</span></div>
                          <div>Sector Hazard: <span className={selTile.hazardLevel > 0 ? "text-rose-400 font-semibold" : "text-emerald-400"}>
                            {selTile.hazardLevel > 0 ? `LVL ${selTile.hazardLevel}/5` : "SAFE"}
                          </span></div>
                          {selTile.resourceAmount > 0 && (
                            <div>Resources: <span className="text-emerald-400 font-bold">{selTile.resourceAmount} {selTile.resourceType === "nanites" ? "Nanites" : "Exo-materials"}</span></div>
                          )}
                          {selTile.hazardDescription && (
                            <div className="text-[9px] text-rose-500 leading-tight italic mt-1 font-sans">{selTile.hazardDescription}</div>
                          )}
                        </>
                      ) : (
                        <div className="text-slate-500 italic mt-1 font-sans">Sector unscanned. Scan coordinates to reveal threat matrices and resource yields.</div>
                      )}
                    </div>
                  </div>

                  {/* Middle Column: Carrying Cargo holding */}
                  <div className="space-y-1 bg-slate-950/40 p-2 rounded border border-slate-800/40">
                    <h5 className="text-[10px] text-cyan-400 font-bold uppercase flex items-center gap-1">
                      <Wind className="w-3 h-3" /> SUIT CARGO: {activeCrew.name}
                    </h5>
                    <div className="space-y-0.5 text-[11px] text-slate-400">
                      <div>Oxygen Carry: <span className="text-slate-200">{activeCrew.oxygen}%</span></div>
                      <div>Energy (Stamina): <span className="text-slate-200">{activeCrew.energy}%</span></div>
                      <div className="text-emerald-400 font-bold">
                        Carrying: {carryingRelics} Cores, {carryingMaterials} Mats, {carryingNanites} Nanites
                      </div>
                      {isHere && selTile.type === "lander" && (
                        <div className="text-[10px] text-slate-500 italic font-sans">Secured inside Lander Aegis-7.</div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Tactical Action Buttons */}
                  <div className="flex flex-col gap-1.5 justify-center">
                    {/* ORDER MOVE BUTTON */}
                    {isAdjacent && selTile.revealed && activeCrew.status !== "Deceased" && (
                      <button
                        onClick={() => handleMoveCrew(selTile)}
                        id="btn-action-move"
                        className="py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition select-none cursor-pointer text-center active:scale-95"
                      >
                        ORDER DEPLOYMENT
                      </button>
                    )}

                    {/* SCAN BUTTON */}
                    {!selTile.scanned && canScan && activeCrew.status !== "Deceased" && (
                      <button
                        onClick={() => handleSensorScan(selTile)}
                        id="btn-action-scan"
                        className="py-1.5 rounded bg-purple-950/40 text-purple-300 border border-purple-500/50 hover:bg-purple-500 hover:text-slate-950 transition select-none cursor-pointer text-center active:scale-95"
                      >
                        SENSOR SCAN (15 EN)
                      </button>
                    )}

                    {/* BUILD OUTPOST PORTABLE BEACON BUTTON */}
                    {isHere && selTile.type !== "lander" && !selTile.scannedDetails && (
                      <button
                        onClick={handleBuildBeacon}
                        id="btn-action-beacon"
                        className="py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-300 hover:text-cyan-400 hover:border-cyan-500/50 transition font-bold select-none cursor-pointer text-center active:scale-95"
                        title="Structures a safe zone that stops suit oxygen drain"
                      >
                        STRUCTURE BEACON
                      </button>
                    )}
                  </div>

                </div>
              );
            })()}

          </div>
        </section>

        {/* Right Column: Console Log, Research Lab & Mission Deck (span 3) */}
        <section className="lg:col-span-3 flex flex-col gap-6 h-full">
          
          {/* Research Upgrade center */}
          <ResearchTree
            technologies={gameState.techTree}
            availableTechPoints={gameState.techPoints}
            onUnlockTech={handleUnlockTech}
          />

          {/* Scrolling Terminal Output Console */}
          <ConsoleLogs
            logs={gameState.logs}
            onClear={() => setGameState(prev => ({ ...prev, logs: [] }))}
          />
        </section>

      </main>

      {/* Interactive Encounter Modal Popup (Express API integrated) */}
      <EncounterModal
        encounter={activeEncounter}
        loading={encounterLoading}
        activeCrew={activeCrew}
        securedRelics={gameState.securedRelics}
        day={gameState.day}
        onResolve={handleResolveEncounter}
        onClose={() => {
          setEncounterModalOpen(false);
          setActiveEncounter(null);
          advanceTime(); // counts as active time
        }}
      />

      {/* Victory Backdrop Screen */}
      {gameState.missionStatus === "Victory" && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-slate-950/95 backdrop-blur-xl animate-fade-in text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-cyan-500 to-purple-500 flex items-center justify-center shadow-[0_0_40px_rgba(34,211,238,0.4)] border border-cyan-400">
            <CheckCircle className="w-10 h-10 text-slate-950" />
          </div>
          <div className="space-y-2 max-w-lg">
            <h2 className="text-2xl font-black font-mono tracking-widest text-cyan-400">
              MISSION_SUCCESSFUL // CORES_SECURED
            </h2>
            <p className="text-slate-400 text-xs font-mono leading-relaxed">
              Congratulations, Commander Thorne and crew! You have successfully resolved all sector anomalies, avoided fatal atmospheric breaches, and secured exactly three Alien Energy Matrix Cores inside Lander Aegis-7's containment bay.
            </p>
            <p className="text-purple-300 text-xs italic font-sans leading-relaxed">
              The high-density nanotech and dimensional physics modules are safe for orbital retrieval. Deep-space telemetry logs have been logged and validated.
            </p>
          </div>
          <button
            onClick={resetGame}
            id="btn-victory-restart"
            className="px-6 py-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold tracking-widest font-mono text-xs shadow-lg transition duration-200 active:scale-95 cursor-pointer"
          >
            INITIATE DEEPER EXPLORATION
          </button>
        </div>
      )}

      {/* Defeat Backdrop Screen */}
      {gameState.missionStatus === "Defeat" && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 bg-slate-950/95 backdrop-blur-xl text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-slate-900 flex items-center justify-center border border-rose-500 shadow-[0_0_30px_rgba(239,68,68,0.3)] animate-pulse">
            <XCircle className="w-10 h-10 text-rose-500" />
          </div>
          <div className="space-y-2 max-w-lg">
            <h2 className="text-2xl font-black font-mono tracking-widest text-rose-500 animate-pulse">
              ALL_SIGNS_OFFLINE // CREW_LOST
            </h2>
            <p className="text-slate-400 text-xs font-mono leading-relaxed">
              Fatal error. All four human crew members have perished in the field due to cold midnight hazard drops, atmospheric asphyxiation, or fatal anomalous contacts.
            </p>
            <p className="text-slate-500 text-xs font-mono">
              Lander Aegis-7 remains silent. Planetary orbit telemetry closed.
            </p>
          </div>
          <button
            onClick={resetGame}
            id="btn-defeat-restart"
            className="px-6 py-3 rounded-lg bg-rose-950/40 text-rose-400 border border-rose-500 hover:bg-rose-500 hover:text-slate-950 transition font-bold tracking-widest font-mono text-xs active:scale-95 cursor-pointer"
          >
            DEPLOY RESCUE EXEPDITION
          </button>
        </div>
      )}

    </div>
  );
}
