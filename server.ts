import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

// Initialize Express
const app = express();
const PORT = 3000;

app.use(express.json());

// List of offline fallback encounters in case the Gemini API Key is missing or error occurs
const OFFLINE_ENCOUNTERS = [
  {
    title: "Crystalline Resonator",
    description: "Your team stumbles upon an ancient, crystalline obelisk that hums at a low frequency. Energy scans detect a volatile containment field housing high-density nanotech.",
    biome: "Crystallized Sinks",
    dangerLevel: 2,
    choices: [
      {
        id: "crystal_sci",
        text: "Analyze the harmonic resonance of the obelisk",
        requiredSkill: "science",
        difficulty: 4,
        successProbability: 0.75,
        successOutcome: {
          narrative: "Using your acoustic sensors, you isolate the exact node frequency, harmlessly shutting down the safety shield. The obelisk slides open, offering ancient nanite cores.",
          healthEffect: 0,
          energyEffect: -10,
          oxygenEffect: -5,
          resources: { nanites: 45, materials: 10, techPoints: 30, relics: 0 }
        },
        failureOutcome: {
          narrative: "A miscalculation triggers a high-pitched feedback loop, shattering nearby crystalline structures. Sharp shrapnel peppers the crew's exosuits.",
          healthEffect: -25,
          energyEffect: -15,
          oxygenEffect: -10,
          resources: { nanites: 10, materials: 5, techPoints: 5, relics: 0 }
        }
      },
      {
        id: "crystal_eng",
        text: "Bypass the energy containment cell manually",
        requiredSkill: "engineering",
        difficulty: 6,
        successProbability: 0.6,
        successOutcome: {
          narrative: "You splice the power couplers with surgical precision. The core vents safely, and you retrieve a pristine alien generator module.",
          healthEffect: 0,
          energyEffect: -15,
          oxygenEffect: -5,
          resources: { nanites: 20, materials: 40, techPoints: 45, relics: 0 }
        },
        failureOutcome: {
          narrative: "An arc of static electricity discharges directly into the crew's power pack, draining suit reserves and scorching armor plates.",
          healthEffect: -15,
          energyEffect: -40,
          oxygenEffect: -5,
          resources: { nanites: 5, materials: 10, techPoints: 10, relics: 0 }
        }
      },
      {
        id: "crystal_safe",
        text: "Safely mine the surrounding minerals instead",
        requiredSkill: "survival",
        difficulty: 2,
        successProbability: 0.9,
        successOutcome: {
          narrative: "Deciding the obelisk is too risky, you use basic plasma torches to gather raw silicate minerals from the surrounding rock.",
          healthEffect: 0,
          energyEffect: -10,
          oxygenEffect: -15,
          resources: { nanites: 15, materials: 25, techPoints: 5, relics: 0 }
        },
        failureOutcome: {
          narrative: "A micro-tremor causes a heavy crystalline stalactite to collapse nearby, bruising the crew's shoulders and damaging oxygen intake pipes.",
          healthEffect: -10,
          energyEffect: -10,
          oxygenEffect: -20,
          resources: { nanites: 5, materials: 5, techPoints: 0, relics: 0 }
        }
      }
    ]
  },
  {
    title: "Radioactive Geyser",
    description: "An iridescent mist rises from a venting thermal shaft. Geo-thermal readings indicate high concentrations of raw fissionable material, but the ambient radiation is climbing rapidly.",
    biome: "Radioactive Spires",
    dangerLevel: 3,
    choices: [
      {
        id: "rad_survival",
        text: "Rig a custom chemical scrubber to seal the vent",
        requiredSkill: "survival",
        difficulty: 5,
        successProbability: 0.7,
        successOutcome: {
          narrative: "Using local clay composites, you construct an airtight seal over the geyser. The local radiation drops immediately, and you recover purified isotope samples.",
          healthEffect: 0,
          energyEffect: -20,
          oxygenEffect: -10,
          resources: { nanites: 15, materials: 35, techPoints: 20, relics: 0 }
        },
        failureOutcome: {
          narrative: "The seal ruptures under pressure! A spray of hot, radioactive vapor engulfs your hazard shields, leaking radioactive isotopes into the lifepack.",
          healthEffect: -35,
          energyEffect: -15,
          oxygenEffect: -25,
          resources: { nanites: 0, materials: 5, techPoints: 5, relics: 0 }
        }
      },
      {
        id: "rad_sci",
        text: "Calibrate sensors to map the subterranean radioactive pathways",
        requiredSkill: "science",
        difficulty: 4,
        successProbability: 0.8,
        successOutcome: {
          narrative: "By logging the seismic and radiological pulses, you gain deep insight into the planet's core mechanics, transmitting invaluable geological data to the lander.",
          healthEffect: -5,
          energyEffect: -15,
          oxygenEffect: -15,
          resources: { nanites: 10, materials: 10, techPoints: 50, relics: 0 }
        },
        failureOutcome: {
          narrative: "Intense electromagnetic interference scrambles your scanning instruments, erasing your system logs and draining the battery.",
          healthEffect: -5,
          energyEffect: -35,
          oxygenEffect: -15,
          resources: { nanites: 0, materials: 0, techPoints: 5, relics: 0 }
        }
      },
      {
        id: "rad_combat",
        text: "Deploy a demolition charge to collapse the overhanging spire",
        requiredSkill: "combat",
        difficulty: 5,
        successProbability: 0.65,
        successOutcome: {
          narrative: "A controlled shockwave causes the heavy stone spire to collapse, burying the hot radioactive vent. Out of the rubble, you recover ancient tech fragments shaken loose.",
          healthEffect: -5,
          energyEffect: -25,
          oxygenEffect: -10,
          resources: { nanites: 30, materials: 30, techPoints: 15, relics: 0 }
        },
        failureOutcome: {
          narrative: "The charge is mistimed! Rockfall strikes the party directly, shattering critical armor components and causing minor lacerations.",
          healthEffect: -30,
          energyEffect: -20,
          oxygenEffect: -10,
          resources: { nanites: 10, materials: 10, techPoints: 0, relics: 0 }
        }
      }
    ]
  },
  {
    title: "Spores of the Under-Canopy",
    description: "Enormous bioluminescent fungal caps tower above your crew. They release puffballs of glowing spores that behave like a hive-mind network, interfering with radio communications.",
    biome: "Bioluminescent Marsh",
    dangerLevel: 1,
    choices: [
      {
        id: "marsh_sci",
        text: "Sample the fungal spores for organic computing data",
        requiredSkill: "science",
        difficulty: 3,
        successProbability: 0.85,
        successOutcome: {
          narrative: "Your analysis reveals the spores share binary pulses. By mirroring their code, you map their biome neural structure and salvage organic processors.",
          healthEffect: 0,
          energyEffect: -10,
          oxygenEffect: -15,
          resources: { nanites: 20, materials: 15, techPoints: 40, relics: 0 }
        },
        failureOutcome: {
          narrative: "The spores clog your exosuit's atmospheric intake valves. The suit works double time, wasting valuable oxygen before resetting filters.",
          healthEffect: -5,
          energyEffect: -10,
          oxygenEffect: -35,
          resources: { nanites: 5, materials: 5, techPoints: 10, relics: 0 }
        }
      },
      {
        id: "marsh_survival",
        text: "Use heat torches to clear a path through the dense mycelium",
        requiredSkill: "survival",
        difficulty: 3,
        successProbability: 0.8,
        successOutcome: {
          narrative: "A quick blast of low-intensity fire burns a clear corridor. In the ashes of the mycelium, you find half-melted alien materials.",
          healthEffect: 0,
          energyEffect: -15,
          oxygenEffect: -10,
          resources: { nanites: 25, materials: 30, techPoints: 5, relics: 0 }
        },
        failureOutcome: {
          narrative: "The scorched fungus releases a toxic thermal backdraft, singing the crew's suit seams and reducing lung efficiency.",
          healthEffect: -15,
          energyEffect: -15,
          oxygenEffect: -25,
          resources: { nanites: 5, materials: 10, techPoints: 0, relics: 0 }
        }
      },
      {
        id: "marsh_combat",
        text: "Establish an perimeter sweep to fend off approaching marsh fauna",
        requiredSkill: "combat",
        difficulty: 4,
        successProbability: 0.75,
        successOutcome: {
          narrative: "Your defensive posture deters multi-legged mud-stalkers. Spotting a discarded alien drone container in their nesting den, you harvest it safely.",
          healthEffect: 0,
          energyEffect: -20,
          oxygenEffect: -10,
          resources: { nanites: 40, materials: 20, techPoints: 20, relics: 0 }
        },
        failureOutcome: {
          narrative: "The creatures ambush you from the bioluminescent muck. You manage to drive them off, but not before taking deep claw marks on armor sections.",
          healthEffect: -20,
          energyEffect: -25,
          oxygenEffect: -15,
          resources: { nanites: 10, materials: 5, techPoints: 0, relics: 0 }
        }
      }
    ]
  },
  {
    title: "The Sinking Reliquary",
    description: "Deep in the shifting dunes, you spot the triangular apex of an ancient alien structure. It is slowly sinking into a pool of highly acidic sand. You must act fast.",
    biome: "Acidic Dunes",
    dangerLevel: 4,
    choices: [
      {
        id: "dunes_eng",
        text: "Build a modular scaffold to stabilize the structure",
        requiredSkill: "engineering",
        difficulty: 6,
        successProbability: 0.65,
        successOutcome: {
          narrative: "Deploying rapid-hardening resin and carbon-fiber rods, you successfully lock the ruin in place. The crew descends safely, extracting a flawless Alien Power Core!",
          healthEffect: 0,
          energyEffect: -25,
          oxygenEffect: -15,
          resources: { nanites: 15, materials: 25, techPoints: 40, relics: 1 }
        },
        failureOutcome: {
          narrative: "The acid sand dissolves the supports before they cure. The ruins shift violently, trapping the engineer's boot and causing high friction burn and air loss.",
          healthEffect: -25,
          energyEffect: -25,
          oxygenEffect: -30,
          resources: { nanites: 0, materials: 10, techPoints: 10, relics: 0 }
        }
      },
      {
        id: "dunes_survival",
        text: "Rappel down the sand slide to quickly snatch what you can",
        requiredSkill: "survival",
        difficulty: 5,
        successProbability: 0.75,
        successOutcome: {
          narrative: "With perfect balance, you glide down the dune face, grab an alien interface pad, and pull yourself up right as the structure is swallowed.",
          healthEffect: -5,
          energyEffect: -15,
          oxygenEffect: -15,
          resources: { nanites: 10, materials: 10, techPoints: 50, relics: 0 }
        },
        failureOutcome: {
          narrative: "You slip into the acidic mire! The suit's acid seals hold, but the abrasive chemical bath corrodes vital life support wiring.",
          healthEffect: -20,
          energyEffect: -20,
          oxygenEffect: -35,
          resources: { nanites: 5, materials: 5, techPoints: 10, relics: 0 }
        }
      },
      {
        id: "dunes_combat",
        text: "Blaster-blast open the external vault wall from a distance",
        requiredSkill: "combat",
        difficulty: 5,
        successProbability: 0.7,
        successOutcome: {
          narrative: "A high-impact rifle shot cracks the outer seal. Internal mechanisms eject structural components, landing safely on the solid sandbank.",
          healthEffect: 0,
          energyEffect: -20,
          oxygenEffect: -10,
          resources: { nanites: 35, materials: 15, techPoints: 20, relics: 0 }
        },
        failureOutcome: {
          narrative: "The blast triggers a premature internal collapse, sealing the vault forever and sending a cloud of toxic sand over your position.",
          healthEffect: -15,
          energyEffect: -15,
          oxygenEffect: -20,
          resources: { nanites: 5, materials: 5, techPoints: 0, relics: 0 }
        }
      }
    ]
  },
  {
    title: "Crustal Vent Fracture",
    description: "A seismic surge fractures the obsidian floor beneath you. Hot pyroclastic ash fills the atmosphere, and you detect anomalous thermal pulses pointing to ancient thermal extractors below.",
    biome: "Volcanic Crags",
    dangerLevel: 4,
    choices: [
      {
        id: "volc_eng",
        text: "Tap the magma conduits to charge your energy cells",
        requiredSkill: "engineering",
        difficulty: 7,
        successProbability: 0.55,
        successOutcome: {
          narrative: "You rig an inductive coupling across the magmatic flow, dumping raw thermal juice straight into your equipment banks. Energy reserves are fully restored!",
          healthEffect: 0,
          energyEffect: 60,
          oxygenEffect: -10,
          resources: { nanites: 20, materials: 20, techPoints: 30, relics: 0 }
        },
        failureOutcome: {
          narrative: "A pressure spike ruptures your power couplers, causing a dramatic back-surge that short-circuits your electronics and inflicts heavy plasma burns.",
          healthEffect: -30,
          energyEffect: -50,
          oxygenEffect: -15,
          resources: { nanites: 5, materials: 5, techPoints: 5, relics: 0 }
        }
      },
      {
        id: "volc_survival",
        text: "Navigate the active pyroclastic flows safely",
        requiredSkill: "survival",
        difficulty: 4,
        successProbability: 0.8,
        successOutcome: {
          narrative: "You read the cooling crust patterns expertly, finding a safe path to an exposed alien geothermal core and harvesting precious alloys.",
          healthEffect: 0,
          energyEffect: -20,
          oxygenEffect: -15,
          resources: { nanites: 15, materials: 45, techPoints: 15, relics: 0 }
        },
        failureOutcome: {
          narrative: "A pocket of toxic sulfur gas vents directly beneath you. The gas breaches the neck seals, causing severe respiratory distress and suit corrosion.",
          healthEffect: -25,
          energyEffect: -15,
          oxygenEffect: -35,
          resources: { nanites: 5, materials: 10, techPoints: 0, relics: 0 }
        }
      },
      {
        id: "volc_sci",
        text: "Scan the magnetic distortions of the thermal flow",
        requiredSkill: "science",
        difficulty: 5,
        successProbability: 0.75,
        successOutcome: {
          narrative: "You isolate the high-intensity magnetic signatures of an ancient cooling lattice, downloading complex tectonic stabilization records.",
          healthEffect: -5,
          energyEffect: -15,
          oxygenEffect: -15,
          resources: { nanites: 10, materials: 10, techPoints: 55, relics: 0 }
        },
        failureOutcome: {
          narrative: "The intense heat and magnetic field melt your sensor probes, scrambling your diagnostic suite and destroying valuable telemetry.",
          healthEffect: -10,
          energyEffect: -25,
          oxygenEffect: -15,
          resources: { nanites: 0, materials: 5, techPoints: 5, relics: 0 }
        }
      }
    ]
  }
];

