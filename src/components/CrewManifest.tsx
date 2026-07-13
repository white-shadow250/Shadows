import React from "react";
import { CrewMember } from "../types";
import { Heart, Activity, Wind, CircleGauge, Award, Power, Star } from "lucide-react";

interface CrewManifestProps {
  crew: CrewMember[];
  selectedCrewId: string | null;
  onSelectCrew: (id: string) => void;
  onUseAbility: (id: string) => void;
}

export const CrewManifest: React.FC<CrewManifestProps> = ({
  crew,
  selectedCrewId,
  onSelectCrew,
  onUseAbility,
}) => {
  const getRoleColor = (role: CrewMember["role"]) => {
    switch (role) {
      case "Commander":
        return "border-amber-500/80 text-amber-400 bg-amber-500/10";
      case "Xenobiologist":
        return "border-emerald-500/80 text-emerald-400 bg-emerald-500/10";
      case "Combat Engineer":
        return "border-cyan-500/80 text-cyan-400 bg-cyan-500/10";
      case "Cyberneticist":
        return "border-purple-500/80 text-purple-400 bg-purple-500/10";
    }
  };

  const getStatusColor = (status: CrewMember["status"]) => {
    switch (status) {
      case "Healthy":
        return "text-emerald-400 bg-emerald-500/15 border-emerald-500/30";
      case "Wounded":
        return "text-rose-400 bg-rose-500/15 border-rose-500/30 animate-pulse";
      case "Asphyxiated":
        return "text-blue-400 bg-blue-500/15 border-blue-500/30 animate-pulse";
      case "Exhausted":
        return "text-amber-400 bg-amber-500/15 border-amber-500/30";
      case "Deceased":
        return "text-slate-500 bg-slate-900 border-slate-700 opacity-60";
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-950/80 border border-slate-800/80 rounded-xl overflow-hidden shadow-2xl backdrop-blur-md">
      {/* Panel Header */}
      <div className="px-4 py-3 bg-slate-900/60 border-b border-slate-800/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <span className="text-sm font-mono font-bold tracking-widest text-slate-200">
            CREW_MANIFEST // LIFE_SUPPORT
          </span>
        </div>
        <span className="text-[10px] font-mono text-slate-500">
          HEALTHY_SGN: {crew.filter((c) => c.status !== "Deceased").length}/4
        </span>
      </div>

      {/* Crew Grid */}
      <div className="flex-1 p-3 overflow-y-auto space-y-3 max-h-[550px] scrollbar-thin scrollbar-thumb-slate-800">
        {crew.map((member) => {
          const isSelected = selectedCrewId === member.id;
          const isDead = member.status === "Deceased";
          const roleColor = getRoleColor(member.role);
          const statusBadge = getStatusColor(member.status);

          // Health percentage style
          const hpPercent = (member.health / member.maxHealth) * 100;
          const oxPercent = (member.oxygen / member.maxOxygen) * 100;
          const enPercent = (member.energy / member.maxEnergy) * 100;

          return (
            <div
              key={member.id}
              onClick={() => !isDead && onSelectCrew(member.id)}
              id={`crew-card-${member.id}`}
              className={`relative group flex flex-col p-3 rounded-lg border transition duration-300 cursor-pointer ${
                isDead
                  ? "border-slate-800 bg-slate-950/40 cursor-not-allowed"
                  : isSelected
                  ? "border-cyan-500/90 bg-slate-900/50 shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                  : "border-slate-800/70 bg-slate-950/60 hover:border-slate-700 hover:bg-slate-900/30"
              }`}
            >
              {/* Top Row: Name and Status */}
              <div className="flex items-start justify-between gap-1.5 mb-2.5">
                <div className="flex items-center gap-2">
                  {/* Portrait Placeholder with initial */}
                  <div
                    className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold font-mono shrink-0 ${roleColor}`}
                  >
                    {member.portrait}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-200 group-hover:text-cyan-300 transition font-mono">
                      {member.name}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {member.role}
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${statusBadge}`}
                >
                  {member.status.toUpperCase()}
                </span>
              </div>

              {/* Middle Row: Life Support Bars */}
              <div className="space-y-1.5 mb-3">
                {/* Health Bar */}
                <div className="flex items-center gap-2">
                  <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <div className="flex-1 bg-slate-900 h-2 rounded overflow-hidden border border-slate-800/60">
                    <div
                      className={`h-full transition-all duration-500 ${
                        hpPercent < 35
                          ? "bg-rose-600 animate-pulse"
                          : hpPercent < 60
                          ? "bg-amber-500"
                          : "bg-rose-500"
                      }`}
                      style={{ width: `${hpPercent}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-slate-300 w-9 text-right">
                    HP {member.health}
                  </span>
                </div>

                {/* Oxygen Bar */}
                <div className="flex items-center gap-2">
                  <Wind className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <div className="flex-1 bg-slate-900 h-2 rounded overflow-hidden border border-slate-800/60">
                    <div
                      className="h-full bg-blue-400 transition-all duration-500"
                      style={{ width: `${oxPercent}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-slate-300 w-9 text-right">
                    O₂ {member.oxygen}%
                  </span>
                </div>

                {/* Energy Bar */}
                <div className="flex items-center gap-2">
                  <CircleGauge className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <div className="flex-1 bg-slate-900 h-2 rounded overflow-hidden border border-slate-800/60">
                    <div
                      className="h-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${enPercent}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-slate-300 w-9 text-right">
                    EN {member.energy}%
                  </span>
                </div>
              </div>

              {/* Skills Display */}
              <div className="grid grid-cols-4 gap-1.5 p-1.5 bg-slate-900/40 rounded border border-slate-800/60 text-center mb-3 text-[10px] font-mono text-slate-400">
                <div>
                  <span className="block text-[8px] text-slate-500">SCI</span>
                  <span className="text-emerald-400 font-bold">
                    {member.skills.science}
                  </span>
                </div>
                <div>
                  <span className="block text-[8px] text-slate-500">SURV</span>
                  <span className="text-amber-400 font-bold">
                    {member.skills.survival}
                  </span>
                </div>
                <div>
                  <span className="block text-[8px] text-slate-500">ENG</span>
                  <span className="text-cyan-400 font-bold">
                    {member.skills.engineering}
                  </span>
                </div>
                <div>
                  <span className="block text-[8px] text-slate-500">CMB</span>
                  <span className="text-rose-400 font-bold">
                    {member.skills.combat}
                  </span>
                </div>
              </div>

              {/* Special Ability Button */}
              {!isDead && (
                <div className="flex items-center justify-between pt-1 border-t border-slate-900">
                  <div className="text-[9px] text-slate-400 max-w-[70%] font-sans leading-tight">
                    <span className="font-bold text-cyan-400 block font-mono text-[8px] tracking-wider">
                      ABILITY: {member.specialAbility.name.toUpperCase()}
                    </span>
                    {member.specialAbility.description}
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (member.specialAbility.currentCooldown === 0) {
                        onUseAbility(member.id);
                      }
                    }}
                    disabled={member.specialAbility.currentCooldown > 0}
                    id={`btn-ability-${member.id}`}
                    className={`px-2 py-1 text-[9px] font-mono font-bold rounded flex items-center gap-1 transition ${
                      member.specialAbility.currentCooldown > 0
                        ? "bg-slate-900 text-slate-600 border border-slate-800/60 cursor-not-allowed"
                        : "bg-cyan-950/40 hover:bg-cyan-500 hover:text-slate-950 text-cyan-400 border border-cyan-500/50 cursor-pointer active:scale-95"
                    }`}
                  >
                    <Power className="w-2.5 h-2.5 shrink-0" />
                    {member.specialAbility.currentCooldown > 0
                      ? `CD: ${member.specialAbility.currentCooldown}`
                      : "READY"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
