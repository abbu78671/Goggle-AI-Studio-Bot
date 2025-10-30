
import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatInterface } from './components/ChatInterface';
import { ImageGenerator } from './components/ImageGenerator';
import { ImageEditor } from './components/ImageEditor';
import { ImageAnalyzer } from './components/ImageAnalyzer';
import { VideoGenerator } from './components/VideoGenerator';
import { VideoAnalyzer } from './components/VideoAnalyzer';
import { LiveConversation } from './components/LiveConversation';
import { AudioTranscriber } from './components/AudioTranscriber';
import { TextToSpeech } from './components/TextToSpeech';
import type { Tool } from './types';

const App: React.FC = () => {
  const [activeTool, setActiveTool] = useState<Tool>('chat-flash');

  const renderContent = () => {
    switch (activeTool) {
      case 'chat-flash':
        return <ChatInterface key="flash" model="gemini-2.5-flash" title="Chat (Flash)" description="Fast, efficient, and great for general-purpose tasks." />;
      case 'chat-pro':
        return <ChatInterface key="pro" model="gemini-2.5-pro" title="Advanced Chat (Pro)" description="Our most capable model for highly complex problems. Thinking Mode is enabled." useThinking={true} />;
      case 'chat-lite':
        return <ChatInterface key="lite" model="gemini-2.5-flash-lite" title="Chat (Flash-Lite)" description="The lightest and fastest model for low-latency, on-device tasks." />;
      case 'chat-search':
        return <ChatInterface key="search" model="gemini-2.5-flash" title="Chat with Search" description="Get up-to-date information from the web with Google Search grounding." useSearch={true} />;
      case 'chat-maps':
        return <ChatInterface key="maps" model="gemini-2.5-flash" title="Chat with Maps" description="Get location-aware information with Google Maps grounding." useMaps={true} />;
      case 'image-gen':
        return <ImageGenerator />;
      case 'image-edit':
        return <ImageEditor />;
      case 'image-analyze':
        return <ImageAnalyzer />;
      case 'video-gen':
        return <VideoGenerator />;
      case 'video-analyze':
        return <VideoAnalyzer />;
      case 'live-convo':
        return <LiveConversation />;
      case 'audio-transcribe':
        return <AudioTranscriber />;
      case 'tts':
        return <TextToSpeech />;
      default:
        return <ChatInterface key="default-flash" model="gemini-2.5-flash" title="Chat (Flash)" description="Fast, efficient, and great for general-purpose tasks." />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100 font-sans">
      <Sidebar activeTool={activeTool} setActiveTool={setActiveTool} />
      <main className="flex-1 h-screen overflow-y-auto">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
