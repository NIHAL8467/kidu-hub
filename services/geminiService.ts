
import { GoogleGenAI, Modality } from "@google/genai";
import { GeneratorConfig, GeneratedResponse, ScriptGenerationResult, ContentType } from "../types";
import { pcmToWav, arrayBufferToBase64 } from "./audioUtils";

// Initialize Gemini Client
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error("API Key is missing");
  return new GoogleGenAI({ apiKey });
};

/**
 * Step 1: Generate the Script and Metadata using a text model.
 */
const generateScript = async (config: GeneratorConfig): Promise<ScriptGenerationResult> => {
  const ai = getClient();
  
  const prompt = `
    You are a "Friendly Mam Teacher" (Motherly Teacher). 
    Generate a warm, nurturing Hinglish (Hindi + English mixed) script for a child.
    
    Input Variables:
    - Kid Name: ${config.kidName}
    - Type: ${config.type}
    - Topic: ${config.topic}
    - Age Range: ${config.ageRange}
    - Target Duration: ${config.durationSeconds} seconds
    
    Persona Guide:
    - Use terms of endearment like "Beta", "Mere pyare bacche", "Smart child".
    - Tone: Encouraging, soft, patient, and enthusiastic.
    - Language: Natural Hinglish (e.g., "Hello beta! Aaj hum bohot interesting seekhenge.").
    - Structure:
      1. Warm Greeting (Welcome).
      2. Main Content (Lesson/Story/Correction).
      3. Short interactive pauses (ask a question, wait 2s).
      4. Encouraging closing.

    Output JSON only:
    {
      "title": "String",
      "script_text": "The full text to be spoken by TTS. Do not include *actions*, just speech.",
      "segments": [{"id": 1, "text": "Substring...", "start": 0, "duration": 5}],
      "client_playback_instructions": "User gesture required..."
    }
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json'
    }
  });

  const text = response.text;
  if (!text) throw new Error("No script generated");

  try {
    const json = JSON.parse(text);
    return {
      scriptText: json.script_text,
      metadata: {
        title: json.title,
        duration_seconds: config.durationSeconds, // Approx
        segments: json.segments || [],
        generated_at: new Date().toISOString()
      },
      clientInstructions: json.client_playback_instructions || "Tap to play"
    };
  } catch (e) {
    console.error("JSON Parse Error", e);
    throw new Error("Failed to parse script response");
  }
};

/**
 * Step 2: Generate Audio from Script
 */
const generateAudio = async (text: string): Promise<{ base64: string, blobUrl: string }> => {
  const ai = getClient();
  
  // Using Gemini 2.5 Flash TTS
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' }, // Female voice
        },
      },
    },
  });

  const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!audioData) throw new Error("No audio data generated");

  // Convert Raw PCM (Base64) -> WAV Blob -> Blob URL
  // Note: In a real app, we might decode properly. Here we assume the pcmToWav utility handles the raw bytes.
  // However, Gemini TTS output is raw PCM.
  const binaryString = atob(audioData);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  // Convert to WAV
  const wavBlob = pcmToWav(bytes, 24000); 
  const blobUrl = URL.createObjectURL(wavBlob);
  
  // Return original base64 (PCM) or re-encoded WAV base64? 
  // The prompt asks for "m4a" preferred but we are doing client-side WAV for simplicity in this demo env.
  // We will return the WAV base64 for the JSON output.
  const wavBuffer = await wavBlob.arrayBuffer();
  const wavBase64 = arrayBufferToBase64(wavBuffer);

  return { base64: wavBase64, blobUrl };
};

/**
 * Step 3: Generate Visual (Image) using Free Tier
 */
const generateImage = async (config: GeneratorConfig): Promise<string | undefined> => {
  const ai = getClient();
  
  const prompt = `
    A warm, friendly Indian female teacher (Mam) sitting in a bright, colorful classroom.
    She is wearing a polite sari, smiling kindly at the camera (POV of a child).
    Educational background with charts, alphabet, and toys.
    Soft lighting, 4k resolution, semi-realistic 3D animation style suitable for young kids.
    Topic related visualization: ${config.topic}.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9"
        }
      }
    });

    // Find image part
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return undefined;
  } catch (e) {
    console.error("Image generation failed", e);
    return undefined; // Fail gracefully
  }
};

/**
 * Main Orchestrator
 */
export const generateFriendlyTeacherContent = async (config: GeneratorConfig): Promise<GeneratedResponse> => {
  // 1. Script
  const scriptResult = await generateScript(config);
  
  // 2. Audio & Image (Parallel)
  const [audioResult, imageUrl] = await Promise.all([
    generateAudio(scriptResult.scriptText),
    generateImage(config)
  ]);

  return {
    audio_mode: config.responseMode,
    audio_format: 'wav', // Using wav for browser compatibility in this demo
    audio_url: config.responseMode === 'url' ? "https://simulated-storage.googleapis.com/audio/123.wav" : null,
    audio_base64: config.responseMode === 'base64' ? audioResult.base64 : null,
    cache_ttl_seconds: 86400,
    metadata: scriptResult.metadata,
    client_playback_instructions: scriptResult.clientInstructions,
    blobUrl: audioResult.blobUrl,
    image_url: imageUrl
  };
};
