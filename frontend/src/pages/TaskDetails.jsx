import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { Clock, Shield, ChevronDown } from 'lucide-react';
import StatusDropdown from '../components/common/StatusDropdown';
import UserAvatar from '../components/common/UserAvatar';
import { 
  getTaskByIdAPI, 
  getTaskCommentsAPI, 
  addCommentAPI, 
  getActivitiesByTargetAPI, 
  updateTaskChecklistAPI,
  uploadTaskFileAPI,
  getTaskFilesAPI,
  deleteTaskAPI,
  updateTaskDetailsAPI,
  updateTaskStatusAPI,
  getUsersAPI,
  getTasksAPI,
  getProjectsAPI
} from '../services/api';
import MultiSelect from '../components/common/MultiSelect';
import Input from '../components/common/Input';
import { 
  Paperclip, 
  Download, 
  FileText, 
  Image as ImageIcon, 
  FileCode, 
  File as FileIcon,
  Video,
  FileSpreadsheet,
  Edit2,
  X,
  Check,
  Plus,
  Trash,
  AlertCircle,
  Folder as FolderIcon,
  Calendar,
  ArrowLeft
} from 'lucide-react';
import SearchableSelect from '../components/common/SearchableSelect';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';

import EmployeeTaskDetails from './employee/TaskDetails';

const TaskDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const userStr = localStorage.getItem('user');
  let role = '';
  if(userStr) {
     try { role = JSON.parse(userStr).role; } catch(e){}
  }

  // if (role === 'Employee') {
  //   return <EmployeeTaskDetails />;
  // }

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
      title: '',
      description: '',
      status: '',
      priority: '',
      startDate: '',
      dueDate: '',
      projectId: '',
      dependencyId: '',
      assigneeIds: [],
      followupIds: []
  });
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasksList, setTasksList] = useState([]);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) setUser(JSON.parse(userStr));

    const fetchData = async () => {
      try {
        const [taskData, commentsData, activityData, filesData, usersData, projectsData, tasksData] = await Promise.all([
          getTaskByIdAPI(id),
          getTaskCommentsAPI(id),
          getActivitiesByTargetAPI('Task', id).catch(() => []),
          getTaskFilesAPI(id).catch(() => []),
          getUsersAPI().catch(() => []),
          getProjectsAPI().catch(() => []),
          getTasksAPI().catch(() => [])
        ]);
        setTask(taskData);
        setComments(commentsData);
        setActivities(activityData);
        setFiles(filesData);
        setUsers(usersData);
        setProjects(projectsData);
        setTasksList(tasksData.filter(t => t.id !== parseInt(id)));

        // Sync edit data initially
        setEditData({
            title: taskData.title,
            description: taskData.description || '',
            status: taskData.status,
            priority: taskData.priority,
            startDate: taskData.startDate?.split('T')[0] || '',
            dueDate: taskData.dueDate?.split('T')[0] || '',
            projectId: taskData.projectId || '',
            dependencyId: taskData.dependencyId || '',
            assigneeIds: taskData.assignees?.map(a => a.id) || [],
            followupIds: taskData.followups?.map(f => f.id) || []
        });

      } catch (err) {
        setError('Failed to load task details.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    const queryParams = new URLSearchParams(location.search);
    if (queryParams.get('edit') === 'true') {
        setIsEditing(true);
    }
  }, [id, location.search]); // Removed 'task' dependency to prevent editData overwrite loop

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setIsSubmitting(true);
    try {
      const response = await addCommentAPI(id, newComment);
      setComments([response.comment, ...comments]); 
      setNewComment('');
    } catch (err) {
      alert('Failed to post comment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await updateTaskStatusAPI(id, newStatus);
      // Refresh task data to show updated status and activities
      const updatedTask = await getTaskByIdAPI(id);
      setTask(updatedTask);
      const activityData = await getActivitiesByTargetAPI('Task', id).catch(() => []);
      setActivities(activityData);
    } catch (err) {
      const errorMsg = err.response?.data?.details || err.response?.data?.error || err.message;
      alert(`Failed to update status: ${errorMsg}`);
    }
  };

  const handleUpdateDetails = async (e) => {
      if(e) e.preventDefault();
      setIsSubmitting(true);
      try {
          await updateTaskDetailsAPI(id, editData);
          setIsEditing(false);
          // Re-fetch entire task to get populated fields correctly
          const updatedTask = await getTaskByIdAPI(id);
          setTask(updatedTask);
      } catch (err) {
          alert('Failed to update task details: ' + (err.response?.data?.error || err.message));
      } finally {
          setIsSubmitting(false);
      }
  };

  const handleAddChecklistItem = async (text) => {
      if (!text.trim()) return;
      const newChecklist = [...(task.checklist || []), { text, completed: false }];
      try {
          await updateTaskChecklistAPI(id, newChecklist);
          setTask({ ...task, checklist: newChecklist });
      } catch (err) {
          alert('Failed to add checklist item.');
      }
  };

  const handleToggleChecklistItem = async (index) => {
      const newChecklist = [...task.checklist];
      newChecklist[index].completed = !newChecklist[index].completed;
      try {
          await updateTaskChecklistAPI(id, newChecklist);
          setTask({ ...task, checklist: newChecklist });
      } catch (err) {
          alert('Failed to update checklist item.');
      }
  };

  const handleRemoveChecklistItem = async (index) => {
      const newChecklist = task.checklist.filter((_, i) => i !== index);
      try {
          await updateTaskChecklistAPI(id, newChecklist);
          setTask({ ...task, checklist: newChecklist });
      } catch (err) {
          alert('Failed to remove checklist item.');
      }
  };

  const handleFileUpload = (e) => {
    if(e.target.files && e.target.files[0]) {
        setSelectedFile(e.target.files[0]);
    }
  };

  const onDragOver = (e) => {
      e.preventDefault();
      setIsDragging(true);
  };

  const onDragLeave = () => {
      setIsDragging(false);
  };

  const onDrop = (e) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          setSelectedFile(e.dataTransfer.files[0]);
      }
  };

  const submitFile = async () => {
      if(!selectedFile) return;
      setUploading(true);
      try {
          const formData = new FormData();
          formData.append('file', selectedFile);
          const response = await uploadTaskFileAPI(id, formData);
          setFiles([response, ...files]);
          setSelectedFile(null);
          const fileInput = document.getElementById('task-file-upload');
          if (fileInput) fileInput.value = '';
      } catch (err) {
          alert('Failed to upload file.');
      } finally {
          setUploading(false);
      }
  };

  const getFileIcon = (type) => {
      if (type.includes('image')) return <ImageIcon size={18} className="text-pink-500" />;
      if (type.includes('pdf')) return <FileText size={18} className="text-red-500" />;
      if (type.includes('video')) return <Video size={18} className="text-purple-500" />;
      if (type.includes('csv') || type.includes('excel') || type.includes('spreadsheet')) return <FileSpreadsheet size={18} className="text-emerald-500" />;
      if (type.includes('word') || type.includes('officedocument') || type.includes('msword')) return <FileText size={18} className="text-brand-primary" />;
      if (type.includes('javascript') || type.includes('json') || type.includes('code')) return <FileCode size={18} className="text-brand-primary" />;
      return <FileIcon size={18} className="text-slate-500" />;
  };

  const [checkInput, setCheckInput] = useState('');

  if (loading) return <DashboardLayout><div className="p-12 text-center text-slate-400 animate-pulse text-sm">Loading task details...</div></DashboardLayout>;
  if (error) return <DashboardLayout><div className="p-12 text-center text-red-500 text-sm font-medium">{error}</div></DashboardLayout>;
  if (!task) return <DashboardLayout><div className="p-12 text-center text-slate-400 text-sm">Task not found.</div></DashboardLayout>;

  return (
    <DashboardLayout>
      {/* Top Header & Navigation */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white/40 backdrop-blur-md p-6 rounded-3xl border border-white/60 shadow-xl shadow-slate-200/50">
          <div className="space-y-4">
            {!isEditing && (
              <button 
                onClick={() => navigate('/tasks')}
                className="group flex items-center gap-2 text-slate-500 hover:text-brand-primary font-black text-[11px] uppercase tracking-[0.2em] transition-all"
              >
                <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                Back to Tasks
              </button>
            )}
            <div className="flex flex-col gap-1">
                {isEditing ? (
                    <input 
                        className="text-3xl font-black text-slate-800 bg-transparent border-b-2 border-brand-primary/30 focus:border-brand-primary outline-none w-full"
                        value={editData.title}
                        onChange={e => setEditData({...editData, title: e.target.value})}
                    />
                ) : (
                    <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight uppercase underline decoration-brand-primary/20 underline-offset-8 decoration-4">{task.title}</h1>
                )}
                <div className="flex items-center gap-3 pt-2">
                    <StatusDropdown 
                        value={task.status} 
                        onChange={handleStatusChange}
                        size="md"
                    />
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border shadow-sm
                    ${task.priority === 'High' ? 'bg-rose-50 text-rose-600 border-rose-100 shadow-rose-100/50' : task.priority === 'Medium' ? 'bg-amber-50 text-amber-600 border-amber-100 shadow-amber-100/50' : 'bg-brand-primary/10 text-brand-primary border-brand-primary/20 shadow-brand-primary/5'}`}>
                        {task.priority} Priority
                    </span>
                </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
              {(user?.role === 'Admin' || task.userId === user?.id) && (
                  <>
                      {!isEditing ? (
                          <button 
                              onClick={() => setIsEditing(true)}
                               className="px-5 py-2.5 bg-brand-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-brand-primary/90 hover:shadow-lg hover:shadow-brand-primary/30 transition-all flex items-center gap-2 active:scale-95"
                          >
                              <Edit2 size={14} /> Edit Task
                          </button>
                      ) : (
                          <div className="flex items-center gap-2">
                              <button 
                                  onClick={() => setIsEditing(false)}
                                  className="px-5 py-2.5 bg-white text-slate-500 border border-slate-200 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all active:scale-95"
                              >
                                  Cancel
                              </button>
                              <button 
                                  onClick={handleUpdateDetails}
                                  disabled={isSubmitting}
                                  className="px-5 py-2.5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-500/30 transition-all flex items-center gap-2 active:scale-95 disabled:opacity-50"
                              >
                                  <Check size={14} /> {isSubmitting ? 'Saving...' : 'Save Changes'}
                              </button>
                          </div>
                      )}
                      <button 
                          onClick={() => navigate(`/meetings/new?taskId=${id}&projectId=${task.projectId}`)}
                          className="p-3 text-slate-400 hover:text-brand-primary hover:bg-brand-primary/10 rounded-2xl transition-all border border-transparent hover:border-brand-primary/20 active:scale-90"
                          title="Schedule Meeting for this Task"
                      >
                          <Video size={18} />
                      </button>
                      <button 
                          onClick={() => {
                              const text = `*Task Assignment*\n\n*Title*: ${task.title}\n*Due Date*: ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not Set'}\n*Priority*: ${task.priority}\n*Status*: ${task.status}\n\n*View Task*: ${window.location.origin}/tasks/${task.id}`;
                              window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                          }}
                          className="p-3 text-slate-400 hover:text-[#25D366] hover:bg-[#25D366]/10 rounded-2xl transition-all border border-transparent hover:border-[#25D366]/30 active:scale-90"
                          title="Share via WhatsApp"
                      >
                          <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.888-.788-1.488-1.761-1.663-2.06-.173-.298-.019-.459.13-.608.134-.134.298-.348.446-.521.151-.174.2-.298.3-.497.099-.199.05-.373-.025-.522-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
                      </button>
                      <button 
                          onClick={async () => {
                              if (window.confirm('Are you sure you want to delete this task? This cannot be undone.')) {
                                  try {
                                      await deleteTaskAPI(id);
                                      navigate('/tasks');
                                  } catch (e) {
                                      alert(e.response?.data?.error || 'Failed to delete task.');
                                  }
                              }
                          }}
                          className="p-3 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-2xl transition-all border border-transparent hover:border-rose-100 active:scale-90"
                          title="Delete Task"
                      >
                          <Trash size={18} />
                      </button>
                  </>
              )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 pb-12">
        
        {/* Main Content Column */}
        <div className="lg:col-span-2 space-y-8">
            
            {/* Description Section */}
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-2 h-full bg-brand-primary opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <h3 className="text-[11px] font-black text-brand-primary/70 uppercase tracking-[0.25em] mb-6 flex items-center gap-2.5">
                    <FileText size={16} className="text-brand-primary" />
                    Project Objective & Documentation
                </h3>
                {isEditing ? (
                    <textarea 
                        value={editData.description} 
                        onChange={e => setEditData({...editData, description: e.target.value})} 
                        rows="6" 
                        className="w-full px-6 py-5 bg-slate-50 border border-slate-100 rounded-3xl focus:bg-white focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary/30 outline-none transition-all text-base leading-relaxed text-slate-700 placeholder:text-slate-300"
                        placeholder="Define the task objective and key details..."
                    ></textarea>
                ) : (
                    <div className="prose prose-slate max-w-none">
                        <p className="text-slate-800 whitespace-pre-wrap text-[17px] leading-[1.8] font-bold tracking-tight">
                            {task.description || 'No specialized documentation provided.'}
                        </p>
                    </div>
                )}
            </div>

            {/* Checklist Section */}
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                <div className="flex items-center justify-between mb-8">
                    <h3 className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.25em] flex items-center gap-2.5">
                        <Check size={16} className="text-emerald-500" />
                        Milestone Deliverables
                    </h3>
                    <div className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase tracking-widest">
                        {task.checklist?.filter(c => c.completed).length || 0} / {task.checklist?.length || 0} COMPLETED
                    </div>
                </div>
                
                <div className="space-y-3 mb-8">
                    {(task.checklist || []).map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between group bg-slate-50/50 p-4 rounded-2xl border border-transparent hover:border-brand-primary/20 hover:bg-white transition-all shadow-sm shadow-transparent hover:shadow-brand-primary/5">
                            <div className="flex items-center gap-4">
                                <label className="relative flex items-center cursor-pointer">
                                    <input 
                                        type="checkbox" 
                                        checked={item.completed} 
                                        onChange={() => handleToggleChecklistItem(idx)}
                                        className="peer sr-only"
                                    />
                                    <div className="w-6 h-6 border-2 border-slate-200 rounded-lg peer-checked:bg-brand-primary peer-checked:border-brand-primary transition-all flex items-center justify-center">
                                        <Check size={14} className="text-white scale-0 peer-checked:scale-100 transition-transform" />
                                    </div>
                                </label>
                                <span className={`text-[15px] font-black tracking-tight transition-all ${item.completed ? 'text-slate-400 line-through decoration-slate-300 decoration-2' : 'text-slate-800'}`}>
                                    {item.text}
                                </span>
                            </div>
                            <button onClick={() => handleRemoveChecklistItem(idx)} className="p-2 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all active:scale-90">
                                <Trash size={16} />
                            </button>
                        </div>
                    ))}
                    {(task.checklist || []).length === 0 && (
                        <div className="text-center py-10 border-2 border-dashed border-slate-100 rounded-3xl">
                            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">No checklist items added.</p>
                        </div>
                    )}
                </div>

                <div className="relative group/input">
                    <input 
                        type="text" 
                        placeholder="Add a new milestone item..." 
                        value={checkInput}
                        onChange={(e) => setCheckInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                handleAddChecklistItem(checkInput);
                                setCheckInput('');
                            }
                        }}
                        className="w-full px-6 py-4 bg-slate-50/80 border border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary/20 outline-none pr-24 transition-all"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                        <span className="text-[10px] font-black text-slate-300 uppercase mr-1 hidden group-focus-within/input:inline">Enter to add</span>
                        <button 
                            onClick={() => { handleAddChecklistItem(checkInput); setCheckInput(''); }}
                            className="bg-brand-primary text-white p-2.5 rounded-xl hover:bg-brand-primary/90 shadow-lg shadow-brand-primary/20 transition-all active:scale-95"
                        >
                            <Plus size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Discussion Section */}
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                <h3 className="text-[11px] font-black text-brand-primary uppercase tracking-[0.25em] mb-10 flex items-center gap-2.5">
                    <svg className="w-4 h-4 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                    Operational Discussion
                </h3>
                
                <form onSubmit={handleAddComment} className="mb-10 relative">
                    <div className="flex gap-4">
                        <UserAvatar user={user} size="sm" />
                        <div className="flex-grow space-y-3">
                            <textarea
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                placeholder="Write a collaborative update..."
                                className="w-full px-6 py-4 bg-slate-50 border border-slate-100 rounded-3xl focus:bg-white focus:ring-4 focus:ring-brand-primary/5 focus:border-brand-primary/20 outline-none transition-all text-sm font-medium text-slate-700 placeholder:text-slate-300"
                                rows="3"
                                required
                            ></textarea>
                            <div className="flex justify-end">
                                <button type="submit" disabled={isSubmitting} className="px-6 py-2 bg-brand-primary text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-brand-primary/90 transition-all active:scale-95 shadow-lg shadow-brand-primary/20">
                                    {isSubmitting ? 'Posting...' : 'Send Message'}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>

                <div className="space-y-6">
                    {comments.map(comment => (
                        <div key={comment.id} className="flex gap-4 group">
                            <UserAvatar user={comment.user} size="sm" />
                            <div className="flex-grow space-y-1.5">
                                <div className="flex items-center gap-3">
                                    <span className="text-xs font-black text-slate-800 uppercase tracking-tight">{comment.user?.name}</span>
                                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{new Date(comment.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric'})}</span>
                                </div>
                                <div className="bg-slate-50 p-6 rounded-[2rem] rounded-tl-none border border-slate-100 group-hover:bg-white group-hover:shadow-xl group-hover:shadow-slate-200/50 transition-all">
                                    <p className="text-[15px] text-slate-800 leading-relaxed font-bold">{comment.text}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                    {comments.length === 0 && (
                        <div className="text-center py-12 bg-slate-50/50 rounded-3xl border border-dashed border-slate-100">
                             <p className="text-slate-400 text-xs font-bold uppercase tracking-[0.2em]">Start the conversation below.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Sidebar Column */}
        <div className="lg:col-span-1 space-y-6">
            
            {/* Project & Dates Card */}
            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 divide-y divide-slate-100">
                <div className="pb-5">
                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em] mb-6">Project Association</h4>
                    {isEditing ? (
                        <select 
                            value={editData.projectId} 
                            onChange={e => setEditData({...editData, projectId: e.target.value})} 
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-primary"
                        >
                            <option value="">No Project Assigned</option>
                            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    ) : (
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-brand-primary/10 rounded-xl border border-brand-primary/20 flex items-center justify-center text-brand-primary">
                                <FolderIcon size={20} />
                            </div>
                            <div>
                                <p className="text-[13px] font-black text-slate-900 tracking-tight uppercase leading-tight mb-1">{task.project?.name || 'No Project Associated'}</p>
                                <div className="flex items-center gap-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Linked Portfolio</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="py-5">
                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em] mb-8">Temporal Boundaries</h4>
                    <div className="grid grid-cols-1 gap-4">
                        <div className="flex items-center justify-between group">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-slate-50 rounded-lg group-hover:bg-brand-primary/10 transition-colors">
                                    <Clock size={16} className="text-slate-400 group-hover:text-brand-primary" />
                                </div>
                                <span className="text-[11px] font-black text-slate-600 uppercase tracking-[0.1em]">Activation</span>
                            </div>
                            {isEditing ? (
                                <input type="date" value={editData.startDate} onChange={e => setEditData({...editData, startDate: e.target.value})} className="text-xs bg-transparent border-b border-brand-primary/30 focus:border-brand-primary outline-none" />
                            ) : (
                                <span className="text-[13px] font-black text-slate-900 uppercase tracking-tighter decoration-brand-primary/20 underline underline-offset-4">{task.startDate ? new Date(task.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric'}) : 'TBD'}</span>
                            )}
                        </div>
                        <div className="flex items-center justify-between group">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-slate-50 rounded-lg group-hover:bg-rose-50 transition-colors">
                                    <Calendar size={16} className="text-slate-400 group-hover:text-brand-primary/80" />
                                </div>
                                <span className="text-[11px] font-black text-slate-600 uppercase tracking-[0.1em]">Termination</span>
                            </div>
                            {isEditing ? (
                                <input type="date" value={editData.dueDate} onChange={e => setEditData({...editData, dueDate: e.target.value})} className="text-xs bg-transparent border-b border-rose-200 focus:border-rose-500 outline-none" />
                            ) : (
                                <span className={`text-[13px] font-black uppercase tracking-tighter decoration-rose-500/20 underline underline-offset-4 ${task.dueDate && new Date(task.dueDate) < new Date() ? 'text-rose-600' : 'text-slate-900'}`}>
                                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric'}) : 'INFINITE'}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Team Members Card */}
            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em] mb-8">Human Capital</h3>
                
                <div>
                    <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-3">Task Author</p>
                    <div className="flex items-center gap-3 p-1.5 bg-brand-primary/5 rounded-2xl border border-brand-primary/10 transition-all mb-6">
                        <UserAvatar user={task.creator} size="sm" />
                        <div className="flex-grow min-w-0">
                            <p className="text-[13px] font-black text-brand-primary tracking-tight leading-tight uppercase mb-0.5">{task.creator?.name || 'System'}</p>
                            <p className="text-[9px] font-black text-brand-primary/60 uppercase tracking-[0.1em]">Creator</p>
                        </div>
                    </div>
                </div>

                <div className="border-t border-slate-100 pt-6">
                {isEditing ? (
                    <div className="space-y-4">
                        <div>
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Primary Owners</label>
                            <MultiSelect 
                                placeholder="Select assignees..."
                                options={users}
                                selectedIds={editData.assigneeIds}
                                onChange={(ids) => setEditData({...editData, assigneeIds: ids})}
                                color="brand"
                            />
                        </div>
                        <div>
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Follow-up / Watchers</label>
                            <MultiSelect 
                                placeholder="Select followers..."
                                options={users}
                                selectedIds={editData.followupIds}
                                onChange={(ids) => setEditData({...editData, followupIds: ids})}
                                color="amber"
                            />
                        </div>
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div>
                            <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-3">Primary Team</p>
                            <div className="space-y-3">
                                {task.assignees?.map(a => (
                                    <div key={a.id} className="flex items-center gap-3 p-1.5 bg-slate-50/50 rounded-2xl hover:bg-white border border-transparent hover:border-brand-primary/20 transition-all group relative">
                                        <UserAvatar user={a} size="sm" />
                                        <div className="flex-grow min-w-0">
                                            <p className="text-[13px] font-black text-slate-900 tracking-tight leading-tight uppercase mb-0.5">{a.name}</p>
                                            <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.1em]">{a.role || 'Personnel'}</p>
                                        </div>
                                        {user?.role === 'Admin' && (
                                            <button 
                                                onClick={async () => {
                                                    const newIds = task.assignees.filter(u => u.id !== a.id).map(u => u.id);
                                                    try {
                                                        await updateTaskDetailsAPI(id, { ...editData, assigneeIds: newIds });
                                                        const updated = await getTaskByIdAPI(id);
                                                        setTask(updated);
                                                        setEditData(prev => ({ ...prev, assigneeIds: newIds }));
                                                    } catch (e) { alert('Failed to remove assignee'); }
                                                }}
                                                className="absolute -right-2 top-1/2 -translate-y-1/2 p-1 bg-white border border-slate-100 rounded-full text-rose-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-rose-50 shadow-sm"
                                            >
                                                <X size={12} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                                {user?.role === 'Admin' && (
                                    <div className="pt-2">
                                        <MultiSelect 
                                            placeholder="+ Add Personnel"
                                            options={users}
                                            selectedIds={task.assignees?.map(a => a.id) || []}
                                            onChange={async (ids) => {
                                                try {
                                                    await updateTaskDetailsAPI(id, { ...editData, assigneeIds: ids });
                                                    const updated = await getTaskByIdAPI(id);
                                                    setTask(updated);
                                                    setEditData(prev => ({ ...prev, assigneeIds: ids }));
                                                } catch (e) { alert('Failed to update assignees'); }
                                            }}
                                            color="brand"
                                            size="sm"
                                        />
                                    </div>
                                )}
                                {(!task.assignees || task.assignees.length === 0) && user?.role !== 'Admin' && (
                                    <p className="text-[11px] text-slate-400 italic">No personnel assigned.</p>
                                )}
                            </div>
                        </div>
                        
                        <div>
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-5 border-b border-slate-100 pb-2">Integrated Stakeholders</p>
                            <div className="space-y-3">
                                {task.followups?.map(f => (
                                    <div key={f.id} className="flex items-center gap-3 p-1.5 bg-slate-50/50 rounded-2xl border border-transparent hover:border-amber-200 hover:bg-white transition-all group relative">
                                        <UserAvatar user={f} size="sm" />
                                        <p className="text-xs font-bold text-slate-600 truncate uppercase tracking-tighter">{f.name}</p>
                                        {user?.role === 'Admin' && (
                                            <button 
                                                onClick={async () => {
                                                    const newIds = task.followups.filter(u => u.id !== f.id).map(u => u.id);
                                                    try {
                                                        await updateTaskDetailsAPI(id, { ...editData, followupIds: newIds });
                                                        const updated = await getTaskByIdAPI(id);
                                                        setTask(updated);
                                                        setEditData(prev => ({ ...prev, followupIds: newIds }));
                                                    } catch (e) { alert('Failed to remove follower'); }
                                                }}
                                                className="absolute -right-2 top-1/2 -translate-y-1/2 p-1 bg-white border border-slate-100 rounded-full text-rose-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-rose-50 shadow-sm"
                                            >
                                                <X size={12} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                                {user?.role === 'Admin' && (
                                    <div className="pt-2">
                                        <MultiSelect 
                                            placeholder="+ Add Stakeholder"
                                            options={users}
                                            selectedIds={task.followups?.map(f => f.id) || []}
                                            onChange={async (ids) => {
                                                try {
                                                    await updateTaskDetailsAPI(id, { ...editData, followupIds: ids });
                                                    const updated = await getTaskByIdAPI(id);
                                                    setTask(updated);
                                                    setEditData(prev => ({ ...prev, followupIds: ids }));
                                                } catch (e) { alert('Failed to update stakeholders'); }
                                            }}
                                            color="amber"
                                            size="sm"
                                        />
                                    </div>
                                )}
                                {(!task.followups || task.followups.length === 0) && user?.role !== 'Admin' && (
                                    <p className="text-[11px] text-slate-300 italic py-1">No stakeholders identified.</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}
                </div>
            </div>

            {/* Blockers & Dependencies */}
            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden">
                {task.dependsOn && <div className="absolute top-0 right-0 p-1.5 bg-amber-500 rounded-bl-xl text-white"><Clock size={12} /></div>}
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em] mb-6">Chain Dependencies</h3>
                {isEditing ? (
                    <SearchableSelect 
                        placeholder="Search for blocking task..."
                        options={tasksList}
                        value={editData.dependencyId}
                        onChange={id => setEditData({...editData, dependencyId: id})}
                        searchField="title"
                        color="amber"
                        renderOption={(t) => (
                          <div className="flex flex-col gap-0.5">
                              <span className="font-bold text-slate-800 text-xs">{t.title}</span>
                              <span className="text-[9px] text-slate-400">{t.status}</span>
                          </div>
                        )}
                        renderValue={(t) => (
                           <span className="text-xs font-black text-amber-600 uppercase truncate">{t.title}</span>
                        )}
                    />
                ) : task.dependsOn ? (
                    <Link to={`/tasks/${task.dependsOn.id}`} className="block group">
                        <div className="p-4 bg-amber-50/50 border border-amber-100 rounded-2xl group-hover:bg-amber-50 transition-all">
                            <div className="flex justify-between items-start mb-2">
                                <span className="text-[11px] font-black text-amber-700 uppercase tracking-tight truncate mr-2">{task.dependsOn.title}</span>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-black uppercase tracking-tighter ${task.dependsOn.status === 'Completed' ? 'bg-emerald-500 text-white' : 'bg-amber-200 text-amber-800'}`}>{task.dependsOn.status === 'Completed' ? 'CLEARED' : 'BLOCKING'}</span>
                            </div>
                            <p className="text-[10px] text-amber-600/70 font-medium">Click to view blocker progress</p>
                        </div>
                    </Link>
                ) : (
                    <p className="text-[11px] text-slate-400 italic">No task dependencies identified.</p>
                )}
            </div>

            {/* File Assets Card */}
            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em]">Data Assets</h3>
                    <label className="cursor-pointer text-[10px] font-black text-brand-primary uppercase tracking-widest hover:text-brand-primary/80">
                        + Add File
                        <input id="task-file-upload-sidebar" type="file" className="hidden" onChange={handleFileUpload} />
                    </label>
                </div>

                {selectedFile && (
                    <div className="mb-4 p-3 bg-brand-primary/10 border border-brand-primary/20 rounded-xl flex items-center justify-between">
                         <div className="flex items-center gap-2 truncate">
                             <FileIcon size={14} className="text-brand-primary" />
                             <span className="text-[10px] font-black text-brand-primary truncate">{selectedFile.name}</span>
                         </div>
                         <button onClick={submitFile} disabled={uploading} className="text-[10px] font-black text-brand-primary hover:text-indigo-900 ml-2">UPLOAD</button>
                    </div>
                )}

                <div className="space-y-3">
                    {files.map(file => (
                        <div key={file.id} className="flex items-center gap-3 p-3 bg-slate-50/50 rounded-2xl border border-transparent hover:border-slate-100 transition-all group">
                            <div className="p-2 bg-white rounded-lg border border-slate-100 text-slate-400 tracking-tighter">
                                {getFileIcon(file.type)}
                            </div>
                            <div className="flex-grow min-w-0">
                                <p className="text-[11px] font-black text-slate-700 truncate uppercase mt-0.5">{file.name}</p>
                                <a href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${file.url}`} target="_blank" rel="noopener noreferrer" className="text-[9px] font-black text-brand-primary hover:underline uppercase tracking-widest">Download</a>
                            </div>
                        </div>
                    ))}
                    {files.length === 0 && (
                        <div className="text-center py-6 border border-dashed border-slate-100 rounded-2xl">
                            <p className="text-[10px] text-slate-300 font-bold uppercase tracking-widest">No assets uploaded.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Audit Trail - Collapsible or small */}
            <div className="bg-slate-900 p-6 rounded-[2rem] border border-slate-800 shadow-2xl shadow-slate-900/40">
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] mb-8 flex items-center gap-3 relative z-10">
                    <Shield size={16} className="text-brand-primary" />
                    Encrypted Audit Log
                </h4>
                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                    {activities.map(act => (
                        <div key={act.id} className="relative pl-4 border-l-2 border-slate-800">
                             <div className="absolute top-0 -left-1.5 w-3 h-3 bg-slate-800 rounded-full border border-slate-700"></div>
                             <p className="text-[10px] font-black text-brand-primary uppercase tracking-[0.2em] mb-1.5 opacity-80 group-hover:opacity-100 transition-opacity">{act.action.replace('_', ' ')}</p>
                             <p className="text-[13px] text-slate-300 leading-relaxed font-bold tracking-tight mb-2">{act.details}</p>
                             <div className="flex items-center gap-2 text-[9px] font-black text-slate-500 uppercase tracking-widest">
                                 <Clock size={10} className="stroke-[3]" />
                                 {new Date(act.createdAt).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric'})}
                             </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>

      </div>
    </DashboardLayout>
  );
};

export default TaskDetails;
