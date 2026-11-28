import React from 'react';
import VideoPlayer from './VideoPlayer';

const VideoGrid = ({ localStream, peers, username, isLocalMuted, isLocalVideoOff, isLocalHandRaised }) => {
    const totalParticipants = Object.keys(peers).length + 1;
    
    // Dynamic grid columns based on number of participants
    const getGridCols = () => {
        if (totalParticipants === 1) return 'grid-cols-1 max-w-2xl';
        if (totalParticipants === 2) return 'grid-cols-1 md:grid-cols-2 max-w-5xl';
        if (totalParticipants <= 4) return 'grid-cols-2 max-w-5xl';
        return 'grid-cols-2 lg:grid-cols-3 max-w-7xl';
    };

    return (
        <div className={`grid gap-6 mx-auto w-full transition-all duration-500 ${getGridCols()}`}>
            {/* Local Video */}
            <VideoPlayer 
                stream={localStream} 
                username={username} 
                isLocal={true} 
                isMuted={isLocalMuted}
                isVideoOff={isLocalVideoOff}
                isHandRaised={isLocalHandRaised}
            />

            {/* Peer Videos */}
            {Object.entries(peers).map(([socketId, peer]) => (
                <VideoPlayer
                    key={socketId}
                    stream={peer.stream}
                    username={peer.username}
                    isLocal={false}
                    isMuted={peer.isMuted}
                    isVideoOff={peer.isVideoOff}
                    isHandRaised={peer.isHandRaised}
                />
            ))}
        </div>
    );
};

export default VideoGrid;
