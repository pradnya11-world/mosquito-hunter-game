
export type GameState = 'START' | 'PLAYING' | 'GAMEOVER';

export interface PlayerScore {
  name: string;
  score: number;
  date: number;
}

export interface Mosquito {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  imageIndex: number;
  isDying?: boolean;
}

export interface Point {
  x: number;
  y: number;
}
