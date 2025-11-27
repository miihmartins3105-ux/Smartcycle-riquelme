import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Analyze waste image for points
export const analyzeWasteImage = async (base64Image: string): Promise<{ valid: boolean; material: string; description: string }> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image
            }
          },
          {
            text: `Analyze this image for a waste recycling app. 
            Does this image clearly show waste being disposed of, a trash bin, or recyclable materials? 
            Return JSON with:
            - valid: boolean (true if it is waste/recycling related)
            - material: string (e.g., Plastic, Paper, Organic, Metal, or Unknown)
            - description: string (short 1 sentence description)`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            valid: { type: Type.BOOLEAN },
            material: { type: Type.STRING },
            description: { type: Type.STRING },
          },
          required: ["valid", "material", "description"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text);
  } catch (error) {
    console.error("Error analyzing image:", error);
    return { valid: false, material: "Error", description: "Failed to analyze image." };
  }
};

// Chat with AI (SmartCycle Assistant)
export const chatWithAI = async (message: string, history: any[]) => {
  try {
    // Convert history to Gemini format if needed, for now simplistic approach
    const chat = ai.chats.create({
      model: 'gemini-3-pro-preview',
      config: {
        systemInstruction: "You are the SmartCycle AI Assistant. You help users with recycling questions, sustainability tips, and app navigation. Be friendly, concise, and use emojis. If asked about today's date, provide it."
      }
    });

    // We act as if it's a fresh message for simplicity in this demo, 
    // or you could reconstruct history using chat.sendMessage logic if persistent.
    const result = await chat.sendMessage({ message });
    return result.text;
  } catch (error) {
    console.error("Chat error:", error);
    return "Desculpe, estou tendo problemas para conectar no momento.";
  }
};

// Find locations (Maps Grounding)
export const findDisposalLocations = async (latitude: number, longitude: number, query: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: query,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: {
              latitude: latitude,
              longitude: longitude
            }
          }
        }
      },
    });
    
    // Return the raw text which will contain grounding links, 
    // and the chunks to process links separately if needed.
    return {
        text: response.text,
        chunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks
    };
  } catch (error) {
    console.error("Maps error:", error);
    return { text: "Não foi possível buscar locais no momento.", chunks: [] };
  }
};