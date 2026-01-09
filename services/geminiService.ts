
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { BookSummary } from "../types";

const API_KEY = process.env.API_KEY || "";

// IndexedDB Logic for Offline Storage
const DB_NAME = 'EhkeeliDB';
const STORE_NAME = 'SavedStories';

const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'title' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const saveStoryOffline = async (summary: BookSummary, audioData: Record<number, Uint8Array>) => {
  const db = await initDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  await store.put({ ...summary, offlineAudio: audioData, savedAt: Date.now() });
};

export const getOfflineStories = async (): Promise<any[]> => {
  const db = await initDB();
  const tx = db.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  return new Promise((resolve) => {
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
  });
};

export const deleteOfflineStory = async (title: string) => {
  const db = await initDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  await store.delete(title);
};

export const generateSummary = async (bookName: string): Promise<BookSummary> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const prompt = `
    You are a master Egyptian storyteller (Hakawati). I want you to narrate the ENTIRE book/novel "${bookName}" from start to finish.
    
    CRITICAL INSTRUCTIONS:
    1. **Real Page Count**: Estimate the actual total number of pages this book has in its standard edition.
    2. **Complete Coverage**: Do not just summarize. Divide the WHOLE book into segments, where each segment covers exactly 10-15 pages of the original text. You must provide enough segments to cover the entire plot from the first page to the very last page.
    3. **Microscopic Detail**: For each 10-page segment, write a very long and immersive narrative in the Egyptian Arabic dialect (Ammiya). 
       - Describe the atmosphere, smells, and sounds.
       - Recreate dialogues with heavy Egyptian slang.
       - Explain the characters' deep psychological states.
       - Use at least 8-10 long paragraphs per segment.
    4. **The Tone**: Authentic Egyptian, engaging, cinematic, and detailed.
    
    Also, identify the author and suggest 3 other famous books by the same author.
    
    Structure the response as follows:
    - title: Book Title
    - author: Author Name
    - genre: Genre
    - totalPages: Estimated total pages of the original book.
    - segments: an array of objects (pageRange e.g. "1-10", title, content). Provide many segments to cover the whole book.
    - lessons: 3 deep life lessons in Egyptian.
    - vibe: Detailed description of the mood.
    - authorRecommendations: array of objects {title, reason}.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview', // Using Pro for better reasoning and longer context
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          author: { type: Type.STRING },
          genre: { type: Type.STRING },
          totalPages: { type: Type.INTEGER },
          segments: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                pageRange: { type: Type.STRING },
                title: { type: Type.STRING },
                content: { type: Type.STRING }
              },
              required: ["pageRange", "title", "content"]
            }
          },
          lessons: { 
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          vibe: { type: Type.STRING },
          authorRecommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                reason: { type: Type.STRING }
              },
              required: ["title", "reason"]
            }
          }
        },
        required: ["title", "author", "genre", "totalPages", "segments", "lessons", "vibe", "authorRecommendations"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  return JSON.parse(text);
};

export const generateSpeech = async (text: string, dramatic: boolean = false): Promise<Uint8Array> => {
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const instruction = dramatic 
    ? `أنت مؤدي صوتي مصري محترف. اقرأ هذا النص الطويل والمفصل جداً ببطء وتشويق. 
       استخدم وقفات درامية بين الفقرات. ادمج مؤثرات صوتية بصوتك (مثل نهجان، تنهيدة، أو خبطة). 
       اجعل المستمع يرى المشهد أمام عينيه.
       النص: ${text}`
    : `اقرأ هذا النص بلهجة مصرية هادئة وواضحة جداً. تنفس في الأماكن الصحيحة ووزع نبرة صوتك بذكاء.
       النص: ${text}`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: instruction }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: dramatic ? 'Puck' : 'Kore' },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("Audio generation failed");

  return decodeBase64(base64Audio);
};

function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
