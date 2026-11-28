import React from 'react';
import { Mic, MicOff, Video, VideoOff, ScreenShare, HandIcon, MessageSquare, LogOut } from 'lucide-react';

const Controls = ({ 
    isMuted, 
    isVideoOff, 
    isScreenSharing, 
    onToggleAudio, 
    onToggleVideo, 
    onToggleScreenShare, 
    onRaiseHand, 
    onToggleChat,
    onLeave 
}) => {
    return (
        <div className="flex items-center gap-4 bg-zinc-800 border-2 border-zinc-700/50 p-4 rounded-full shadow-2xl backdrop-blur-2xl">
            {/* Audio Toggle */}
            <button
                onClick={onToggleAudio}
                className={`group relative w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isMuted ? 'bg-red-500/20 text-red-500 border border-red-500/50' : 'bg-zinc-700 text-white hover:bg-zinc-600'
                }`}
            >
                {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
                <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap uppercase tracking-widest font-bold">
                    {isMuted ? 'Unmute' : 'Mute'}
                </span>
            </button>

            {/* Video Toggle */}
            <button
                onClick={onToggleVideo}
                className={`group relative w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isVideoOff ? 'bg-red-500/20 text-red-500 border border-red-500/50' : 'bg-zinc-700 text-white hover:bg-zinc-600'
                }`}
            >
                {isVideoOff ? <VideoOff size={20} /> : <Video size={20} />}
                <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap uppercase tracking-widest font-bold">
                    {isVideoOff ? 'Start Video' : 'Stop Video'}
                </span>
            </button>

            <div className="w-px h-8 bg-zinc-700 mx-2"></div>

            {/* Screen Share */}
            <button
                onClick={onToggleScreenShare}
                className={`group relative w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isScreenSharing ? 'bg-brand-primary text-white ring-4 ring-brand-primary/20' : 'bg-zinc-700 text-white hover:bg-zinc-600'
                }`}
            >
                <ScreenShare size={20} />
                <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap uppercase tracking-widest font-bold">
                    {isScreenSharing ? 'Stop Sharing' : 'Share Screen'}
                </span>
            </button>

            {/* Raise Hand */}
            <button
                onClick={onRaiseHand}
                className="group relative w-12 h-12 rounded-full bg-zinc-700 text-white hover:bg-zinc-600 flex items-center justify-center transition-all duration-300"
            >
                <HandIcon size={20} />
                <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap uppercase tracking-widest font-bold">
                    Raise Hand
                </span>
            </button>

            {/* Toggle Chat */}
            <button
                onClick={onToggleChat}
                className="group relative w-12 h-12 rounded-full bg-zinc-700 text-white hover:bg-zinc-600 flex items-center justify-center transition-all duration-300"
            >
                <MessageSquare size={20} />
                <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap uppercase tracking-widest font-bold">
                    Chat
                </span>
            </button>

            {/* Leave Room */}
            <button
                onClick={onLeave}
                className="group relative w-12 h-12 bg-red-600 hover:bg-red-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-red-600/30 transition-all hover:scale-110 hover:-rotate-12"
            >
                <LogOut size={20} />
                <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap uppercase tracking-widest font-bold">
                    Leave Call
                </span>
            </button>
        </div>
    );
};

export default Controls;
