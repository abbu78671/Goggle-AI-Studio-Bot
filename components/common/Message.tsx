
import React from 'react';
import type { Message } from '../../types';

interface MessageProps {
    message: Message;
}

export const MessageComponent: React.FC<MessageProps> = ({ message }) => {
    const isModel = message.role === 'model';

    return (
        <div className={`flex my-4 ${isModel ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-xl p-4 rounded-lg shadow-md ${isModel ? 'bg-gray-700' : 'bg-blue-600'}`}>
                <p className="whitespace-pre-wrap">{message.text}</p>
                {message.grounding && message.grounding.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-600">
                        <h4 className="text-xs font-semibold text-gray-400 mb-2">Sources:</h4>
                        <ul className="text-sm space-y-1">
                            {message.grounding.map((chunk, index) => {
                                const source = chunk.web || chunk.maps;
                                if (!source) return null;
                                return (
                                    <li key={index} className="flex items-start">
                                        <span className="text-blue-400 mr-2">&#8226;</span>
                                        <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline truncate">
                                            {source.title || source.uri}
                                        </a>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}
            </div>
        </div>
    );
};
