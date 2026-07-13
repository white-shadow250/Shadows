import React from "react";
import { Technology } from "../types";
import { Award, Lock, CheckCircle, Orbit, Flame, Cpu, Eye } from "lucide-react";

interface ResearchTreeProps {
  technologies: Technology[];
  availableTechPoints: number;
  onUnlockTech: (id: string) => void;
}

export const ResearchTree: React.FC<ResearchTreeProps> = ({
  technologies,
  availableTechPoints,
  onUnlockTech,
}) => {
  const getCategoryIcon = (category: Technology["category"]) => {
    switch (category) {
      case "Life Support":
        return <Flame className="w-4 h-4 text-rose-400" />;
      case "Quantum Sensors":
        return <Eye className="w-4 h-4 text-emerald-400" />;
      case "Engineering":
        return <Cpu className="w-4 h-4 text-cyan-400" />;
      case "Alien Decryption":
        return <Orbit className="w-4 h-4 text-purple-400" />;
    }
  };

  const getCategoryColor = (category: Technology["category"]) => {
    switch (category) {
      case "Life Support":
        return "border-rose-900/40 bg-rose-950/10 text-rose-300";
      case "Quantum Sensors":
        return "border-emerald-900/40 bg-emerald-950/10 text-emerald-300";
      case "Engineering":
        return "border-cyan-900/40 bg-cyan-950/10 text-cyan-300";
      case "Alien Decryption":
        return "border-purple-900/40 bg-purple-950/10 text-purple-300";
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800/80 rounded-xl overflow-hidden shadow-2xl backdrop-blur-md">
      {/* Panel Header */}
      <div className="px-4 py-3 bg-slate-900/60 border-b border-slate-800/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Orbit className="w-4 h-4 text-purple-400 animate-spin-slow" />
          <span className="text-sm font-mono font-bold tracking-widest text-slate-200">
            RESEARCH_LAB // ALIEN_TECH
          </span>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-mono font-bold">
          <Award className="w-3.5 h-3.5" />
          <span>{availableTechPoints} DATA</span>
        </div>
      </div>

      {/* Lab Interface */}
      <div className="flex-1 p-3 overflow-y-auto space-y-2.5 max-h-[500px] scrollbar-thin scrollbar-thumb-slate-800">
        {technologies.map((tech) => {
          const isAffordable = availableTechPoints >= tech.cost;
          const isUnlocked = tech.unlocked;
          const catColor = getCategoryColor(tech.category);
          const icon = getCategoryIcon(tech.category);

          return (
            <div
              key={tech.id}
              className={`flex flex-col p-3 rounded-lg border transition duration-300 relative overflow-hidden ${
                isUnlocked
                  ? "border-emerald-500/30 bg-emerald-950/5 shadow-[0_0_10px_rgba(16,185,129,0.05)]"
                  : isAffordable
                  ? "border-purple-500/40 bg-slate-900/30 hover:border-purple-500/70"
                  : "border-slate-800 bg-slate-950/40"
              }`}
            >
              {/* Background Glow for Unlocked Tech */}
              {isUnlocked && (
                <div className="absolute right-[-20px] top-[-20px] w-12 h-12 bg-emerald-500/10 rounded-full blur-xl" />
              )}

              {/* Title & Category Row */}
              <div className="flex items-start justify-between gap-1.5 mb-1.5">
                <div className="flex items-center gap-1.5">
                  <div className="shrink-0">{icon}</div>
                  <h4 className="text-xs font-bold font-mono text-slate-200">
                    {tech.name}
                  </h4>
                </div>
                <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded border ${catColor}`}>
                  {tech.category.toUpperCase()}
                </span>
              </div>

              {/* Description */}
              <p className="text-[11px] text-slate-400 font-sans leading-relaxed mb-2.5">
                {tech.description}
                <span className="block mt-1 font-semibold text-cyan-400 text-[10px] font-mono">
                  EFFECT: {tech.effect}
                </span>
              </p>

              {/* Purchase/Status Button bar */}
              <div className="flex items-center justify-between border-t border-slate-900 pt-2 text-[10px] font-mono">
                <span className="text-slate-500">
                  {isUnlocked ? "COMPLETED" : `COST: ${tech.cost} POINTS`}
                </span>

                {isUnlocked ? (
                  <span className="flex items-center gap-1 text-emerald-400 font-bold text-[10px]">
                    <CheckCircle className="w-3.5 h-3.5" />
                    UNLOCKED
                  </span>
                ) : (
                  <button
                    onClick={() => onUnlockTech(tech.id)}
                    disabled={!isAffordable}
                    id={`btn-unlock-${tech.id}`}
                    className={`px-2.5 py-1 text-[10px] font-bold rounded flex items-center gap-1.5 transition ${
                      isAffordable
                        ? "bg-purple-900/60 text-purple-200 border border-purple-500/60 hover:bg-purple-500 hover:text-slate-950 hover:border-purple-400 active:scale-95 cursor-pointer"
                        : "bg-slate-900 text-slate-500 border border-slate-800/60 cursor-not-allowed"
                    }`}
                  >
                    <Lock className="w-3 h-3 shrink-0" />
                    DECRYPT
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
