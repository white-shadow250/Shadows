import React, { useState, useEffect } from "react";
import { AlienEncounter, CrewMember, GameEventChoice, BiomeType } from "../types";
import { AlertOctagon, Orbit, HelpCircle, ShieldAlert, Dice5, Check, X, ShieldClose, Loader2 } from "lucide-react";
import audio from "../utils/audio";

interface EncounterModalProps {
  encounter: AlienEncounter | null;
  loading: boolean;
  activeCrew: CrewMember;
  securedRelics: number;
  day: number;
  onResolve: (choice: GameEventChoice, success: boolean) => void;
  onClose: () => void;
}

export const EncounterModal: React.FC<EncounterModalProps> = ({
  encounter,
  loading,
  activeCrew,
  securedRelics,
  day,
  onResolve,
  onClose,
}) => {
  const [selectedChoice, setSelectedChoice] = useState<GameEventChoice | null>(null);
  const [rolling, setRolling] = useState(false);
  const [rollValue, setRollValue] = useState<number | null>(null);
  const [rollResult, setRollResult] = useState<"success" | "failure" | null>(null);

  // Reset local states on encounter load
  useEffect(() => {
    setSelectedChoice(null);
    setRolling(false);
    setRollValue(null);
    setRollResult(null);
  }, [encounter]);

  if (!encounter && !loading) return null;

  const getSkillLabelAndValue = (skill?: string) => {
    if (!skill) return { label: "N/A", val: 0, color: "text-slate-400" };
    switch (skill) {
      case "science":
        return { label: "SCIENCE", val: activeCrew.skills.science, color: "text-emerald-400 border-emerald-500/30" };
      case "survival":
        return { label: "SURVIVAL", val: activeCrew.skills.survival, color: "text-amber-400 border-amber-500/30" };
      case "engineering":
        return { label: "ENGINEERING", val: activeCrew.skills.engineering, color: "text-cyan-400 border-cyan-500/30" };
      case "combat":
        return { label: "COMBAT", val: activeCrew.skills.combat, color: "text-rose-400 border-rose-500/30" };
      default:
        return { label: "GENERAL", val: 5, color: "text-slate-400" };
    }
  };

  // Calculate adjusted probability based on crew's skill level vs check difficulty
  const getAdjustedSuccessChance = (choice: GameEventChoice) => {
    const skillInfo = getSkillLabelAndValue(choice.requiredSkill);
    const skillLevel = skillInfo.val; // 1-10
    
    // Each skill level above/below difficulty shifts probability by 5%
    const skillDiff = skillLevel - choice.difficulty;
    const adjusted = choice.successProbability + skillDiff * 0.05;
    
    // Clamp between 15% and 95%
    return Math.max(0.15, Math.min(0.95, adjusted));
  };

  const handleChoiceSelect = (choice: GameEventChoice) => {
    if (rolling || rollResult) return;
    setSelectedChoice(choice);
    audio.playBeep(520, 0.06, "triangle");
  };

  const executeRoll = () => {
    if (!selectedChoice || rolling || rollResult) return;
    
    setRolling(true);
    audio.playScan();

    const finalProb = getAdjustedSuccessChance(selectedChoice);

    let counter = 0;
    const interval = setInterval(() => {
      setRollValue(Math.floor(Math.random() * 100) + 1);
      counter++;
      if (counter > 15) {
        clearInterval(interval);
        
        // Final roll check
        const actualChance = finalProb * 100;
        const roll = Math.floor(Math.random() * 100) + 1;
        setRollValue(roll);
        
        const isSuccess = roll <= actualChance;
        setRollResult(isSuccess ? "success" : "failure");
        setRolling(false);

        if (isSuccess) {
          audio.playSuccess();
        } else {
          audio.playFailure();
        }
      }
    }, 80);
  };

  const handleDismiss = () => {
    if (!selectedChoice || !rollResult) return;
    onResolve(selectedChoice, rollResult === "success");
  };

  const getDangerBadgeStyle = (level: number) => {
    if (level <= 2) return "border-emerald-500/30 text-emerald-400 bg-emerald-500/5";
    if (level <= 3) return "border-amber-500/30 text-amber-400 bg-amber-500/5";
    return "border-rose-500/30 text-rose-400 bg-rose-500/5 animate-pulse";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Neon scan lines top cover */}
        <div className="h-1.5 w-full bg-gradient-to-r from-purple-500 via-cyan-500 to-rose-500" />

        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center text-center space-y-6 min-h-[400px]">
            <div className="relative">
              <Orbit className="w-16 h-16 text-cyan-400 animate-spin-slow" />
              <Loader2 className="w-8 h-8 text-purple-400 animate-spin absolute inset-0 m-auto" />
            </div>
            <div className="space-y-2">
              <h3 className="text-sm font-mono font-bold tracking-widest text-cyan-400 animate-pulse">
                DECIPHERING_SECTOR_TRANSMISSION...
              </h3>
              <p className="text-xs font-mono text-slate-500">
                AI CORE QUERYING PROCEDURAL ANOMALY PROFILE // SECURE_SOCKET
              </p>
            </div>
          </div>
        ) : encounter ? (
          <>
            {/* Header */}
            <div className="px-5 py-4 bg-slate-900/40 border-b border-slate-800/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-5 h-5 text-amber-500 shrink-0" />
                <div>
                  <span className="text-[9px] font-mono tracking-widest text-slate-500 block">
                    SECTOR // ATMOSPHERIC_EVENT
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-300">
                    {encounter.biome.toUpperCase()}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className={`px-2 py-0.5 rounded border ${getDangerBadgeStyle(encounter.dangerLevel)}`}>
                  THREAT_LVL: {encounter.dangerLevel}/5
                </span>
                <span className="px-2 py-0.5 rounded border border-slate-800 bg-slate-900 text-slate-400">
                  CREW: {activeCrew.name}
                </span>
              </div>
            </div>

            {/* Event Body */}
            <div className="flex-1 p-5 overflow-y-auto space-y-5 scrollbar-thin scrollbar-thumb-slate-800">
              
              {/* Encounter narrative box */}
              {!rollResult ? (
                <div className="space-y-3.5">
                  <h2 className="text-lg font-bold font-mono text-cyan-300 border-l-2 border-cyan-400 pl-2.5">
                    {encounter.title}
                  </h2>
                  <p className="text-sm text-slate-300 font-sans leading-relaxed bg-slate-900/30 p-3.5 rounded-lg border border-slate-800/40">
                    {encounter.description}
                  </p>

                  <div className="text-[10px] font-mono tracking-wider text-slate-500 pt-1">
                    CHOOSE RESOLUTION PATHWAY:
                  </div>

                  {/* Choices list */}
                  <div className="space-y-2.5">
                    {encounter.choices.map((choice) => {
                      const isSelected = selectedChoice?.id === choice.id;
                      const skill = getSkillLabelAndValue(choice.requiredSkill);
                      const adjProb = getAdjustedSuccessChance(choice);

                      return (
                        <div
                          key={choice.id}
                          onClick={() => handleChoiceSelect(choice)}
                          id={`choice-${choice.id}`}
                          className={`group p-3 rounded-xl border transition duration-300 cursor-pointer ${
                            isSelected
                              ? "border-cyan-500 bg-cyan-950/20 shadow-[0_0_15px_rgba(6,182,212,0.1)]"
                              : "border-slate-800 bg-slate-950 hover:border-slate-700 hover:bg-slate-900/20"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2.5 mb-1.5">
                            <span className="text-xs font-semibold text-slate-200 font-sans group-hover:text-cyan-300 transition">
                              {choice.text}
                            </span>
                            
                            {/* Skill Badge */}
                            <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded border whitespace-nowrap ${skill.color}`}>
                              {skill.label} (REQ: {choice.difficulty})
                            </span>
                          </div>

                          {/* Stats and Probability */}
                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-900/60">
                            <span>
                              {activeCrew.name}'s {skill.label}: <strong className="text-slate-300">{skill.val}/10</strong>
                            </span>
                            <span>
                              PROBABILITY:{" "}
                              <strong className={adjProb >= 0.7 ? "text-emerald-400" : adjProb >= 0.45 ? "text-amber-400" : "text-rose-400"}>
                                {Math.round(adjProb * 100)}%
                              </strong>
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* Roll Result Phase */
                <div className="space-y-4">
                  <div className="flex flex-col items-center justify-center p-6 bg-slate-900/20 border border-slate-800 rounded-xl text-center">
                    {/* Dice and rolling display */}
                    <div className="mb-4 relative">
                      <div className={`p-4 rounded-full border border-dashed ${rollResult === "success" ? "border-emerald-500/50" : "border-rose-500/50"}`}>
                        <Dice5 className={`w-12 h-12 ${rolling ? "animate-spin text-purple-400" : rollResult === "success" ? "text-emerald-400" : "text-rose-400"}`} />
                      </div>
                      {!rolling && (
                        <div className={`absolute bottom-[-6px] right-[-6px] w-6 h-6 rounded-full flex items-center justify-center text-slate-950 font-bold ${rollResult === "success" ? "bg-emerald-400" : "bg-rose-400"}`}>
                          {rollResult === "success" ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-mono text-slate-500 tracking-widest block">
                        COSMIC_DICE // ROLL_VALUE
                      </span>
                      <span className="text-2xl font-mono font-black text-slate-200">
                        {rollValue ? `${rollValue}%` : "---"}
                      </span>
                      <span className={`text-sm font-mono font-bold tracking-widest block ${rollResult === "success" ? "text-emerald-400" : "text-rose-400"}`}>
                        {rollResult === "success" ? "SUCCESSFUL CONTACT" : "TRANSMISSION FAILURE"}
                      </span>
                    </div>
                  </div>

                  {/* Outcome Narrative */}
                  <div className="space-y-3 p-4 bg-slate-900/30 rounded-xl border border-slate-800/60">
                    <h3 className="text-xs font-mono font-bold tracking-wider text-slate-400">
                      MISSION LOG ENTRY:
                    </h3>
                    <p className="text-sm text-slate-300 font-sans leading-relaxed">
                      {rollResult === "success"
                        ? selectedChoice?.successOutcome.narrative
                        : selectedChoice?.failureOutcome.narrative}
                    </p>

                    {/* Resources Gained/Lost and Stat Penalties */}
                    <div className="grid grid-cols-2 gap-3.5 pt-3.5 border-t border-slate-900">
                      <div>
                        <span className="block text-[9px] font-mono text-slate-500 mb-1">SUIT STATUS DELTA:</span>
                        <div className="space-y-1 text-xs font-mono">
                          {selectedChoice && (
                            <>
                              {/* Health Delta */}
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Crew Health:</span>
                                <span className={
                                  (rollResult === "success" ? selectedChoice.successOutcome.healthEffect : selectedChoice.failureOutcome.healthEffect) >= 0
                                    ? "text-emerald-400"
                                    : "text-rose-400 font-semibold"
                                }>
                                  {rollResult === "success"
                                    ? (selectedChoice.successOutcome.healthEffect >= 0 ? `+${selectedChoice.successOutcome.healthEffect}` : selectedChoice.successOutcome.healthEffect)
                                    : (selectedChoice.failureOutcome.healthEffect >= 0 ? `+${selectedChoice.failureOutcome.healthEffect}` : selectedChoice.failureOutcome.healthEffect)} HP
                                </span>
                              </div>
                              {/* Energy Delta */}
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Energy (Stamina):</span>
                                <span className={
                                  (rollResult === "success" ? selectedChoice.successOutcome.energyEffect : selectedChoice.failureOutcome.energyEffect) >= 0
                                    ? "text-emerald-400"
                                    : "text-rose-400 font-semibold"
                                }>
                                  {rollResult === "success"
                                    ? (selectedChoice.successOutcome.energyEffect >= 0 ? `+${selectedChoice.successOutcome.energyEffect}` : selectedChoice.successOutcome.energyEffect)
                                    : (selectedChoice.failureOutcome.energyEffect >= 0 ? `+${selectedChoice.failureOutcome.energyEffect}` : selectedChoice.failureOutcome.energyEffect)}%
                                </span>
                              </div>
                              {/* Oxygen Delta */}
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Suit Oxygen:</span>
                                <span className={
                                  (rollResult === "success" ? selectedChoice.successOutcome.oxygenEffect : selectedChoice.failureOutcome.oxygenEffect) >= 0
                                    ? "text-emerald-400"
                                    : "text-rose-400 font-semibold"
                                }>
                                  {rollResult === "success"
                                    ? (selectedChoice.successOutcome.oxygenEffect >= 0 ? `+${selectedChoice.successOutcome.oxygenEffect}` : selectedChoice.successOutcome.oxygenEffect)
                                    : (selectedChoice.failureOutcome.oxygenEffect >= 0 ? `+${selectedChoice.failureOutcome.oxygenEffect}` : selectedChoice.failureOutcome.oxygenEffect)}%
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      <div>
                        <span className="block text-[9px] font-mono text-slate-500 mb-1">RECOVERED TECHNOLOGY:</span>
                        <div className="space-y-1 text-xs font-mono text-emerald-400 font-bold">
                          {selectedChoice && (
                            <>
                              {/* Nanites */}
                              {(rollResult === "success" ? selectedChoice.successOutcome.resources.nanites : selectedChoice.failureOutcome.resources.nanites) > 0 && (
                                <div className="flex items-center justify-between">
                                  <span>Nanites Salvaged:</span>
                                  <span>+{rollResult === "success" ? selectedChoice.successOutcome.resources.nanites : selectedChoice.failureOutcome.resources.nanites}</span>
                                </div>
                              )}
                              {/* Exo-materials */}
                              {(rollResult === "success" ? selectedChoice.successOutcome.resources.materials : selectedChoice.failureOutcome.resources.materials) > 0 && (
                                <div className="flex items-center justify-between">
                                  <span>Exo-Materials:</span>
                                  <span>+{rollResult === "success" ? selectedChoice.successOutcome.resources.materials : selectedChoice.failureOutcome.resources.materials}</span>
                                </div>
                              )}
                              {/* Tech points */}
                              {(rollResult === "success" ? selectedChoice.successOutcome.resources.techPoints : selectedChoice.failureOutcome.resources.techPoints) > 0 && (
                                <div className="flex items-center justify-between">
                                  <span>Tech Data:</span>
                                  <span>+{rollResult === "success" ? selectedChoice.successOutcome.resources.techPoints : selectedChoice.failureOutcome.resources.techPoints} DATA</span>
                                </div>
                              )}
                              {/* Relics */}
                              {(rollResult === "success" ? selectedChoice.successOutcome.resources.relics : selectedChoice.failureOutcome.resources.relics) > 0 && (
                                <div className="flex items-center justify-between text-purple-400 animate-pulse font-extrabold">
                                  <span>ALIEN CORES:</span>
                                  <span>+{rollResult === "success" ? selectedChoice.successOutcome.resources.relics : selectedChoice.failureOutcome.resources.relics} RELIC</span>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Actions Footer */}
            <div className="px-5 py-4 bg-slate-900/20 border-t border-slate-800/60 flex items-center justify-end gap-3.5">
              {!rollResult ? (
                <>
                  <button
                    onClick={onClose}
                    disabled={rolling}
                    id="btn-close-encounter"
                    className="px-4 py-2 text-xs font-mono border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 rounded-lg transition active:scale-95 cursor-pointer"
                  >
                    ABANDON SITE
                  </button>
                  <button
                    onClick={executeRoll}
                    disabled={!selectedChoice || rolling}
                    id="btn-confirm-action"
                    className={`px-5 py-2 text-xs font-mono font-bold rounded-lg flex items-center gap-1.5 transition select-none ${
                      selectedChoice && !rolling
                        ? "bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.3)] hover:scale-[1.02] active:scale-95 cursor-pointer"
                        : "bg-slate-900 text-slate-600 border border-slate-800/60 cursor-not-allowed"
                    }`}
                  >
                    <Dice5 className="w-3.5 h-3.5 shrink-0" />
                    INITIATE ACTION CHECK
                  </button>
                </>
              ) : (
                <button
                  onClick={handleDismiss}
                  id="btn-dismiss-encounter"
                  className="px-5 py-2.5 text-xs font-mono font-bold rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.3)] transition active:scale-95 cursor-pointer"
                >
                  LOG DATA & SECURE SYSTEMS
                </button>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};
