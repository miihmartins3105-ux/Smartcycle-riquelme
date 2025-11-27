export type Theme = 'green' | 'blue' | 'dark';

export interface User {
  name: string;
  points: number;
  streakDays: number;
  rank: number;
  profileImage?: string;
}

export interface Report {
  id: string;
  type: string;
  location: string;
  description: string;
  timestamp: Date;
  status: 'pending' | 'resolved';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface Mission {
  id: string;
  title: string;
  reward: number;
  completed: boolean;
}

export interface WasteAnalysisResult {
  valid: boolean;
  material?: string;
  description?: string;
  pointsAwarded?: number;
}

export interface MapMarker {
  id: number;
  type: 'risk' | 'disposal' | 'general';
  title: string;
  description: string;
  lat: number;
  lng: number;
  x: number; // percentage for mock map visual
  y: number; // percentage for mock map visual
}
