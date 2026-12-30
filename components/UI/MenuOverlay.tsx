
import React, { useEffect, useState } from 'react';
import { GameState, Mission, CharacterType, CharacterInfo } from '../../types';
import { getDailyMissions } from '../../services/contentService';

const AVAILABLE_CHARACTERS: CharacterInfo[] = [
  {
    type: CharacterType.STANDARD,
    name: "Agile Scout",
    description: "Fast turning and high jump. The standard choice.",
    cost: 0,
    stats: { agility: 0.9, strength: 0.1 }
  },
  {
    type: CharacterType.HEAVY,
    name: "Temple Titan",
    description: "Slower turning but can smash through stone walls.",
    cost: 100,
    stats: { agility: 0.4, strength: 1.0 }
  }
];

interface MenuOverlayProps {
  gameState: GameState;
  score: number;
  coins: number;
  totalCoins: number;
  selectedCharacter: CharacterType;
  onSelectCharacter: (type: CharacterType) => void;
  onStart: () => void;
  onRestart: () => void;
  deathQuote: string;
}

const MenuOverlay: React.FC<MenuOverlayProps> = ({ 
  gameState, 
  score, 
  coins, 
  totalCoins,
  selectedCharacter,
  onSelectCharacter,
  onStart, 
  onRestart,
  deathQuote 
}) => {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loadingMissions, setLoadingMissions] = useState(false);
  const [showCharacters, setShowCharacters] = useState(false);
  const [showControlHint, setShowControlHint] = useState(true);

  useEffect(() => {
    if (gameState === GameState.MENU) {
      setLoadingMissions(true);
      getDailyMissions().then(m => {
        setMissions(m);
        setLoadingMissions(false);
      });
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      const timer = setTimeout(() => setShowControlHint(false), 4000);
      return () => clearTimeout(timer);
    }
  }, [gameState]);

  const [displayScore, setDisplayScore] = useState(0);
  const [displayCoins, setDisplayCoins] = useState(0);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      const step = () => {
        setDisplayScore(prev => {
          const diff = score - prev;
          if (Math.abs(diff) < 1) return score;
          return prev + diff * 0.15;
        });
        setDisplayCoins(prev => {
          const diff = coins - prev;
          if (Math.abs(diff) < 0.1) return coins;
          return prev + diff * 0.2;
        });
        requestAnimationFrame(step);
      };
      const anim = requestAnimationFrame(step);
      return () => cancelAnimationFrame(anim);
    } else {
        setDisplayScore(score);
        setDisplayCoins(coins);
    }
  }, [score, coins, gameState]);

  if (gameState === GameState.PLAYING || gameState === GameState.PAUSED) {
    return (
      <div className="absolute top-0 left-0 w-full p-4 sm:p-8 pointer-events-none flex flex-col h-full text-white">
        <div className="flex justify-between items-start">
          <div className="flex flex-col bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl transition-all" aria-label="Score">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400 mb-1">Distance</span>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl sm:text-4xl font-black italic tabular-nums leading-none">{Math.round(displayScore)}</span>
              <span className="text-xs font-bold opacity-50 italic">m</span>
            </div>
          </div>
          <div className="flex flex-col items-end bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl transition-all" aria-label="Coins">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-yellow-400 mb-1">Collected</span>
            <div className="flex items-center gap-3">
              <span className="text-3xl sm:text-4xl font-black italic text-yellow-400 tabular-nums leading-none">{Math.floor(displayCoins)}</span>
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-yellow-600 to-yellow-300 border-2 border-yellow-200/50 shadow-[0_0_15px_rgba(250,204,21,0.4)] animate-pulse" />
            </div>
          </div>
        </div>

        {showControlHint && (
          <div className="mt-auto mb-10 mx-auto transition-opacity duration-1000 animate-bounce">
            <div className="bg-black/60 backdrop-blur-xl border border-white/20 px-6 py-4 rounded-full flex gap-8 items-center">
              <div className="flex flex-col items-center">
                <div className="flex gap-1 mb-1">
                  <div className="w-4 h-4 rounded-sm border border-white/30 flex items-center justify-center text-[8px]">L</div>
                  <div className="w-4 h-4 rounded-sm border border-emerald-400/60 flex items-center justify-center text-[8px] text-emerald-400">R</div>
                </div>
                <span className="text-[8px] font-bold uppercase tracking-widest opacity-60 text-center">Tap Sides to Move</span>
              </div>
              <div className="w-px h-6 bg-white/20" />
              <div className="flex flex-col items-center">
                <div className="w-4 h-6 rounded-sm border border-white/30 flex items-center justify-center mb-1">
                  <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-ping" />
                </div>
                <span className="text-[8px] font-bold uppercase tracking-widest opacity-60 text-center">Swipe / Center Jump</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 text-white">
      <div className="w-full max-w-md bg-zinc-900/90 border border-white/10 rounded-[2.5rem] p-8 flex flex-col items-center shadow-[0_32px_64px_-16px_rgba(0,0,0,0.6)] overflow-hidden relative max-h-[90vh]">
        <div className="absolute -top-24 -left-24 w-64 h-64 bg-emerald-600/30 rounded-full blur-[100px]" />
        <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-yellow-600/20 rounded-full blur-[100px]" />

        {gameState === GameState.MENU ? (
          <>
            <div className="w-full flex justify-between items-center mb-10 z-10">
              <div className="flex flex-col">
                <h1 className="text-4xl font-black italic tracking-tighter leading-none bg-gradient-to-r from-emerald-400 via-white to-yellow-400 bg-clip-text text-transparent">
                  TEMPLE DASH
                </h1>
                <p className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.4em] mt-1">AI Chronicles</p>
              </div>
              <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-4 py-2">
                <div className="w-2 h-2 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.6)]" />
                <span className="text-yellow-400 font-black tabular-nums">{totalCoins}</span>
              </div>
            </div>

            {!showCharacters ? (
              <>
                <div className="w-full space-y-4 mb-8 overflow-y-auto pr-1 max-h-[44vh] z-10 custom-scrollbar">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.25em]">Vanguard Training</h3>
                    <div className="h-px flex-1 mx-4 bg-zinc-800" />
                  </div>
                  {loadingMissions ? (
                    <div className="space-y-3">
                      <div className="h-16 bg-white/5 rounded-2xl animate-pulse" />
                      <div className="h-16 bg-white/5 rounded-2xl animate-pulse" />
                    </div>
                  ) : missions.length === 0 ? (
                    <div className="bg-white/5 p-5 rounded-3xl border border-white/5">
                      <p className="text-xs font-bold text-zinc-300">New Data Pending</p>
                      <p className="text-[10px] text-zinc-500 mt-1 uppercase tracking-wider">
                        Re-syncing missions from the temple core...
                      </p>
                    </div>
                  ) : (
                    missions.map((m, i) => (
                      <div key={i} className="bg-white/5 p-4 rounded-2xl border border-white/5 flex justify-between items-center group hover:bg-white/10 transition-all cursor-default">
                        <div className="flex gap-4 items-center">
                          <div className="w-1 h-8 bg-emerald-500 rounded-full opacity-40" />
                          <div>
                            <p className="text-xs font-black text-emerald-400 uppercase tracking-wide">{m.title}</p>
                            <p className="text-[10px] text-zinc-400 font-medium">{m.description}</p>
                          </div>
                        </div>
                        <div className="bg-black/30 rounded-lg px-2 py-1 border border-yellow-500/20">
                          <p className="text-[10px] font-black text-yellow-500">+{m.reward}©</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="w-full flex flex-col gap-4 mt-auto z-10">
                  <button 
                    type="button"
                    onClick={() => setShowCharacters(true)}
                    className="w-full py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl font-bold text-[10px] uppercase tracking-[0.3em] transition-all focus:outline-none"
                  >
                    Configure Runner
                  </button>
                  <button 
                    type="button"
                    onClick={onStart}
                    autoFocus
                    className="w-full py-6 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-2xl font-black text-xl italic tracking-tight hover:brightness-110 transition-all active:scale-[0.98] shadow-[0_20px_40px_-12px_rgba(16,185,129,0.4)]"
                  >
                    INITIATE RUN
                  </button>
                </div>
              </>
            ) : (
              <div className="w-full z-10 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="flex items-center gap-4 mb-8">
                  <button onClick={() => setShowCharacters(false)} className="p-2 hover:bg-white/5 rounded-full transition-colors">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                  </button>
                  <h2 className="text-2xl font-black italic tracking-tight">RUNNER SELECT</h2>
                </div>

                <div className="space-y-4 mb-8">
                  {AVAILABLE_CHARACTERS.map((char) => {
                    const isSelected = selectedCharacter === char.type;
                    const isLocked = char.cost > totalCoins && char.cost > 0;
                    return (
                      <div 
                        key={char.type}
                        onClick={() => !isLocked && onSelectCharacter(char.type)}
                        className={`p-5 rounded-3xl border-2 transition-all cursor-pointer relative overflow-hidden ${
                          isSelected ? 'border-emerald-500 bg-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.2)]' : 'border-white/5 bg-white/5'
                        } ${isLocked ? 'opacity-40 grayscale' : 'hover:border-white/20'}`}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-black italic text-lg leading-none">{char.name}</h4>
                            <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-widest mt-1">{char.description}</p>
                          </div>
                          {char.cost > 0 && (
                            <div className="flex items-center gap-1.5 bg-black/40 rounded-full px-2 py-1 border border-yellow-500/20">
                              <span className="text-[10px] font-black text-yellow-500">{char.cost}</span>
                              <div className="w-2 h-2 rounded-full bg-yellow-500" />
                            </div>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 mt-4">
                          <div>
                            <div className="flex justify-between text-[7px] font-black uppercase tracking-widest text-zinc-500 mb-1">
                              <span>Agility</span>
                              <span className="text-emerald-400">{Math.round(char.stats.agility * 100)}%</span>
                            </div>
                            <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                              <div className="h-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" style={{ width: `${char.stats.agility * 100}%` }} />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[7px] font-black uppercase tracking-widest text-zinc-500 mb-1">
                              <span>Durability</span>
                              <span className="text-red-400">{Math.round(char.stats.strength * 100)}%</span>
                            </div>
                            <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                              <div className="h-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" style={{ width: `${char.stats.strength * 100}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                <button 
                  type="button"
                  onClick={() => setShowCharacters(false)}
                  className="w-full py-5 bg-emerald-600 hover:bg-emerald-500 rounded-2xl font-black text-xs uppercase tracking-[0.3em] transition-all shadow-xl"
                >
                  Confirm Selection
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="w-full flex flex-col items-center z-10 animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 rounded-full bg-red-500/10 border-2 border-red-500/30 flex items-center justify-center mb-6">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
            </div>
            
            <h2 className="text-4xl font-black italic mb-2 text-white uppercase tracking-tight">MISSION FAILED</h2>
            <p className="text-red-500 text-[10px] font-black uppercase tracking-[0.4em] mb-8">System Malfunction</p>

            <div className="w-full bg-black/40 border border-white/5 rounded-3xl p-6 mb-8 relative">
              <div className="absolute top-0 left-8 px-2 bg-zinc-900 border-x border-white/5 -translate-y-1/2">
                <span className="text-[8px] font-black text-zinc-500 uppercase tracking-widest">Final Logs</span>
              </div>
              <p className="text-zinc-300 italic text-center text-sm leading-relaxed font-medium">
                “{deathQuote || 'The temple guards have reclaimed this sector.'}”
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 w-full mb-8">
              <div className="bg-white/5 p-5 rounded-3xl border border-white/5 transition-transform hover:scale-105">
                <p className="text-[8px] uppercase font-black text-zinc-500 mb-1 tracking-widest">Distance</p>
                <div className="flex items-baseline gap-1">
                  <p className="text-3xl font-black italic tabular-nums leading-none">{Math.floor(score)}</p>
                  <span className="text-[10px] opacity-40 italic">m</span>
                </div>
              </div>
              <div className="bg-white/5 p-5 rounded-3xl border border-white/5 transition-transform hover:scale-105">
                <p className="text-[8px] uppercase font-black text-zinc-500 mb-1 tracking-widest">Rewards</p>
                <div className="flex items-center gap-2">
                  <p className="text-3xl font-black italic text-yellow-400 tabular-nums leading-none">{coins}</p>
                  <div className="w-4 h-4 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.4)]" />
                </div>
              </div>
            </div>

            <button 
              type="button"
              onClick={onRestart}
              className="w-full py-6 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-2xl font-black text-xl italic tracking-tight hover:brightness-110 transition-all active:scale-[0.98] shadow-[0_20px_40px_-12px_rgba(202,138,4,0.4)] mb-4"
            >
              REBOOT RUNNER
            </button>
            <button 
              type="button"
              onClick={() => window.location.reload()}
              className="text-zinc-500 text-[10px] font-black uppercase tracking-[0.3em] hover:text-white transition-colors"
            >
              Terminate Session
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MenuOverlay;
