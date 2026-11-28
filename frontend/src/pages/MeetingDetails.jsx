import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMeetingByIdAPI, respondToMeetingAPI, getMeetingParticipantsAPI, deleteMeetingAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';

const MeetingDetails = () => {
  const { id } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userStatus, setUserStatus] = useState('Pending');
  const navigate = useNavigate();
  const currentUserId = JSON.parse(localStorage.getItem('user'))?.id;
  const [participantPage, setParticipantPage] = useState(1);
  const participantsPerPage = 10;

  const fetchData = async () => {
    try {
      const [found, parts] = await Promise.all([
        getMeetingByIdAPI(id),
        getMeetingParticipantsAPI(id)
      ]);
      setMeeting(found);
      setParticipants(parts);
      
      const me = parts.find(p => p.userId === currentUserId);
      if (me) setUserStatus(me.status);
    } catch (e) {
      setMeeting(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleResponse = async (status) => {
    try {
      await respondToMeetingAPI(id, status);
      fetchData();
    } catch (e) {
      alert('Failed to update response');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this meeting?')) return;
    try {
      await deleteMeetingAPI(id);
      navigate('/meetings');
    } catch (e) {
      alert('Failed to delete meeting');
    }
  };

  if (loading) return <DashboardLayout><div className="p-16 text-center animate-pulse text-slate-400 text-sm">Loading meeting...</div></DashboardLayout>;
  if (!meeting) return <DashboardLayout><div className="p-16 text-center text-red-500 text-sm font-medium">Meeting not found</div></DashboardLayout>;

  const stats = {
    total: participants.length,
    accepted: participants.filter(p => p.status === 'Accepted').length,
    rejected: participants.filter(p => p.status === 'Rejected').length,
    pending: participants.filter(p => p.status === 'Pending').length,
  };

  const statCards = [
    { label: 'Invited', val: stats.total, border: 'border-b-brand-primary' },
    { label: 'Accepted', val: stats.accepted, border: 'border-b-emerald-500' },
    { label: 'Rejected', val: stats.rejected, border: 'border-b-red-500' },
    { label: 'Pending', val: stats.pending, border: 'border-b-amber-500' },
  ];

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col lg:flex-row gap-6">
          
          <div className="flex-1 space-y-5">
            {/* Header */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
               <h1 className="text-2xl font-bold text-slate-800 mb-3">{meeting.title}</h1>
               <div className="flex flex-wrap gap-3">
                 <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 text-sm text-slate-600">
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                    {meeting.date}
                 </div>
                 <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 text-sm text-slate-600">
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    {meeting.startTime} – {meeting.endTime}
                 </div>
                  {meeting.task && (
                    <div 
                      onClick={() => navigate(`/tasks/${meeting.taskId}`)}
                      className="flex items-center gap-2 bg-brand-primary/10 px-3 py-1.5 rounded-lg border border-brand-primary/10 text-xs font-black text-brand-primary uppercase tracking-widest cursor-pointer hover:bg-brand-primary hover:text-white transition-all"
                    >
                       Task: {meeting.task.title}
                    </div>
                  )}
                  {meeting.project && !meeting.task && (
                    <div 
                      onClick={() => navigate(`/projects/${meeting.projectId}`)}
                      className="flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100 text-xs font-black text-blue-600 uppercase tracking-widest cursor-pointer hover:bg-blue-600 hover:text-white transition-all"
                    >
                       Project: {meeting.project.name}
                    </div>
                  )}
               </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
               {statCards.map(s => (
                 <div key={s.label} className={`bg-white p-3 rounded-xl border border-slate-200 ${s.border} border-b-3`}>
                    <div className="text-xs font-medium text-slate-500 mb-0.5">{s.label}</div>
                    <div className="text-xl font-bold text-slate-800">{s.val}</div>
                 </div>
               ))}
            </div>

            {/* Response */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
               <h3 className="text-base font-semibold text-slate-800 mb-4">Your Response</h3>
               <div className="flex gap-3">
                  <Button 
                    onClick={() => handleResponse('Accepted')} 
                    color={userStatus === 'Accepted' ? 'green' : 'gray'}
                    variant={userStatus === 'Accepted' ? 'solid' : 'outline'}
                    className="flex-1 py-2.5"
                  >✓ Accept</Button>
                  <Button 
                    onClick={() => handleResponse('Rejected')} 
                    color={userStatus === 'Rejected' ? 'red' : 'gray'}
                    variant={userStatus === 'Rejected' ? 'solid' : 'outline'}
                    className="flex-1 py-2.5"
                  >✕ Decline</Button>
               </div>
               
               {userStatus === 'Accepted' && (
                 <div className="flex flex-col gap-3 mt-5">
                    <Button 
                      onClick={() => navigate(`/meeting/${id}`)}
                      color="indigo" 
                      className="w-full py-2.5"
                    >Join Meeting Room</Button>
                    
                    <div className="flex gap-2">
                        <Button 
                          onClick={() => {
                            const publicLink = `${window.location.origin}/meeting/p/${id}`;
                            navigator.clipboard.writeText(publicLink);
                            alert('Invite link copied!');
                          }}
                          color="gray"
                          variant="outline"
                          className="flex-1 py-2.5 text-xs border-dashed"
                        >🔗 Copy Link</Button>
                        <Button 
                          onClick={() => {
                            const publicLink = `${window.location.origin}/meeting/p/${id}`;
                            const text = `*Meeting Invitation: ${meeting.title}*\n\n*Date*: ${meeting.date}\n*Time*: ${meeting.startTime} - ${meeting.endTime}\n\n*Join Link*: ${publicLink}`;
                            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                          }}
                          color="green"
                          variant="outline"
                          className="flex-1 py-2.5 text-xs border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white transition-all"
                        >Share via WhatsApp</Button>
                    </div>
                 </div>
               )}

               {/* Organizer Controls */}
               {currentUserId === meeting.organizerId && (
                 <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
                    <h3 className="text-sm font-medium text-slate-500">Organizer Actions</h3>
                    <div className="flex gap-3">
                      <Button 
                        onClick={() => navigate(`/meetings/new?edit=${id}`)}
                        color="gray" variant="outline" className="flex-1"
                      >Reschedule</Button>
                      <Button 
                        onClick={handleDelete}
                        color="red" variant="outline" className="flex-1"
                      >Delete</Button>
                    </div>
                 </div>
               )}
            </div>
          </div>

          {/* Participant Sidebar */}
          <div className="w-full lg:w-72 space-y-4">
             <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">Participants</h3>
                <div className="space-y-2">
                  {participants.slice((participantPage - 1) * participantsPerPage, participantPage * participantsPerPage).map(p => (
                    <div key={p.id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                       <span className="text-sm font-medium text-slate-700">{p.user?.name || 'Unknown'}</span>
                       <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                         p.status === 'Accepted' ? 'bg-emerald-50 text-emerald-700' :
                         p.status === 'Rejected' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-500'
                       }`}>{p.status}</span>
                    </div>
                  ))}
                </div>

                {/* Participant Pagination */}
                {participants.length > participantsPerPage && (
                  <div className="flex items-center justify-between mt-4 px-1">
                     <button 
                       disabled={participantPage === 1}
                       onClick={() => setParticipantPage(p => p - 1)}
                       className="p-1 px-2 text-[10px] font-bold uppercase border border-slate-200 rounded-md disabled:opacity-30 hover:bg-slate-50 transition-all text-slate-500"
                     >Prev</button>
                     <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Page {participantPage}</span>
                     <button 
                       disabled={participantPage * participantsPerPage >= participants.length}
                       onClick={() => setParticipantPage(p => p + 1)}
                       className="p-1 px-2 text-[10px] font-bold uppercase border border-slate-200 rounded-md disabled:opacity-30 hover:bg-slate-50 transition-all text-slate-500"
                     >Next</button>
                  </div>
                )}
             </div>
          </div>

        </div>
      </div>
    </DashboardLayout>
  );
};
export default MeetingDetails;
