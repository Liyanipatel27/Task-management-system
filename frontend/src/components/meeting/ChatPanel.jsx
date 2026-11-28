import React, { useState, useRef, useEffect } from 'react';
import { Send, User } from 'lucide-react';

const ChatPanel = ({ messages, sendMessage, isOpen }) => {
    const [input, setInput] = useState('');
    const chatEndRef = useRef(null);

    const handleSend = (e) => {
        e.preventDefault();
        if (input.trim()) {
            sendMessage(input);
            setInput('');
        }
    };

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    if (!isOpen) return null;

    return (
        <div className="w-80 h-full flex flex-col bg-zinc-900 border-l border-zinc-700 animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-zinc-800">
                <h3 className="text-white font-black tracking-widest uppercase text-xs">Mission Intel (Chat)</h3>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                {messages.map((msg, index) => (
                    <div key={index} className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-tighter">{msg.username}</span>
                            <span className="text-[10px] text-zinc-600">{msg.timestamp}</span>
                        </div>
                        <p className="text-zinc-300 text-sm bg-zinc-800/50 p-2.5 rounded-xl border border-zinc-700/50">
                            {msg.message}
                        </p>
                    </div>
                ))}
                <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSend} className="p-4 bg-zinc-800/50 border-t border-zinc-800">
                <div className="relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Type a message..."
                        className="w-full bg-zinc-900 border border-zinc-700 rounded-full pl-4 pr-12 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-brand-primary transition-all"
                    />
                    <button
                        type="submit"
                        className="absolute right-2 top-1.5 w-9 h-9 bg-brand-primary hover:bg-brand-primary rounded-full flex items-center justify-center text-white transition-all hover:scale-110"
                    >
                        <Send size={16} />
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ChatPanel;
