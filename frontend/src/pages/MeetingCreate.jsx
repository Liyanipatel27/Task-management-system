import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getUsersAPI, createMeetingAPI, checkAvailabilityAPI, rescheduleMeetingAPI, getMeetingByIdAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { Video, Calendar, Clock, Users, ShieldCheck, AlertCircle, ChevronLeft, Link, XCircle } from 'lucide-react';
import Modal from '../components/common/Modal';

const MeetingCreate = () => {
  const [formData, setFormData] = useState({
    title: '', date: '', startTime: '', endTime: '', participants: [], externalLink: '', taskId: '', projectId: ''
  });
  const [users, setUsers] = useState([]);
  const [busyUsers, setBusyUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [conflictList, setConflictList] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  const navigate = useNavigate();
  const location = useLocation();
  const editId = new URLSearchParams(location.search).get('edit');

  useEffect(() => {
    getUsersAPI().then(setUsers).catch(() => setError('Failed to load users'));

    // --- RESTORE FORM STATE FROM SESSION STORAGE (Returning from Personnel Select) ---
    const savedFormData = sessionStorage.getItem('meeting_form_data');
    if (savedFormData) {
      try {
        const parsedData = JSON.parse(savedFormData);
        setFormData(parsedData);
        // Clear after restoring to prevent stale state on next NEW meeting
        sessionStorage.removeItem('meeting_form_data');
      } catch (e) {
        console.error('Failed to restore form data:', e);
      }
    }

    if (editId) {
      getMeetingByIdAPI(editId).then(found => {
        if (found) {
          setFormData(prev => ({
            ...prev,
            title: found.title,
            date: found.date,
            startTime: found.startTime,
            endTime: found.endTime,
            participants: found.participants?.map(p => p.id) || prev.participants, // Favor restored participants if any
            externalLink: found.externalLink || ''
          }));
        }
      }).catch(() => setError('Meeting not found'));
    }

    const userStr = localStorage.getItem('user');
    if (userStr) setCurrentUser(JSON.parse(userStr));

    // Handle Query Params for Context (taskId, projectId)
    const taskParam = new URLSearchParams(location.search).get('taskId');
    const projectParam = new URLSearchParams(location.search).get('projectId');
    
    if (!editId) {
      if (taskParam || projectParam) {
        setFormData(prev => ({
          ...prev,
          taskId: taskParam || '',
          projectId: projectParam || ''
        }));
      }
    }
  }, [editId, location.search]);

  // Handle Redirect to Full Selection with State preservation
  const handleFullSelectRedirect = () => {
    sessionStorage.setItem('meeting_form_data', JSON.stringify(formData));
    navigate('/meetings/new/select-participants');
  };

  const verifyAvailability = useCallback(async () => {
    if (formData.date && formData.startTime && formData.endTime) {
      try {
        const checkIds = formData.participants.length > 0 
          ? formData.participants.join(',') 
          : users.map(u => u.id).join(',');
        if (!checkIds) return;

        const params = {
          date: formData.date, 
          startTime: formData.startTime,
          endTime: formData.endTime, 
          participantIds: checkIds
        };

        if (editId) {
          params.excludeId = editId;
        }

        const response = await checkAvailabilityAPI(params);
        setBusyUsers(response.busyUsers || response.busyUserIds || []);
      } catch (e) {}
    } else {
      setBusyUsers([]);
    }
  }, [formData, users, editId]);

  useEffect(() => {
    const timer = setTimeout(verifyAvailability, 500);
    return () => clearTimeout(timer);
  }, [verifyAvailability]);

  const toggleParticipant = (userId) => {
    const updated = formData.participants.includes(userId)
      ? formData.participants.filter(id => id !== userId)
      : [...formData.participants, userId];
    setFormData({ ...formData, participants: updated });
  };

  const handleSubmit = async (e, force = false) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (editId) {
        await rescheduleMeetingAPI(editId, formData, force);
      } else {
        await createMeetingAPI(formData, force);
      }
      navigate('/meetings');
    } catch (err) {
      if (err.response?.status === 409) {
        setConflictList(err.response.data.conflicts || []);
        setShowConflictModal(true);
      } else {
        setError(err.response?.data?.error || 'Failed to save meeting');
      }
    } finally {
      setLoading(false);
    }
  };

  const freeCount = users.length - busyUsers.length;

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto pb-12">
        <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm mb-8">
            <h2 className="text-3xl font-black text-slate-800 flex items-center gap-4">
                <Video className="text-brand-primary w-10 h-10" />
                {editId ? 'Reschedule Summit' : 'Initiate New Sync'}
            </h2>
            <p className="text-slate-500 mt-2 font-medium">Coordinate calendars and secure a digital space for collaboration.</p>
            {(formData.taskId || formData.projectId) && (
              <div className="mt-4 flex items-center gap-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                  {formData.taskId ? 'Context: Task-Linked Sync' : 'Context: Project-Level Sync'}
                </span>
                {formData.projectId && !formData.taskId && (
                   <span className="text-[10px] font-black text-brand-primary/60 uppercase tracking-widest">ID: PRJ-{formData.projectId}</span>
                )}
                {formData.taskId && (
                   <span className="text-[10px] font-black text-brand-primary/60 uppercase tracking-widest">ID: TSK-{formData.taskId}</span>
                )}
              </div>
            )}
        </div>
        
        {error && <div className="mb-8 p-5 bg-red-50 text-red-600 rounded-[30px] border border-red-100 text-sm font-black flex items-center gap-3 animate-shake">
            <AlertCircle size={20} /> {error}
        </div>}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* 1. Summit Strategic Details Section - NOW AT TOP */}
          <div className="bg-white p-8 rounded-[40px] border border-slate-200 space-y-6 shadow-sm">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest mb-2 flex items-center gap-2">
                <Video size={18} className="text-brand-primary" /> Summit Logistics
              </h3>

              <Input label="Strategic Title" name="title" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="Project X Kickoff..." className="text-lg font-bold" />
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <div className="md:col-span-1">
                    <Input label="Deployment Date" type="date" name="date" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
                 </div>
                 <Input label="Activation Time" type="time" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} />
                  <Input label="Teardown Time" type="time" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} />
              </div>

              <Input label="External Summit Link (Teams/Zoom/Meet)" name="externalLink" value={formData.externalLink} onChange={e => setFormData({...formData, externalLink: e.target.value})} placeholder="https://teams.microsoft.com/l/meetup-join/..." className="font-medium" />

              {/* Conflict Summary Overrides */}
              {busyUsers.filter(b => formData.participants.includes(b.userId || b)).length > 0 && (
                <div className="p-6 bg-rose-50 rounded-[30px] border border-rose-100 space-y-3">
                  <div className="flex items-center gap-3 text-rose-700 font-black text-xs uppercase tracking-widest">
                    <AlertCircle size={18} /> Scheduling Overlaps Detected
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {busyUsers.filter(b => formData.participants.includes(b.userId || b)).map((conflict, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-white/60 p-3 rounded-2xl border border-rose-200/50">
                        <span className="text-xs font-bold text-slate-700">{conflict.userName}</span>
                        <span className="text-[10px] font-black text-rose-500 uppercase tracking-tighter">Busy: {conflict.meetingTitle?.substring(0, 20)}...</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-[10px] text-rose-600 font-medium italic">Proceeding will send invitations despite these overlaps.</p>
                </div>
              )}
          </div>

          {/* 2. Target Personnel Section - NOW BELOW LOGISTICS */}
          <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
                <div className="flex flex-col">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Select Target Personnel</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Select participants for this summons</p>
                </div>
                {/* Full Selection Redirect Icon - HIGHLIGHTED IN PURPLE BOX AS REQUESTED */}
                <button 
                  type="button"
                  onClick={handleFullSelectRedirect}
                  className="w-12 h-12 flex items-center justify-center bg-white border-2 border-brand-primary/10 text-brand-primary rounded-2xl hover:bg-brand-primary hover:text-white hover:border-brand-primary transition-all shadow-sm"
                  title="Full Employee List"
                >
                  <Users size={20} />
                </button>
            </div>
            
            {busyUsers.length > 0 && formData.participants.length > 0 && (
              <div className="mb-6 p-4 bg-amber-50 rounded-[25px] border border-amber-100 text-[11px] font-bold text-amber-700 flex items-center gap-3">
                <AlertCircle size={18} className="shrink-0" />
                Conflict detected with {busyUsers.filter(b => formData.participants.includes(b.userId || b)).length} selected personnel.
              </div>
            )}

            {/* Availability Stats Summary */}
            {formData.date && formData.startTime && (
              <div className="flex items-center gap-6 px-2 mb-4 font-bold text-[10px] uppercase tracking-wider">
                <span className="text-emerald-600 flex items-center gap-1.5 font-black bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50"></div>
                  {freeCount} Available
                </span>
                <span className="text-rose-600 flex items-center gap-1.5 font-black bg-rose-50 px-3 py-1 rounded-full border border-rose-100">
                  <div className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50"></div>
                  {busyUsers.length} Busy
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* RESTRICTED DISPLAY: SHOW ONLY FIRST 6 EMPLOYEES */}
              {users.slice(0, 6).map(user => {
                const isSelected = formData.participants.includes(user.id);
                const conflict = busyUsers.find(b => (b.userId || b) === user.id);
                const isBusy = !!conflict;
                
                return (
                  <div 
                    key={user.id} 
                    onClick={() => toggleParticipant(user.id)}
                    className={`group flex items-center justify-between p-4 rounded-[25px] border-2 cursor-pointer transition-all ${
                        isSelected 
                        ? 'bg-white border-brand-primary shadow-md shadow-brand-primary/10' 
                        : 'bg-slate-50/50 border-slate-100 hover:border-slate-300'
                    } ${isBusy && isSelected ? 'border-rose-400 bg-rose-50/30' : ''}`}
                  >
                    <div className="flex items-center gap-4">
                       <div className={`relative w-10 h-10 rounded-xl flex items-center justify-center font-black transition-all ${
                          isSelected ? 'bg-brand-primary text-white' : 'bg-white text-slate-400 border border-slate-200'
                      }`}>
                        {user.name.charAt(0)}
                        <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-white shadow-sm ${isBusy ? 'bg-rose-500' : 'bg-emerald-500'}`}></div>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className={`text-xs font-bold truncate block ${isSelected ? 'text-slate-900' : 'text-slate-600'}`}>{user.name}</span>
                        </div>
                        {isBusy && currentUser?.id !== user.id ? (
                          <div className="text-[9px] font-bold text-rose-500 mt-0.5 flex items-center gap-1">
                             Busy: {conflict.meetingTitle?.substring(0, 10)}...
                          </div>
                        ) : (
                          <div className="text-[9px] font-medium text-emerald-600 mt-0.5">Available</div>
                        )}
                      </div>
                    </div>
                    {isSelected && !isBusy && <ShieldCheck size={16} className="text-brand-primary" />}
                    {isSelected && isBusy && <AlertCircle size={16} className="text-rose-500" />}
                  </div>
                );
              })}
            </div>
            
            {/* Indication that there might be more users */}
            {users.length > 6 && (
              <div className="mt-4 flex justify-center">
                 <button 
                  type="button"
                  onClick={handleFullSelectRedirect}
                  className="text-[10px] font-black text-brand-primary uppercase tracking-widest underline decoration-2 underline-offset-4 hover:text-brand-dark transition-colors"
                 >
                   + Select from all {users.length} teammates
                 </button>
              </div>
            )}
          </div>

          {/* 3. Action Section - AT BOTTOM */}
          <div className="max-w-md mx-auto">
            <Button type="submit" disabled={loading} color="brand" className="w-full py-6 rounded-[35px] text-lg font-black shadow-xl shadow-brand-primary/20 hover:scale-[1.05] active:scale-95 transition-all">
                {editId ? 'COMMIT CHANGES' : 'DEPLOY MEETING'}
            </Button>
            <p className="text-center text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-4">
              All participants will be notified via system sync
            </p>
          </div>
        </form>
      </div>
      
      {/* Conflict Confirmation Modal */}
      <Modal 
        isOpen={showConflictModal} 
        onClose={() => setShowConflictModal(false)}
        title="Scheduling Conflict Detected"
      >
        <div className="space-y-6">
          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-4">
            <AlertCircle className="text-amber-600 w-6 h-6 shrink-0 mt-1" />
            <div>
              <p className="text-sm font-bold text-amber-800">Overlap Warning</p>
              <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                The following participants are already scheduled for other meetings during this time slot.
              </p>
            </div>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto px-1 custom-scrollbar">
            {conflictList.map((conflict, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center font-bold text-xs">
                    {conflict.userName.charAt(0)}
                  </div>
                  <span className="text-sm font-bold text-slate-800">{conflict.userName}</span>
                </div>
                <div className="flex items-center gap-4 text-[11px] font-medium text-slate-500 ml-11">
                  <div className="flex items-center gap-1.5">
                    <Video size={12} className="text-slate-400" />
                    <span className="truncate max-w-[150px]">{conflict.meetingTitle}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} className="text-slate-400" />
                    <span>{conflict.startTime.substring(0, 5)} - {conflict.endTime.substring(0, 5)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button 
                onClick={() => {
                    setShowConflictModal(false);
                    handleSubmit(null, true);
                }}
                className="flex-1 py-4 font-black"
                color="brand"
            >
                PROCEED ANYWAY
            </Button>
            <Button 
                onClick={() => setShowConflictModal(false)}
                className="flex-1 py-4 font-black bg-white border-2 border-slate-200 text-slate-600 hover:bg-slate-50"
            >
                ADJUST TIME
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default MeetingCreate;
