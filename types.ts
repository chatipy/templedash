
export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAMEOVER = 'GAMEOVER',
  PAUSED = 'PAUSED'
}

export enum Lane {
  LEFT = -2,
  CENTER = 0,
  RIGHT = 2
}

export enum PlayerAction {
  RUNNING = 'RUNNING',
  JUMPING = 'JUMPING',
  SLIDING = 'SLIDING',
  CRASHED = 'CRASHED'
}

export enum CharacterType {
  STANDARD = 'STANDARD',
  HEAVY = 'HEAVY'
}

export interface CharacterInfo {
  type: CharacterType;
  name: string;
  description: string;
  cost: number;
  stats: {
    agility: number; // turning speed
    strength: number; // ability to smash
  };
}

export interface ObstacleData {
  id: string;
  type: 'JUMP' | 'SLIDE' | 'WALL' | 'FIRE_TRAP' | 'SWINGING_OBJECT';
  lane: Lane;
  z: number;
  heightScale: number;
  rotation: number;
}

export interface CoinData {
  id: string;
  lane: Lane;
  z: number;
}

export interface Mission {
  title: string;
  description: string;
  reward: number;
}
