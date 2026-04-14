import { GoogleGenAI } from "@google/genai";

const apiKey = import.meta.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || "";
const ai = new GoogleGenAI({ apiKey });

export interface PlantInfo {
  name: string;
  scientificName: string;
  medicinalUses: string[];
  careInstructions: string;
  isEdible: boolean;
  description: string;
}

export async function identifyPlant(base64Image: string): Promise<PlantInfo> {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Please set VITE_GEMINI_API_KEY in your environment.");
  }

  const prompt = `
    Identify this plant from the image. 
    Return the information in JSON format with the following structure:
    {
      "name": "Common Name",
      "scientificName": "Scientific Name",
      "medicinalUses": ["use 1", "use 2"],
      "careInstructions": "Short care guide",
      "isEdible": true/false,
      "description": "Short description of the plant and its benefits"
    }
    Only return the JSON.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview", 
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(",")[1] || base64Image,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
    },
  });

  try {
    const text = response.text || "{}";
    return JSON.parse(text) as PlantInfo;
  } catch (e) {
    console.error("Failed to parse plant info", e);
    throw new Error("Could not identify plant. Please try again with a clearer photo.");
  }
}
