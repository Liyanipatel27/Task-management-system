import { useEffect, useRef, useState, useCallback } from 'react';
import { socket } from '../services/socket';

const ICE_SERVERS = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
    ]
};

export const useWebRTC = (roomId, username, userId) => {
    const [localStream, setLocalStream] = useState(null);
    const [peers, setPeers] = useState({}); // { socketId: { stream, username, userId, isMuted, isVideoOff, isHandRaised } }
    const [messages, setMessages] = useState([]);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(true);
    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [raisedHand, setRaisedHand] = useState(false);

    const peerConnections = useRef({}); // { socketId: RTCPeerConnection }
    const localStreamRef = useRef(null);
    const screenStreamRef = useRef(null);

    // Initialize local media
    useEffect(() => {
        const initLocalMedia = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: true
                });
                setLocalStream(stream);
                localStreamRef.current = stream;

                // Disable video track by default
                if (stream.getVideoTracks().length > 0) {
                    stream.getVideoTracks()[0].enabled = false;
                    socket.emit('toggle-media', { roomId, type: 'video', enabled: false });
                }

                // Connect to socket and join room
                socket.connect();
                socket.emit('join-room', { roomId, username, userId });
            } catch (err) {
                console.error('Error accessing media devices:', err);
                alert('Could not access camera/microphone. Please check permissions.');
            }
        };

        if (roomId && username && userId) {
            initLocalMedia();
        }

        return () => {
            console.log('Cleaning up WebRTC on unmount...');
            // Stop all tracks in local camera stream
            if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach(track => {
                    track.stop();
                    console.log(`Stopped track: ${track.kind}`);
                });
                localStreamRef.current = null;
            }
            // Stop all tracks in screen stream
            if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach(track => {
                    track.stop();
                    console.log(`Stopped screen track: ${track.kind}`);
                });
                screenStreamRef.current = null;
            }
            // Close all peer connections
            Object.values(peerConnections.current).forEach(pc => pc.close());
            peerConnections.current = {};
            
            socket.disconnect();
        };
    }, [roomId, username, userId]);

    // Create a new Peer Connection
    const createPeerConnection = useCallback((socketId, peerUsername, peerUserId, isInitiator) => {
        const pc = new RTCPeerConnection(ICE_SERVERS);
        peerConnections.current[socketId] = pc;

        // Add local tracks to the connection
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => {
                pc.addTrack(track, localStreamRef.current);
            });
        }

        // Handle remote stream
        pc.ontrack = (event) => {
            setPeers(prev => ({
                ...prev,
                [socketId]: {
                    ...prev[socketId],
                    stream: event.streams[0],
                    username: peerUsername,
                    userId: peerUserId,
                    isMuted: false,
                    isVideoOff: false,
                    isHandRaised: false
                }
            }));
        };

        // Handle ICE Candidates
        pc.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit('ice-candidate', {
                    target: socketId,
                    candidate: event.candidate
                });
            }
        };

        // If initiator, create offer
        if (isInitiator) {
            pc.createOffer().then(offer => {
                return pc.setLocalDescription(offer);
            }).then(() => {
                socket.emit('offer', {
                    target: socketId,
                    caller: socket.id,
                    sdp: pc.localDescription
                });
            });
        }

        return pc;
    }, []);

    // Socket listeners
    useEffect(() => {
        socket.on('all-users', (users) => {
            users.forEach(user => {
                createPeerConnection(user.socketId, user.username, user.userId, true);
            });
        });

        socket.on('user-joined', ({ socketId, username, userId }) => {
            console.log(`User joined: ${username}`);
            createPeerConnection(socketId, username, userId, false);
        });

        socket.on('offer', async ({ caller, sdp, username, userId }) => {
            let pc = peerConnections.current[caller];
            if (!pc) {
                pc = createPeerConnection(caller, username, userId, false);
            }
            
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            
            socket.emit('answer', {
                target: caller,
                sdp: pc.localDescription
            });
        });

        socket.on('answer', ({ from, sdp }) => {
            const pc = peerConnections.current[from];
            if (pc) {
                pc.setRemoteDescription(new RTCSessionDescription(sdp));
            }
        });

        socket.on('ice-candidate', ({ from, candidate }) => {
            const pc = peerConnections.current[from];
            if (pc) {
                pc.addIceCandidate(new RTCIceCandidate(candidate));
            }
        });

        socket.on('user-left', ({ socketId }) => {
            if (peerConnections.current[socketId]) {
                peerConnections.current[socketId].close();
                delete peerConnections.current[socketId];
            }
            setPeers(prev => {
                const newPeers = { ...prev };
                delete newPeers[socketId];
                return newPeers;
            });
        });

        socket.on('receive-message', (data) => {
            setMessages(prev => [...prev, data]);
        });
        
        socket.on('user-media-toggled', ({ socketId, type, enabled }) => {
            setPeers(prev => {
                if (!prev[socketId]) return prev;
                return {
                    ...prev,
                    [socketId]: {
                        ...prev[socketId],
                        [type === 'audio' ? 'isMuted' : 'isVideoOff']: !enabled
                    }
                };
            });
        });

        socket.on('user-raised-hand', ({ socketId }) => {
            setPeers(prev => {
                if (!prev[socketId]) return prev;
                const isHandRaised = !prev[socketId].isHandRaised;
                return {
                    ...prev,
                    [socketId]: {
                        ...prev[socketId],
                        isHandRaised
                    }
                };
            });
        });

        return () => {
            socket.off('all-users');
            socket.off('user-joined');
            socket.off('offer');
            socket.off('answer');
            socket.off('ice-candidate');
            socket.off('user-left');
            socket.off('receive-message');
            socket.off('user-media-toggled');
            socket.off('user-raised-hand');
        };
    }, [createPeerConnection]);

    // Actions
    const sendMessage = (text) => {
        const timestamp = new Date().toLocaleTimeString();
        socket.emit('send-message', { roomId, message: text, username, timestamp });
    };

    const toggleAudio = () => {
        if (localStreamRef.current) {
            const enabled = localStreamRef.current.getAudioTracks()[0].enabled;
            localStreamRef.current.getAudioTracks()[0].enabled = !enabled;
            setIsMuted(enabled);
            socket.emit('toggle-media', { roomId, type: 'audio', enabled: !enabled });
        }
    };

    const toggleVideo = () => {
        if (localStreamRef.current) {
            const enabled = localStreamRef.current.getVideoTracks()[0].enabled;
            localStreamRef.current.getVideoTracks()[0].enabled = !enabled;
            setIsVideoOff(enabled);
            socket.emit('toggle-media', { roomId, type: 'video', enabled: !enabled });
        }
    };

    const toggleScreenShare = async () => {
        try {
            if (!isScreenSharing) {
                if (!localStreamRef.current) {
                    throw new Error('Local media stream not initialized');
                }

                const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                if (!screenStream) return;

                screenStreamRef.current = screenStream;
                const screenTrack = screenStream.getVideoTracks()[0];
                
                // Replace video track in all peer connections
                Object.values(peerConnections.current).forEach(pc => {
                    const senders = pc.getSenders();
                    const videoSender = senders.find(s => s.track && s.track.kind === 'video');
                    if (videoSender) {
                        videoSender.replaceTrack(screenTrack);
                    }
                });

                // Combine screen video with current audio
                const audioTracks = localStreamRef.current.getAudioTracks();
                const newStream = new MediaStream([screenTrack]);
                if (audioTracks.length > 0) {
                    newStream.addTrack(audioTracks[0]);
                }
                
                setLocalStream(newStream);

                screenTrack.onended = () => {
                    stopScreenSharing();
                };
                setIsScreenSharing(true);
            } else {
                stopScreenSharing();
            }
        } catch (err) {
            console.error('Error sharing screen:', err);
            if (err.name === 'NotAllowedError') {
                // User cancelled or browser blocked
            } else {
                alert('Failed to start screen share: ' + err.message);
            }
        }
    };

    const stopScreenSharing = useCallback(() => {
        if (screenStreamRef.current) {
            screenStreamRef.current.getTracks().forEach(track => track.stop());
            screenStreamRef.current = null;
        }
        
        const videoTrack = localStreamRef.current.getVideoTracks()[0];
        Object.values(peerConnections.current).forEach(pc => {
            const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
            if (sender) sender.replaceTrack(videoTrack);
        });
        setLocalStream(localStreamRef.current);
        setIsScreenSharing(false);
    }, []);

    const raiseHand = () => {
        setRaisedHand(!raisedHand);
        socket.emit('raise-hand', { roomId, username });
    };

    return {
        localStream,
        peers,
        messages,
        isMuted,
        isVideoOff,
        isScreenSharing,
        raisedHand,
        sendMessage,
        toggleAudio,
        toggleVideo,
        toggleScreenShare,
        raiseHand
    };
};
