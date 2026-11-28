import React, { useEffect, useRef } from 'react';
import { MicOff, VideoOff, Hand } from 'lucide-react';

const VideoPlayer = ({ stream, username, isLocal, isMuted, isVideoOff, isHandRaised }) => {
    const videoRef = useRef();

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    return (
        <div className={`relative bg-zinc-900 rounded-2xl overflow-hidden shadow-lg aspect-video border-2 transition-all duration-300 ${
            isHandRaised ? 'border-yellow-500 shadow-yellow-500/20' : 'border-zinc-700 hover:border-brand-primary'
        }`}>
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={isLocal}
                className={`w-full h-full object-cover transition-opacity duration-500 ${isVideoOff ? 'opacity-0' : 'opacity-100'} ${isLocal ? '-scale-x-100' : ''}`}
            />
            
            {/* Status Overlays */}
            <div className="absolute top-4 right-4 flex flex-col gap-2">
                {isMuted && (
                    <div className="bg-red-500/80 backdrop-blur-md p-1.5 rounded-lg text-white shadow-lg">
                        <MicOff size={14} />
                    </div>
                )}
                {isHandRaised && (
                    <div className="bg-yellow-500 backdrop-blur-md p-1.5 rounded-lg text-black shadow-lg animate-bounce">
                        <Hand size={14} />
                    </div>
                )}
            </div>

            <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-black/60 px-3 py-1.5 rounded-full backdrop-blur-md border border-white/10 group-hover:opacity-100 transition-opacity">
                <span className={`w-2 h-2 rounded-full ${isVideoOff ? 'bg-zinc-500' : 'bg-green-500 animate-pulse'}`}></span>
                <span className="text-white text-[10px] font-black tracking-wider uppercase">
                    {username} {isLocal ? '(You)' : ''}
                </span>
            </div>
            
            {isVideoOff && (
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
                    <div className="w-20 h-20 bg-zinc-800 rounded-full flex items-center justify-center border-4 border-zinc-700 shadow-xl">
                        <span className="text-3xl font-black text-slate-400 capitalize">{username[0]}</span>
                        <div className="absolute -bottom-1 -right-1 bg-red-500 p-2 rounded-full border-4 border-zinc-900">
                            <VideoOff size={16} className="text-white" />
                        </div>
                    </div>
                </div>
            )}

            {!stream && !isVideoOff && (
                <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 animate-pulse">
                    <div className="text-zinc-600 font-black tracking-widest text-[10px] uppercase">Connecting...</div>
                </div>
            )}
        </div>
    );
};

export default VideoPlayer;
