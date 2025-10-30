
import React, { useState, useEffect, useRef } from 'react';
import { generateTextStream, generateText } from '../services/geminiService';
import type { Message } from '../types';
import { MessageComponent } from './common/Message';
import { useGeolocation } from '../hooks/useGeolocation';

interface ChatInterfaceProps {
  model: 'gemini-2.5-flash' | 'gemini-2.5-pro' | 'gemini-2.5-flash-lite';
  title: string;
  description: string;
  useThinking?: boolean;
  useSearch?: boolean;
  useMaps?: boolean;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ model, title, description, useThinking, useSearch, useMaps }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { location, error: geoError } = useGeolocation(useMaps);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const modelMessageId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, { id: modelMessageId, role: 'model', text: '' }]);

      // Simple non-streaming for maps to get grounding metadata properly
      if (useMaps) {
         const response = await generateText(input, model, { useThinking, useMaps, location });
         setMessages(prev => prev.map(m => m.id === modelMessageId ? { ...m, text: response.text, grounding: response.grounding } : m));
      } else {
         const stream = await generateTextStream(input, model, { useThinking, useSearch, location });
         
         let groundingData;
         for await (const chunk of stream) {
            setMessages(prev =>
                prev.map(m =>
                m.id === modelMessageId ? { ...m, text: m.text + chunk.text } : m
                )
            );
            if(chunk.grounding) {
               groundingData = chunk.grounding;
            }
         }
         if (groundingData) {
            setMessages(prev => prev.map(m => m.id === modelMessageId ? { ...m, grounding: groundingData } : m));
         }
      }

    } catch (error) {
      console.error('Error generating text:', error);
      const errorMessageId = (Date.now() + 1).toString();
      const errorMessage: Message = {
        id: errorMessageId,
        role: 'model',
        text: 'Sorry, I encountered an error. Please try again.',
      };
      setMessages(prev => [...prev.filter(m => m.id !== (Date.now() + 1).toString()), errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full p-6 bg-gray-900">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <p className="text-sm text-gray-400">{description}</p>
        {useMaps && geoError && <p className="text-xs text-red-400 mt-1">Geolocation error: {geoError}. Using default location.</p>}
      </div>
      <div className="flex-1 overflow-y-auto pr-4 -mr-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">Start a conversation by typing below.</p>
          </div>
        ) : (
          messages.map(msg => <MessageComponent key={msg.id} message={msg} />)
        )}
        <div ref={messagesEndRef} />
      </div>
       {isLoading && messages[messages.length-1]?.role === 'model' && (
            <div className="flex justify-start my-4">
                <div className="max-w-xl p-4 rounded-lg shadow-md bg-gray-700 animate-pulse">
                    <div className="h-4 bg-gray-600 rounded w-24"></div>
                </div>
            </div>
        )}
      <div className="mt-6">
        <div className="flex items-center bg-gray-800 rounded-lg p-2">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type your message..."
            className="flex-1 bg-transparent border-none focus:ring-0 text-white placeholder-gray-500 resize-none"
            rows={1}
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="p-2 rounded-full bg-blue-600 text-white hover:bg-blue-500 disabled:bg-blue-800 disabled:cursor-not-allowed transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
