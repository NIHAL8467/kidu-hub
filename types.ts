
export enum ContentType {
  WELCOME = 'welcome',
  LESSON = 'lesson',
  ZIDD = 'zidd',
}

export enum AgeRange {
  AGE_4_6 = '4-6',
  AGE_6_8 = '6-8',
  AGE_8_10 = '8-10',
}

export enum AudioFormat {
  M4A = 'm4a',
  WAV = 'wav', // Fallback/Real output
}

export enum ResponseMode {
  BASE64 = 'base64',
  URL = 'url',
}

export interface GeneratorConfig {
  kidName: string;
  type: ContentType;
  topic: string;
  ageRange: AgeRange;
  durationSeconds: number;
  responseMode: ResponseMode;
}

export interface Segment {
  id: number;
  text: string;
  start: number;
  duration: number;
}

export interface Metadata {
  title: string;
  duration_seconds: number;
  segments: Segment[];
  generated_at: string;
}

export interface GeneratedResponse {
  audio_mode: string;
  audio_format: string;
  audio_url: string | null;
  audio_base64: string | null;
  cache_ttl_seconds: number;
  metadata: Metadata;
  client_playback_instructions: string;
  // Internal use for playback
  blobUrl?: string;
  image_url?: string; // Changed from video_blob_url to image_url for free tier
}

// Internal intermediate step
export interface ScriptGenerationResult {
  scriptText: string; // The raw text to be spoken
  metadata: Metadata;
  clientInstructions: string;
}
