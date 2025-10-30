
export type Tool =
  | 'chat-flash'
  | 'chat-pro'
  | 'chat-lite'
  | 'chat-search'
  | 'chat-maps'
  | 'image-gen'
  | 'image-edit'
  | 'image-analyze'
  | 'video-gen'
  | 'video-analyze'
  | 'live-convo'
  | 'audio-transcribe'
  | 'tts';

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  grounding?: GroundingChunk[];
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
      uri: string;
      title: string;
      placeAnswerSources?: {
          reviewSnippets?: {
              uri: string;
              text: string;
          }[];
      }[];
  };
}
