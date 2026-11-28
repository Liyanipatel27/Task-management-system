import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Square, Paperclip, MessageSquare } from 'lucide-react';
import StatusDropdown from '../../components/common/StatusDropdown';
import UserAvatar from '../../components/common/UserAvatar';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Button from '../../components/common/Button';
import { 
  getTaskByIdAPI, 
  getTaskCommentsAPI, 
  addEmployeeCommentAPI, 
  updateEmployeeTaskStatusAPI,
  startTaskTimerAPI,
  stopTaskTimerAPI,
  updateTaskChecklistAPI,
  uploadTaskFileAPI,
  getTaskFilesAPI
} from '../../services/api';
import { 
  FileText, 
  Image as ImageIcon, 
  FileCode, 
  Download,
  Trash2,
  File as FileIcon,
  Video,
  FileSpreadsheet
} from 'lucide-react';

const EmployeeTaskDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  
  // File upload state for simulation/future integration
  const [selectedFile, setSelectedFile] = useState(null);
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [taskData, commentsData, filesData] = await Promise.all([
          getTaskByIdAPI(id),
          getTaskCommentsAPI(id),
          getTaskFilesAPI(id)
        ]);
        setTask(taskData);
        setComments(commentsData);
        setFiles(filesData);
        
        // Check if there is an active timer in logs
        if (taskData.timeLogs) {
            const activeLog = taskData.timeLogs.find(log => log.status === 'active');
            if(activeLog) setIsTimerRunning(true);
        }

      } catch (err) {
        setError('Failed to load task details.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setIsSubmitting(true);
    try {
      const response = await addEmployeeCommentAPI(id, newComment);
      setComments([response.comment || response, ...comments]); 
      setNewComment('');
    } catch (err) {
      alert('Failed to post comment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await updateEmployeeTaskStatusAPI(id, newStatus);
      const updatedTask = await getTaskByIdAPI(id);
      setTask(updatedTask);
    } catch (err) {
      alert('Failed to update status.');
    }
  };

  const handleTimerToggle = async () => {
      try {
          if (isTimerRunning) {
              await stopTaskTimerAPI(id);
              setIsTimerRunning(false);
          } else {
              await startTaskTimerAPI(id);
              setIsTimerRunning(true);
          }
      } catch(err) {
          alert('Failed to toggle timer. You might already have another active timer.');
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

  const [checkInput, setCheckInput] = useState('');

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
          // Reset file input
          const fileInput = document.getElementById('task-file-upload');
          if (fileInput) fileInput.value = '';
      } catch (err) {
          alert('Failed to upload file: ' + (err.response?.data?.error || err.message));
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

  if (loading) return <DashboardLayout><div className="p-12 text-center text-slate-400 animate-pulse text-sm">Loading task details...</div></DashboardLayout>;
  if (error) return <DashboardLayout><div className="p-12 text-center text-red-500 text-sm font-medium">{error}</div></DashboardLayout>;
  if (!task) return <DashboardLayout><div className="p-12 text-center text-slate-400 text-sm">Task not found.</div></DashboardLayout>;

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* Task Headers */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-5">
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-bold text-slate-800 leading-tight">{task.title}</h1>
                        <button 
                            onClick={() => {
                                const text = `*Assigned Task*\n\n*Title*: ${task.title}\n*Due Date*: ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not Set'}\n*Status*: ${task.status}\n\n*View Task*: ${window.location.origin}/tasks/${task.id}`;
                                window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                            }}
                            className="p-1.5 text-slate-400 hover:text-[#25D366] hover:bg-[#25D366]/10 rounded-xl transition-all border border-transparent hover:border-[#25D366]/30 active:scale-90"
                            title="Share via WhatsApp"
                        >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.888-.788-1.488-1.761-1.663-2.06-.173-.298-.019-.459.13-.608.134-.134.298-.348.446-.521.151-.174.2-.298.3-.497.099-.199.05-.373-.025-.522-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
                        </button>
                    </div>
                    <span className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase flex-shrink-0 border
                    ${task.priority === 'High' ? 'bg-red-50 text-red-600 border-red-200' : task.priority === 'Medium' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-brand-primary/10 text-brand-primary border-brand-primary/30'}`}>
                    {task.priority}
                    </span>
                </div>
                
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-5 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {task.description || 'No description provided.'}
                </div>

                {/* Checklist Section */}
                <div className="mb-6 p-5 bg-brand-primary/10/30 rounded-2xl border border-brand-primary/20/50">
                    <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <svg className="w-4 h-4 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                        Execution Checklist
                    </h3>
                    
                    <div className="space-y-2 mb-4">
                        {(task.checklist || []).map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between group bg-white/60 p-2.5 rounded-xl border border-transparent hover:border-brand-primary/30 transition-all">
                                <div className="flex items-center gap-3">
                                    <input 
                                        type="checkbox" 
                                        checked={item.completed} 
                                        onChange={() => handleToggleChecklistItem(idx)}
                                        className="w-4 h-4 rounded border-slate-300 text-brand-primary focus:ring-brand-primary cursor-pointer"
                                    />
                                    <span className={`text-sm ${item.completed ? 'text-slate-400 line-through' : 'text-slate-700'}`}>{item.text}</span>
                                </div>
                                <button onClick={() => handleRemoveChecklistItem(idx)} className="p-1.5 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="relative">
                        <input 
                            type="text" 
                            placeholder="Add item to checklist..." 
                            value={checkInput}
                            onChange={(e) => setCheckInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    handleAddChecklistItem(checkInput);
                                    setCheckInput('');
                                }
                            }}
                            className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none pr-10"
                        />
                        <button 
                            onClick={() => { handleAddChecklistItem(checkInput); setCheckInput(''); }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-brand-primary hover:bg-brand-primary/10 rounded-lg transition-all"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm mb-5">
                     <div className="p-3 bg-slate-50 flex-1 rounded-xl border border-slate-100 min-w-[200px]">
                         <div className="text-xs font-medium text-slate-500 mb-1.5">Action Status</div>
                         <StatusDropdown value={task.status} onChange={handleStatusChange} size="md" />
                     </div>
                     <div className="p-3 bg-slate-50 flex-1 rounded-xl border border-slate-100 min-w-[200px]">
                         <div className="text-xs font-medium text-slate-500 mb-1.5">Due Date</div>
                         <div className="font-semibold text-slate-700">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set'}</div>
                     </div>
                 </div>

                 <div className="border-t border-slate-100 pt-5 mt-5">
                    <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                        <Paperclip size={16} className="text-brand-primary" />
                        Submit Work & Attachments
                    </h3>
                    
                    <div 
                        onDragOver={onDragOver}
                        onDragLeave={onDragLeave}
                        onDrop={onDrop}
                        className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-2xl transition-all mb-4 ${isDragging ? 'border-brand-primary bg-brand-primary/10/50' : selectedFile ? 'border-emerald-500 bg-emerald-50/20' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                    >
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 ${selectedFile ? 'bg-emerald-100 text-emerald-600' : 'bg-brand-primary/10 text-brand-primary'}`}>
                            {selectedFile ? <FileIcon size={24} /> : <Paperclip size={24} />}
                        </div>
                        <p className="text-sm font-bold text-slate-700 mb-1">{selectedFile ? selectedFile.name : 'Drop your project files here'}</p>
                        <p className="text-[11px] text-slate-400 font-medium mb-4">Fast uploads up to 5GB supported</p>
                        
                        <div className="flex items-center gap-3">
                            <label className="cursor-pointer px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 transition-all shadow-sm">
                                Select Assets
                                <input 
                                    id="task-file-upload"
                                    type="file" 
                                    className="hidden"
                                    onChange={handleFileUpload} 
                                />
                            </label>
                            {selectedFile && (
                                <Button color="indigo" disabled={uploading} onClick={submitFile} className="text-xs h-9 px-6 shadow-brand-primary/20">
                                    {uploading ? 'Finalizing...' : 'Upload Now'}
                                </Button>
                            )}
                        </div>
                    </div>

                    {files.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                            {files.map(file => (
                                <div key={file.id} className="flex flex-col p-3 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 transition-all group">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                                            {getFileIcon(file.type)}
                                        </div>
                                        <div className="flex-grow min-w-0">
                                            <div className="text-sm font-semibold text-slate-700 truncate">{file.name}</div>
                                            <div className="text-[10px] text-slate-400 capitalize">{file.type.split('/')[1] || 'File'} • {(file.size / 1024).toFixed(1)} KB</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-50">
                                        <span className="text-[10px] text-slate-400">By {file.uploader?.name || 'You'}</span>
                                        <a 
                                            href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${file.url}`} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-primary hover:text-brand-primary transition-colors"
                                        >
                                            <Download size={12} />
                                            Download
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                 </div>
            </div>

            {/* Comments */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200">
                <h2 className="text-base font-semibold text-slate-800 mb-5 flex items-center gap-2">
                    <MessageSquare size={18} className="text-brand-primary" /> 
                    Task Discussion
                </h2>
                
                <form onSubmit={handleAddComment} className="mb-6 bg-slate-50 p-2 rounded-xl border border-slate-200 flex flex-col">
                    <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Ask a question or provide an update..."
                        className="w-full px-3 py-2 bg-transparent border-0 focus:ring-0 outline-none resize-none text-sm"
                        rows="2"
                        required
                    ></textarea>
                    <div className="flex justify-end pt-2 border-t border-slate-200 mt-2">
                        <Button type="submit" disabled={isSubmitting} className="text-xs py-1.5 h-auto px-4">Post Comment</Button>
                    </div>
                </form>

                <div className="space-y-4">
                    {comments.map(comment => (
                        <div key={comment.id} className="pe-2">
                            <div className="flex items-center gap-2 mb-1 text-xs">
                                <span className="font-bold text-slate-700">{comment.user?.name || 'User'}</span>
                                <span className="text-slate-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                            </div>
                            <div className="text-sm text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 rounded-tl-none">
                                {comment.text || comment.content}
                            </div>
                        </div>
                    ))}
                    {comments.length === 0 && <p className="text-sm text-slate-400 text-center py-4">No comments yet. Start the conversation!</p>}
                </div>
            </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
            {/* Time Tracking Widget */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm border-t-4 border-t-brand-primary">
                <h3 className="text-sm font-bold text-slate-800 mb-4 text-center">Time Tracking</h3>
                <div className="flex flex-col items-center justify-center">
                    <div className={`w-24 h-24 flex items-center justify-center rounded-full border-4 mb-4 transition-colors ${isTimerRunning ? 'border-emerald-500 text-emerald-600 bg-emerald-50' : 'border-slate-200 text-slate-400 bg-slate-50'}`}>
                        {isTimerRunning ? (
                            <div className="text-center">
                                <span className="block text-2xl font-bold">Active</span>
                                <span className="text-[10px] uppercase font-bold text-emerald-500 tracking-wider">Logging</span>
                            </div>
                        ) : (
                            <span className="text-sm font-semibold">Idle</span>
                        )}
                    </div>
                    <button 
                        onClick={handleTimerToggle}
                        className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all focus:ring-2 focus:outline-none ${isTimerRunning ? 'bg-red-500 hover:bg-red-600 text-white shadow-md shadow-red-500/20 focus:ring-red-400' : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/20 focus:ring-emerald-400'}`}
                    >
                        {isTimerRunning ? <><Square size={16}/> Stop Timer</> : <><Play size={16} fill="currentColor"/> Start Timer</>}
                    </button>
                    <p className="text-xs text-slate-400 text-center mt-3">Log your effort on this task precisely to help track productivity.</p>
                </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3 text-center mb-4">Creator</h3>
                <div className="flex justify-center flex-col items-center">
                   <UserAvatar user={task.creator} size="lg" showName={true} />
                </div>
            </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default EmployeeTaskDetails;