// Helper to initialize Gemini Client Lazily (using process.env.GEMINI_API_KEY)
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey.trim() !== "") {
      try {
        aiClient = new GoogleGenAI({
          apiKey: apiKey,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            },
          },
        });
        console.log("Successfully initialized server-side Gemini client.");
      } catch (err) {
        console.error("Failed to initialize GoogleGenAI client:", err);
        aiClient = null;
      }
    } else {
      console.warn("GEMINI_API_KEY is not defined or is placeholder. Using backup procedural encounter generation.");
    }
  }
  return aiClient;
}

// REST route to generate a sci-fi procedural encounter using Gemini AI
app.post("/api/generate-event", async (req, res) => {
  const { biome, dangerLevel, crewMember, securedRelics, day } = req.body;

  console.log(`Generating encounter for biome: ${biome}, danger level: ${dangerLevel}, crew: ${crewMember?.name}`);

  const ai = getAiClient();

  if (!ai) {
    // If Gemini API is offline/unavailable, return a highly appropriate fallback encounter
    const filteredFallbacks = OFFLINE_ENCOUNTERS.filter(
      (e) => e.biome === biome || e.dangerLevel <= dangerLevel
    );
    const selectedFallback =
      filteredFallbacks.length > 0
        ? filteredFallbacks[Math.floor(Math.random() * filteredFallbacks.length)]
        : OFFLINE_ENCOUNTERS[0];

    // Modify fallback details to match the specific active crew member's name
    const customizedEncounter = JSON.parse(JSON.stringify(selectedFallback));
    customizedEncounter.description = `[Backup AI Node Active] ${customizedEncounter.description}`;
    customizedEncounter.choices.forEach((choice: any) => {
      choice.successOutcome.narrative = choice.successOutcome.narrative.replace("the crew's", `${crewMember?.name || "the crew"}'s`);
      choice.successOutcome.narrative = choice.successOutcome.narrative.replace("the engineer's", `${crewMember?.name || "the engineer"}'s`);
      choice.failureOutcome.narrative = choice.failureOutcome.narrative.replace("the crew's", `${crewMember?.name || "the crew"}'s`);
      choice.failureOutcome.narrative = choice.failureOutcome.narrative.replace("the engineer's", `${crewMember?.name || "the engineer"}'s`);
    });

    return res.json({
      success: true,
      source: "offline_procedural_generator",
      encounter: customizedEncounter,
    });
  }

  try {
    const systemPrompt = `You are an advanced atmospheric sci-fi world-building AI engine for a tactical exploration rogue-lite game named "Lost Alien Technology Explorer".
Your objective is to generate a highly detailed, atmospheric, text-based interactive choice encounter tailored precisely to:
- The Planet Biome: "${biome}"
- The Crew Member at the site: "${crewMember?.name}" (Role: "${crewMember?.role}")
- Sector Danger Level: ${dangerLevel} (Scale 1 to 5, where 1 is moderate, 5 is lethal)
- Mission Progress: Day ${day}, Relics Recovered: ${securedRelics}

Return a single JSON block conforming exactly to the requested Schema. Ensure choices feel distinct:
1. A Scientific choice (requires "science"): focused on scanning, deciphering, logging, bio-analysis.
2. An Engineering/Combat/Tactical choice (requires "engineering" or "combat"): focused on rewiring, blasting, piloting, physical devices.
3. A Survival/Defensive choice (requires "survival"): focused on safety, environment navigation, rationed conservation.

All numeric effects MUST be balanced:
- "healthEffect", "energyEffect", and "oxygenEffect" must be realistic integers representing changes to the crew member's stats.
- Success outcomes should be positive or neutral.
- Failure outcomes should be negative (damage to health, depletion of energy/oxygen).
- Resources (nanites, materials, techPoints) should be awarded appropriately. If it is a high-danger sector, rewards should be richer.
- "relics" should only be 1 in a very rare, high difficulty (difficulty >= 7) encounter, otherwise 0.`;

    const userPrompt = `Generate a unique sci-fi encounter where ${crewMember?.name} (${crewMember?.role}) encounters an anomaly in the ${biome} biome. The danger level is ${dangerLevel}/5. Write rich prose that makes the user feel the isolation of this hostile alien world.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["title", "description", "biome", "dangerLevel", "choices"],
          properties: {
            title: {
              type: Type.STRING,
              description: "Short dramatic title of the sci-fi event (e.g. 'Anomalous Thermocouple', 'Silicon Spore Swarm')",
            },
            description: {
              type: Type.STRING,
              description: "A highly atmospheric narrative paragraph describing what the crew member sees, hears, or smells, and the immediate dilemma.",
            },
            biome: {
              type: Type.STRING,
              description: "The current biome name.",
            },
            dangerLevel: {
              type: Type.INTEGER,
              description: "The danger level of this sector.",
            },
            choices: {
              type: Type.ARRAY,
              description: "Exactly three choice options that the crew can take.",
              items: {
                type: Type.OBJECT,
                required: ["id", "text", "requiredSkill", "difficulty", "successProbability", "successOutcome", "failureOutcome"],
                properties: {
                  id: { type: Type.STRING },
                  text: {
                    type: Type.STRING,
                    description: "What the crew member will try to do (e.g., 'Calibrate the spectrometer to read the radiation pulses')",
                  },
                  requiredSkill: {
                    type: Type.STRING,
                    description: "The skill checked for this choice. Must be one of: 'science', 'survival', 'engineering', 'combat'.",
                  },
                  difficulty: {
                    type: Type.INTEGER,
                    description: "Skill check difficulty rating (1 to 10).",
                  },
                  successProbability: {
                    type: Type.NUMBER,
                    description: "A float between 0.1 and 0.95 reflecting the chance of success.",
                  },
                  successOutcome: {
                    type: Type.OBJECT,
                    required: ["narrative", "healthEffect", "energyEffect", "oxygenEffect", "resources"],
                    properties: {
                      narrative: {
                        type: Type.STRING,
                        description: "Prose text describing the positive success outcome and what the crew member salvaged.",
                      },
                      healthEffect: {
                        type: Type.INTEGER,
                        description: "Health change (usually 0 or minor healing like +10).",
                      },
                      energyEffect: {
                        type: Type.INTEGER,
                        description: "Energy change (depletion, e.g., -10 to -20).",
                      },
                      oxygenEffect: {
                        type: Type.INTEGER,
                        description: "Oxygen change (depletion, e.g., -5 to -15).",
                      },
                      resources: {
                        type: Type.OBJECT,
                        required: ["nanites", "materials", "techPoints", "relics"],
                        properties: {
                          nanites: { type: Type.INTEGER },
                          materials: { type: Type.INTEGER },
                          techPoints: { type: Type.INTEGER },
                          relics: { type: Type.INTEGER, description: "Highly rare. Usually 0 unless high difficulty." },
                        },
                      },
                    },
                  },
                  failureOutcome: {
                    type: Type.OBJECT,
                    required: ["narrative", "healthEffect", "energyEffect", "oxygenEffect", "resources"],
                    properties: {
                      narrative: {
                        type: Type.STRING,
                        description: "Prose text describing the failure outcome, the hazard encountered, and the damage suffered.",
                      },
                      healthEffect: {
                        type: Type.INTEGER,
                        description: "Negative change to health (e.g., -15 to -35).",
                      },
                      energyEffect: {
                        type: Type.INTEGER,
                        description: "Negative change to energy (e.g., -20 to -45).",
                      },
                      oxygenEffect: {
                        type: Type.INTEGER,
                        description: "Negative change to oxygen (e.g., -15 to -40).",
                      },
                      resources: {
                        type: Type.OBJECT,
                        required: ["nanites", "materials", "techPoints", "relics"],
                        properties: {
                          nanites: { type: Type.INTEGER },
                          materials: { type: Type.INTEGER },
                          techPoints: { type: Type.INTEGER },
                          relics: { type: Type.INTEGER },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("Received empty response text from Gemini API.");
    }

    const encounter = JSON.parse(text.trim());
    return res.json({
      success: true,
      source: "gemini_ai_procedural_generator",
      encounter,
    });
  } catch (err: any) {
    console.error("Gemini API call failed, reverting to backup procedural engine:", err);
    // Return backup encounter
    const filteredFallbacks = OFFLINE_ENCOUNTERS.filter(
      (e) => e.biome === biome || e.dangerLevel <= dangerLevel
    );
    const selectedFallback =
      filteredFallbacks.length > 0
        ? filteredFallbacks[Math.floor(Math.random() * filteredFallbacks.length)]
        : OFFLINE_ENCOUNTERS[0];

    const customizedEncounter = JSON.parse(JSON.stringify(selectedFallback));
    customizedEncounter.description = `[Backup AI Active - Network Fault] ${customizedEncounter.description}`;

    return res.json({
      success: true,
      source: "offline_procedural_generator_fallback",
      encounter: customizedEncounter,
    });
  }
});

// Setup Vite Dev Server / Static Hosting
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development mode
    console.log("Configuring Vite middleware in Development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production mode
    console.log("Configuring Static hosting in Production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Lost Alien Tech server started on http://0.0.0.0:${PORT}`);
  });
}

startServer();
