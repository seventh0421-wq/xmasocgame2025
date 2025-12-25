
import { Entity, Item } from './types';

export const TILE_SIZE = 64; 
export const MAP_WIDTH = 15;
export const MAP_HEIGHT = 10;

export const ITEMS: Record<string, Item> = {
  'cocoa': { id: 'cocoa', name: '暖心熱可可', description: '熱騰騰的，最適合冷天。', sprite: '☕', effect: 'SNOWY_BONUS' },
  'umbrella': { id: 'umbrella', name: '透明雨傘', description: '下雨時的體體。', sprite: '🌂', effect: 'RAINY_BONUS' },
  'rose': { id: 'rose', name: '紅玫瑰', description: '永遠的浪漫經典。', sprite: '🌹', effect: 'GENERAL_BONUS' },
  'scarf': { id: 'scarf', name: '手工圍巾', description: '黛鳶親手織的（大概）。', sprite: '🧣', effect: 'HIGH_BONUS' },
  'gloves': { id: 'gloves', name: '暖暖手套', description: '黛鳶原本準備給禍泉的驚喜，卻不小心落在了長椅上。', sprite: '🧤', effect: 'WARM_BONUS' },
  'gift': { id: 'gift', name: '備用禮物', description: '黛鳶原本準備的。', sprite: '🎁', effect: 'STORY_BONUS' },
  'glue': { id: 'glue', name: '完好如初的神奇膠水', description: '傳說中能修復任何破碎之物的膠水。', sprite: '🧪', effect: 'REPAIR' },
  'broken_charm': { id: 'broken_charm', name: '壞掉的吊飾', description: '碎裂的吊飾，需要神奇膠水來修復。', sprite: 'https://i.meee.com.tw/czpFdMC.png', effect: 'PUZZLE' }
};

export const INITIAL_ENTITIES: Entity[] = [
  {
    id: 'yan_yuan',
    name: '黛鳶',
    pos: { x: 10, y: 5 }, 
    type: 'NPC',
    sprite: 'https://emos.plurk.com/cd9736ca2cedf9d06bf3b6148f32e8d6_w47_h48.gif',
    dialogue: [
      "喂……你這傢伙倒是教教我該怎麼做啊。"
    ],
    unlockAffection: 0
  },
  {
    id: 'hu_quan',
    name: '禍泉',
    pos: { x: 11, y: 5 }, 
    type: 'NPC',
    sprite: 'https://emos.plurk.com/091ee5db78d6a181165170543d33acc9_w47_h48.gif',
    dialogue: [
      "（禍泉正低頭看著指尖，肩膀微微顫抖）",
      "「笨蛋黛鳶... 就只會站在那裡發呆嗎？」",
      "「明明這麼冷... 也不會過來抱緊我...」"
    ],
    unlockAffection: 0
  },
  {
    id: 'bench',
    name: '公園長椅',
    pos: { x: 7, y: 8 },
    type: 'SPOT',
    sprite: '🪑',
    items: ['scarf', 'gloves'],
    unlockAffection: 35
  },
  {
    id: 'shop',
    name: '聖誕商店',
    pos: { x: 1, y: 1 },
    type: 'SPOT',
    sprite: '🏪',
    items: ['cocoa', 'umbrella', 'rose', 'glue'],
    unlockAffection: 55
  },
  { id: 'tree_main', name: '聖誕大樹', pos: { x: 11, y: 1 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/qHQgJtI.png', unlockAffection: 0 },
  
  // 靜態裝飾元素分佈
  { id: 'dec_1', name: '裝飾1', pos: { x: 0, y: 0 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/F8sxgaa.png', unlockAffection: 0 },
  { id: 'dec_2', name: '裝飾2', pos: { x: 14, y: 9 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/e0Dkjrs.png', unlockAffection: 0 },
  { id: 'dec_3', name: '裝飾3', pos: { x: 5, y: 0 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/8twutEQ.png', unlockAffection: 0 },
  { id: 'dec_4', name: '裝飾4', pos: { x: 14, y: 0 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/i3wBtMJ.png', unlockAffection: 0 },
  { id: 'dec_5', name: '裝飾5', pos: { x: 0, y: 9 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/GsyrB6g.png', unlockAffection: 0 },
  { id: 'dec_6', name: '裝飾6', pos: { x: 8, y: 3 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/Cpjo0d5.png', unlockAffection: 0 },
  { id: 'dec_7', name: '裝飾7', pos: { x: 1, y: 6 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/UwA9Pfp.png', unlockAffection: 0 },
  { id: 'dec_8', name: '裝飾8', pos: { x: 13, y: 7 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/CjO1JQ1.png', unlockAffection: 0 },
  { id: 'dec_9', name: '裝飾9', pos: { x: 6, y: 1 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/ymg7DTd.png', unlockAffection: 0 },
  { id: 'dec_10', name: '裝飾10', pos: { x: 2, y: 4 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/3cuLjOr.png', unlockAffection: 0 },
  
  // 重複擺放增加豐富感
  { id: 'dec_11', name: '裝飾1', pos: { x: 13, y: 2 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/F8sxgaa.png', unlockAffection: 0 },
  { id: 'dec_12', name: '裝飾2', pos: { x: 3, y: 0 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/e0Dkjrs.png', unlockAffection: 0 },
  { id: 'dec_13', name: '裝飾3', pos: { x: 14, y: 4 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/8twutEQ.png', unlockAffection: 0 },
  { id: 'dec_14', name: '裝飾4', pos: { x: 0, y: 4 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/i3wBtMJ.png', unlockAffection: 0 },
  { id: 'dec_15', name: '裝飾5', pos: { x: 4, y: 8 }, type: 'DECORATION', sprite: 'https://i.meee.com.tw/GsyrB6g.png', unlockAffection: 0 }
];
