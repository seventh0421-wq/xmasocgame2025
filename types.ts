
export type GameState = 'START' | 'NAME_INPUT' | 'PROLOGUE' | 'TUTORIAL' | 'PLAYING' | 'DIALOGUE' | 'PUZZLE' | 'ENDING' | 'SHOP';

export type WeatherType = 'SUNNY' | 'RAINY' | 'SNOWY';

export interface Position {
  x: number;
  y: number;
}

export interface Item {
  id: string;
  name: string;
  description: string;
  sprite: string;
  effect: string;
}

export interface Entity {
  id: string;
  name: string;
  pos: Position;
  type: 'NPC' | 'ITEM' | 'SPOT' | 'DECORATION';
  sprite: string;
  dialogue?: string[];
  items?: string[]; // For shops or spots
  unlockAffection?: number; // 解鎖所需的好感度門檻
}

export interface DialogueResult {
  response: string;
  affectionChange: number;
  isEnding: boolean;
  comment?: string;
  yanYuanAction: string;
}
