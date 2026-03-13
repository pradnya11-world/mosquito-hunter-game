
import React, { useState } from 'react';
import { PlayerScore } from '../types';
import { audio } from '../utils/audio';

interface Props {
  onStart: (name: string) => void;
  leaderboard: PlayerScore[];
}

const StartScreen: React.FC<Props> = ({ onStart }) => {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      audio.playClick();
      onStart(name.trim());
    }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-green-900 via-slate-900 to-black p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 border border-white/20 shadow-2xl w-full max-w-md text-center transform hover:scale-[1.02] transition-transform">
        <div className="mb-6 flex justify-center">
          <span className="text-8xl animate-bounce">🦟</span>
        </div>
        <h1 className="text-5xl font-bungee text-white mb-2 drop-shadow-lg">
          MOSQUITO <span className="text-green-400">HUNTER</span>
        </h1>
        <p className="text-slate-300 mb-8 italic">Arm your spray, clear the jungle!</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="relative group">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter Your Name"
              className="w-full px-6 py-4 bg-white/5 border-2 border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-green-500 transition-colors text-lg"
              required
            />
            <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none opacity-50">
              👤
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 bg-green-500 hover:bg-green-400 text-slate-900 font-bungee text-2xl rounded-xl transition-all shadow-[0_0_20px_rgba(34,197,94,0.4)] active:scale-95"
          >
            START HUNT
          </button>
        </form>
      </div>
    </div>
  );
};

export default StartScreen;
