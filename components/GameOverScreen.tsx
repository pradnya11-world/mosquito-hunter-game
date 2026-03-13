
import React from 'react';
import { PlayerScore } from '../types';
import { audio } from '../utils/audio';

interface Props {
  score: number;
  onRestart: () => void;
  leaderboard: PlayerScore[];
}

const GameOverScreen: React.FC<Props> = ({ score, onRestart, leaderboard }) => {
  const handleRestart = () => {
    audio.playClick();
    onRestart();
  };

  const isNewHighScore = leaderboard.length > 0 && score >= leaderboard[0].score;

  return (
    <div className="flex flex-col items-center justify-center h-full bg-slate-900 p-4">
      <div className="bg-slate-800 rounded-3xl p-10 border-4 border-slate-700 shadow-2xl w-full max-w-4xl relative overflow-hidden">
        {isNewHighScore && (
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none flex items-center justify-center opacity-10">
            <span className="text-[30rem] animate-pulse">🏆</span>
          </div>
        )}

        <div className="relative z-10">
          <h1 className="text-7xl font-bungee text-white text-center mb-10 tracking-wider">GAME OVER</h1>

          <div className="flex flex-col md:flex-row gap-12 items-center md:items-start">
            {/* Left: Score Section */}
            <div className="flex-1 text-center bg-slate-900/40 backdrop-blur-md rounded-2xl p-10 border border-white/5 h-full flex flex-col justify-center">
              <p className="text-slate-500 font-bungee text-sm mb-2 uppercase tracking-widest">Total Kills</p>
              <h2 className="text-9xl font-bungee text-green-400 mb-6 drop-shadow-[0_0_20px_rgba(74,222,128,0.3)]">{score}</h2>
              {isNewHighScore && (
                  <div className="inline-block bg-yellow-500 text-slate-900 px-6 py-2 rounded-full text-lg font-bungee animate-bounce mx-auto">
                    NEW RECORD!
                  </div>
              )}
            </div>

            {/* Right: Leaderboard Section */}
            <div className="flex-1 w-full">
              <h3 className="text-slate-400 font-bungee text-sm uppercase tracking-widest mb-6 px-2">Top Hunters</h3>
              <div className="space-y-3">
                {leaderboard.map((entry, idx) => (
                  <div 
                      key={idx} 
                      className={`flex justify-between items-center p-4 rounded-xl transition-all ${entry.score === score && entry.date > Date.now() - 10000 ? 'bg-green-500/20 border border-green-500/50 scale-[1.02] shadow-lg' : 'bg-slate-900/60 border border-white/5'}`}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-bungee text-slate-500 text-xl w-8">#{idx + 1}</span>
                      <span className="font-bold text-white text-lg">{entry.name}</span>
                    </div>
                    <span className="font-bungee text-green-400 text-2xl">{entry.score}</span>
                  </div>
                ))}
                {leaderboard.length === 0 && (
                  <p className="text-slate-500 italic p-4">No scores recorded yet!</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-12 text-center">
            <button
              onClick={handleRestart}
              className="px-20 py-6 bg-white text-slate-900 font-bungee text-3xl rounded-2xl hover:bg-slate-200 transition-all shadow-2xl active:scale-95 transform hover:-translate-y-1"
            >
              PLAY AGAIN
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameOverScreen;
