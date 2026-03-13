
import React, { useState, useEffect } from 'react';
import StartScreen from './components/StartScreen';
import GameScreen from './components/GameScreen';
import GameOverScreen from './components/GameOverScreen';
import { GameState, PlayerScore } from './types';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('START');
  const [playerName, setPlayerName] = useState('');
  const [currentScore, setCurrentScore] = useState(0);
  const [leaderboard, setLeaderboard] = useState<PlayerScore[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem('mosquito_leaderboard');
    if (saved) {
      setLeaderboard(JSON.parse(saved));
    }
  }, []);

  const saveScore = (score: number) => {
    const newEntry: PlayerScore = {
      name: playerName,
      score,
      date: Date.now(),
    };
    const updated = [...leaderboard, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    setLeaderboard(updated);
    localStorage.setItem('mosquito_leaderboard', JSON.stringify(updated));
  };

  const handleStartGame = (name: string) => {
    setPlayerName(name);
    setGameState('PLAYING');
    setCurrentScore(0);
  };

  const handleGameOver = (score: number) => {
    setCurrentScore(score);
    saveScore(score);
    setGameState('GAMEOVER');
  };

  const handleRestart = () => {
    setGameState('START');
  };

  return (
    <div className="w-full h-screen overflow-hidden bg-slate-900">
      {gameState === 'START' && (
        <StartScreen onStart={handleStartGame} leaderboard={leaderboard} />
      )}
      {gameState === 'PLAYING' && (
        <GameScreen onEnd={handleGameOver} />
      )}
      {gameState === 'GAMEOVER' && (
        <GameOverScreen 
          score={currentScore} 
          onRestart={handleRestart} 
          leaderboard={leaderboard}
        />
      )}
    </div>
  );
};

export default App;
