import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMeetingByIdAPI, getPublicMeetingByIdAPI } from '../services/api';
import { AuthContext } from '../contexts/AuthContext';
import { useWebRTC } from '../hooks/useWebRTC';
import usePresence from '../hooks/usePresence';
import VideoGrid from '../components/meeting/VideoGrid';
import Controls from '../components/meeting/Controls';
import ChatPanel from '../components/meeting/ChatPanel';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import { ShieldAlert, LogOut } from 'lucide-react';

const MeetingRoom = () => {
    const { roomId } = useParams();
    const navigate = useNavigate();
    const { user: contextUser, loading: authLoading } = useContext(AuthContext);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [meeting, setMeeting] = useState(null);
    const [error, setError] = useState(null);
    const [verifying, setVerifying] = useState(true);

    // Use context user or fallback to localStorage
    const user = contextUser || JSON.parse(localStorage.getItem('user'));
    
    // 💡 Automated Presence Tracking (In Meeting)
    const presenceSocket = usePresence(user?.id);
    
    useEffect(() => {
        if (presenceSocket?.connected) {
            presenceSocket.emit('updatePresence', { isInMeeting: true });
        }
        return () => {
            if (presenceSocket?.connected) {
                presenceSocket.emit('updatePresence', { isInMeeting: false });
            }
        };
    }, [presenceSocket, user?.id]);

    const {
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
    } = useWebRTC(roomId, user?.name, user?.id);

    const [isExpired, setIsExpired] = useState(false);

    const isPast = (m) => {
        if (!m) return false;
        const now = new Date();
        const meetingDate = new Date(m.date);
        const [hours, minutes] = m.endTime.split(':');
        meetingDate.setHours(parseInt(hours), parseInt(minutes), 0);
        return now > meetingDate;
    };

    useEffect(() => {
        const verifyMeeting = async () => {
            try {
                let data;
                if (localStorage.getItem('token')) {
                    try {
                        data = await getMeetingByIdAPI(roomId);
                    } catch (e) {
                        data = await getPublicMeetingByIdAPI(roomId);
                    }
                } else {
                    data = await getPublicMeetingByIdAPI(roomId);
                }
                setMeeting(data);
                if (isPast(data)) setIsExpired(true);
            } catch (err) {
                setError(err.response?.data?.error || 'Access Denied');
            } finally {
                setVerifying(false);
            }
        };
        verifyMeeting();
    }, [roomId]);

    // If still loading or no user found after fallback, show loading state
    if (authLoading || verifying || !user) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-[80vh]">
                    <div className="flex flex-col items-center gap-4">
                        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-brand-primary"></div>
                        <p className="text-slate-400 font-black animate-pulse uppercase tracking-widest text-[10px]">
                            {verifying ? 'Authenticating Summit Access...' : 'Synchronizing Personnel...'}
                        </p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    if (error || isExpired) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center h-[80vh]">
                    <div className="max-w-md w-full bg-white p-10 rounded-[40px] border border-slate-200 shadow-2xl text-center">
                        <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center mx-auto mb-6 text-rose-500">
                            <ShieldAlert size={40} />
                        </div>
                        <h2 className="text-2xl font-black text-slate-800 mb-2">
                            {isExpired ? 'Summit Concluded' : 'Summit Inaccessible'}
                        </h2>
                        {meeting && (
                            <p className="text-brand-primary font-black uppercase tracking-widest text-[10px] mb-4">
                                {meeting.title}
                            </p>
                        )}
                        <p className="text-slate-500 text-sm font-medium leading-relaxed mb-8">
                            {error || 'This strategic meeting has reached its scheduled conclusion and is now archived for security.'}
                        </p>
                        <Button onClick={() => navigate('/meetings')} color="brand" className="w-full rounded-2xl py-4 shadow-lg shadow-brand-primary/20">
                            <LogOut size={18} className="mr-2" /> Return to Command Center
                        </Button>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    // useWebRTC moved to top to follow Rules of Hooks

    return (
        <DashboardLayout>
            <div className="flex h-[calc(100vh-120px)] bg-zinc-950 rounded-3xl overflow-hidden border border-zinc-800 shadow-2xl relative">
                
                {/* Main Content Area */}
                <div className="flex-1 flex flex-col relative overflow-hidden">
                    
                    {/* Header Overlay */}
                    <div className="absolute top-6 left-6 right-6 z-20 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="bg-black/40 backdrop-blur-xl border border-zinc-700 px-4 py-2 rounded-2xl flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full bg-red-500 animate-ping"></div>
                                <span className="text-white text-[10px] font-black uppercase tracking-widest">
                                    {meeting?.title || `Live meeting: ${roomId}`}
                                </span>
                            </div>
                            {raisedHand && (
                                <div className="bg-yellow-500 text-black px-4 py-2 rounded-2xl flex items-center gap-2 animate-bounce shadow-lg shadow-yellow-500/20">
                                    <span className="text-xs font-black uppercase tracking-widest">Hand Raised</span>
                                </div>
                            )}
                        </div>

                        <button 
                            onClick={() => {
                                const publicLink = `${window.location.origin}/meeting/p/${roomId}`;
                                navigator.clipboard.writeText(publicLink);
                                alert('Invite link copied to clipboard!');
                            }}
                            className="bg-zinc-800/80 hover:bg-zinc-700 backdrop-blur-xl border border-zinc-700 px-4 py-2 rounded-2xl flex items-center gap-2 transition-all group shadow-xl"
                        >
                            <span className="text-zinc-400 group-hover:text-white transition-colors">🔗</span>
                            <span className="text-white text-[10px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">Copy Invite Link</span>
                        </button>
                    </div>

                    {/* Video Grid Container */}
                    <div className="flex-1 overflow-y-auto p-12 flex items-center justify-center">
                        <VideoGrid 
                            localStream={localStream} 
                            peers={peers} 
                            username={user.name} 
                            isLocalMuted={isMuted}
                            isLocalVideoOff={isVideoOff}
                            isLocalHandRaised={raisedHand}
                        />
                    </div>

                    {/* Floating Bottom Controls */}
                    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30">
                        <Controls 
                            isMuted={isMuted}
                            isVideoOff={isVideoOff}
                            isScreenSharing={isScreenSharing}
                            onToggleAudio={toggleAudio}
                            onToggleVideo={toggleVideo}
                            onToggleScreenShare={toggleScreenShare}
                            onRaiseHand={raiseHand}
                            onToggleChat={() => setIsChatOpen(!isChatOpen)}
                            onLeave={() => {
                                // If guest, clear from localStorage and go to thanks page
                                if (user?.isGuest) {
                                    localStorage.removeItem('user');
                                    navigate('/meeting/thanks');
                                } else {
                                    // Internal user goes to meeting page
                                    navigate('/meetings');
                                }
                            }}
                        />
                    </div>
                </div>

                {/* Right Side Chat Panel */}
                <ChatPanel 
                    isOpen={isChatOpen} 
                    messages={messages} 
                    sendMessage={sendMessage} 
                />
            </div>
        </DashboardLayout>
    );
};

export default MeetingRoom;
