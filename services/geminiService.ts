
import { GoogleGenAI, Type } from "@google/genai";
import { DialogueResult, WeatherType } from "../types";

export const getHuoQuanResponse = async (
  masterName: string,
  masterAdvice: string,
  giftItemName: string | null,
  currentAffection: number,
  weather: WeatherType,
  timeStr: string,
  givenItems: string[]
): Promise<DialogueResult & { yanYuanAction: string }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const weatherMap = { SUNNY: '晴天', RAINY: '下雨', SNOWY: '下雪' };
  const hasGloves = givenItems.includes('gloves');
  const hasScarf = givenItems.includes('scarf');

  const systemPrompt = `
    你現在是戀愛遊戲的後台邏輯。
    大師（玩家）的名字是：${masterName}。
    
    【核心設定】：
    男友「黛鳶」與伴侶「禍泉」正在為弄壞掛飾的事情吵架，但兩人其實「非常相愛」。
    禍泉（受方）的代稱請統一使用「他」。
    黛鳶（攻方）的代稱也請統一使用「他」。
    
    【負面建議處理規範】：
    如果玩家給出了不耐煩、冷漠或責備的建議（例如：「你煩不煩」、「不過是個吊飾」）：
    - 禍泉的回應應該表現出「極度委屈」、「受傷」或「對這份關係感到不安全」。
    - 禍泉絕對不可以表現得像個純粹的惡人、瘋子或毒舌怪。他依然很愛黛鳶，所以他的冷淡背後是心碎。
    - 禍泉可能會說：「原來你覺得這只是小事嗎...」、「我以為你會理解的...」
    
    【角色狀態】：
    - 禍泉已收到的保暖物品：${hasGloves ? '手套' : ''} ${hasScarf ? '圍巾' : ''} ${(!hasGloves && !hasScarf) ? '無' : ''}
    - 如果禍泉已經戴上了「手套」，他的對話中絕對不可再提到「手冷」或「手凍僵」。
    
    【場景資訊】：
    - 時間：${timeStr}
    - 天氣：${weatherMap[weather]}
    - 大師給黛鳶的建議：${masterAdvice}
    - 本次贈送禮物：${giftItemName || '無'}
    - 目前好感度：${currentAffection}/100

    【請生成以下內容】：
    1. yanYuanAction: 黛鳶的行動描述。展現出他極度在乎對方。
    2. response: 禍泉的反應。語氣傲嬌但內心柔軟。
    3. affectionChange: 好感度變化 (-10 到 +25)。
    4. isEnding: 是否達成結局。
    5. comment: ${masterName} 大師的評語。

    輸出格式必須是 JSON。
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "執行諮商模擬。",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            yanYuanAction: { type: Type.STRING, description: "黛鳶的表現" },
            response: { type: Type.STRING, description: "禍泉的反應" },
            affectionChange: { type: Type.NUMBER },
            isEnding: { type: Type.BOOLEAN },
            comment: { type: Type.STRING }
          },
          required: ["yanYuanAction", "response", "affectionChange", "isEnding"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    return { 
      yanYuanAction: "黛鳶有些無助地看著前方...",
      response: "禍泉低頭不語，眼眶微微泛紅，「為什麼... 你總是不明白呢？」", 
      affectionChange: -2, 
      isEnding: false,
      comment: "模擬出現小插曲，溝通似乎遇到了障礙。"
    };
  }
};
