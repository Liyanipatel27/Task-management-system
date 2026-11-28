import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  Calendar, CheckCircle2, Clock, AlertCircle, Users, ChevronRight, 
  Pencil, Trash2, X, BarChart3, ChevronDown, Paperclip,
  Image as ImageIcon, FileText, FileCode, File as FileIcon, Download,
  Video, FileSpreadsheet
} from 'lucide-react';
import StatusDropdown from '../components/common/StatusDropdown';
import PriorityDropdown from '../components/common/PriorityDropdown';
import { 
  getProjectByIdAPI, updateProjectAPI, deleteProjectAPI, 
  updateTaskStatusAPI, updateTaskPriorityAPI, uploadProjectFileAPI, getProjectFilesAPI 
} from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import UserAvatar from '../components/common/UserAvatar';

const statusColors = {
  'Not Started': { bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200', dot: 'bg-slate-400' },
  'Pending': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
  'In Progress': { bg: 'bg-brand-primary/10', text: 'text-brand-primary', border: 'border-brand-primary/30', dot: 'bg-brand-primary' },
  'On Hold': { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500' },
  'Completed': { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' }
};

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [editData, setEditData] = useState({});
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);
  
  // File management state
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) setUser(JSON.parse(userStr));
    fetchProject();
    fetchFiles();
  }, [id]);

  const fetchFiles = async () => {
    try {
      const filesData = await getProjectFilesAPI(id);
      setFiles(filesData);
    } catch (err) {
      console.error('Failed to load project files');
    }
  };

  const fetchProject = async () => {
    try {
      setLoading(true);
      const data = await getProjectByIdAPI(id);
      setProject(data);
    } catch (err) {
      setError('Failed to load project details.');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setEditData({
      name: project.name,
      description: project.description || '',
      startDate: project.startDate || '',
      dueDate: project.dueDate || '',
      status: project.status || 'Not Started'
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      await updateProjectAPI(id, editData);
      setShowEditModal(false);
      fetchProject();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update project.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteProjectAPI(id);
      navigate('/projects');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete project.');
    } finally {
      setSaving(false);
    }
  };

  const handleProjectStatusChange = async (newStatus) => {
    // if (user?.role === 'Employee') return; // Removed
    try {
      await updateProjectAPI(id, { ...project, status: newStatus });
      fetchProject();
    } catch (err) {
      alert('Failed to update project status.');
    }
  };

  const handleTaskStatusChange = async (taskId, newStatus) => {
    try {
      await updateTaskStatusAPI(taskId, newStatus);
      fetchProject();
    } catch (err) {
      alert('Failed to update task status.');
    }
  };

  const handleTaskPriorityChange = async (taskId, newPriority) => {
    try {
      await updateTaskPriorityAPI(taskId, newPriority);
      fetchProject();
    } catch (err) {
      alert('Failed to update task priority.');
    }
  };

  const handleFileUpload = (e) => {
    if(e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const submitFile = async () => {
    if(!selectedFile) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      const response = await uploadProjectFileAPI(id, formData);
      setFiles([response, ...files]);
      setSelectedFile(null);
      const fileInput = document.getElementById('project-file-upload');
      if (fileInput) fileInput.value = '';
    } catch (err) {
      alert('Failed to upload file');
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

  if (loading) return <DashboardLayout><div className="p-16 text-center text-slate-400 animate-pulse text-sm">Loading project...</div></DashboardLayout>;
  if (error) return <DashboardLayout><div className="p-16 text-center text-red-500 text-sm font-medium">{error}</div></DashboardLayout>;
  if (!project) return <DashboardLayout><div className="p-16 text-center text-slate-400 text-sm">Project not found.</div></DashboardLayout>;

  const stats = project.stats || {};
  const sc = statusColors[project.status] || statusColors['Not Started'];

  const canEdit = user?.role === 'Admin' || user?.role === 'Manager';
  const canDelete = user?.role === 'Admin';

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6 pb-20">

        {/* Header */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-grow">
              <div className="flex items-center gap-3 mb-2">
                <button onClick={() => navigate('/projects')} className="text-slate-400 hover:text-brand-primary transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
                </button>
                <h1 className="text-2xl font-bold text-slate-800">{project.name}</h1>
                <StatusDropdown 
                  value={project.status || 'Not Started'} 
                  type="project"
                  onChange={handleProjectStatusChange}
                  readOnly={false}
                />
              </div>
              <p className="text-slate-500 text-sm ml-8 leading-relaxed">{project.description || 'No description provided.'}</p>
              
              {/* Dates */}
              <div className="flex items-center gap-5 mt-4 ml-8">
                {project.startDate && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Calendar size={14} className="text-brand-primary" />
                    <span className="text-xs font-medium text-slate-500">Start:</span>
                    <span className="font-medium">{new Date(project.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
                {project.dueDate && (
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Clock size={14} className="text-rose-500" />
                    <span className="text-xs font-medium text-slate-500">Due:</span>
                    <span className="font-medium">{new Date(project.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 shrink-0">
              <Button 
                variant="outline" 
                color="brand" 
                onClick={() => navigate(`/meetings/new?projectId=${id}`)} 
                className="text-sm flex items-center gap-1.5"
                title="Schedule Meeting for this Project"
              >
                <Video size={14} /> Meeting
              </Button>
              {canEdit && (
                <Button variant="outline" color="brand" onClick={handleEdit} className="text-sm flex items-center gap-1.5">
                  <Pencil size={14} /> Edit
                </Button>
              )}
              {canDelete && (
                <Button variant="outline" color="gray" onClick={() => setShowDeleteModal(true)} className="text-sm flex items-center gap-1.5 hover:!border-red-300 hover:!text-red-600">
                  <Trash2 size={14} /> Delete
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Stats Dashboard */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard label="Total Tasks" value={stats.totalTasks || 0} color="slate" />
          <StatCard label="Sub-Tasks" value={stats.totalSubTasks || 0} color="slate" />
          <StatCard label="Pending" value={stats.pending || 0} color="amber" />
          <StatCard label="In Progress" value={stats.inProgress || 0} color="blue" />
          <StatCard label="Completed" value={stats.completed || 0} color="emerald" />
          <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col items-center justify-center">
            <div className={`text-2xl font-bold ${stats.progress === 100 ? 'text-emerald-600' : stats.progress > 50 ? 'text-brand-primary' : 'text-slate-700'}`}>
              {stats.progress || 0}%
            </div>
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-1">Progress</div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
              <div className={`h-1.5 rounded-full transition-all duration-700 ${stats.progress === 100 ? 'bg-emerald-500' : 'bg-brand-primary'}`} style={{ width: `${stats.progress || 0}%` }}></div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Tasks List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <BarChart3 size={18} className="text-brand-primary" />
                Linked Tasks
              </h2>
              {canEdit && (
                <Link to={`/tasks/new`} className="text-xs font-medium text-brand-primary hover:text-brand-primary/80 transition-colors">
                  + Create Task
                </Link>
              )}
            </div>

            {project.tasks?.length > 0 ? (
              <div className="space-y-3">
                {project.tasks.map(task => (
                  <TaskCard 
                    key={task.id} 
                    task={task} 
                    user={user} 
                    onStatusChange={handleTaskStatusChange}
                    onPriorityChange={handleTaskPriorityChange}
                  />
                ))}
              </div>
            ) : (
              <div className="p-10 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-white text-slate-400 text-sm">
                No tasks linked to this project yet.
              </div>
            )}
          </div>

          {/* Sidebar: People */}
          <div className="space-y-4">
            {/* All Assignees */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4 flex items-center gap-1.5">
                <Users size={13} className="text-brand-primary" />
                All Assigned Members
              </h3>
              <div className="space-y-2">
                {project.allAssignees?.length > 0 ? project.allAssignees.map(a => (
                  <div key={a.id} className="flex items-center gap-3 p-2 bg-slate-50 rounded-xl border border-slate-100 group">
                    <UserAvatar user={a} size="sm" showName={true} showRole={true} />
                  </div>
                )) : (
                  <div className="text-center py-3 text-slate-400 text-sm">No assignees</div>
                )}
              </div>
            </div>

            {/* All Followups */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4 flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 text-amber-500" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z"/></svg>
                Follow-up Team
              </h3>
              <div className="space-y-2">
                {project.allFollowups?.length > 0 ? project.allFollowups.map(f => (
                  <div key={f.id} className="flex items-center gap-2.5 p-2 bg-amber-50 rounded-xl border border-amber-100">
                    <UserAvatar user={f} size="sm" showName={true} showRole={true} />
                  </div>
                )) : (
                  <div className="text-center py-3 text-slate-400 text-sm">No follow-ups</div>
                )}
              </div>
            </div>

            {/* Project Info */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Project Info</h3>
              <div className="space-y-2 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span className="text-slate-400">Created</span>
                  <span className="font-medium">{new Date(project.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Last Updated</span>
                  <span className="font-medium">{new Date(project.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
            
            {/* Project Files Section */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4 flex items-center gap-1.5">
                <Paperclip size={13} className="text-brand-primary" />
                Project Resources & Attachments
              </h3>
              
              <div className="space-y-4">
                <div className="flex flex-col gap-2">
                  <input 
                    id="project-file-upload"
                    type="file" 
                    onChange={handleFileUpload}
                    className="block w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-brand-primary/10 file:text-brand-primary hover:file:bg-brand-primary/20"
                  />
                  <Button 
                    size="sm" 
                    color="brand" 
                    disabled={!selectedFile || uploading} 
                    onClick={submitFile} 
                    className="w-full text-xs py-1.5 h-auto"
                  >
                    {uploading ? 'Uploading...' : 'Upload Resource'}
                  </Button>
                </div>

                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                  {files.map(file => (
                    <div key={file.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 group">
                      <div className="flex items-center gap-2.5 mb-2">
                        <div className="shrink-0 p-1.5 bg-white rounded-lg border border-slate-100">
                          {getFileIcon(file.type)}
                        </div>
                        <div className="min-w-0 flex-grow">
                          <div className="text-[11px] font-bold text-slate-700 truncate">{file.name}</div>
                          <div className="text-[9px] text-slate-400 capitalize">{file.type.split('/')[1] || 'File'} • {(file.size / 1024).toFixed(1)} KB</div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 pt-1.5 mt-1.5">
                        <span className="text-[9px] text-slate-400 italic">By {file.uploader?.name || 'User'}</span>
                        <a 
                          href={`${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}${file.url}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[10px] font-bold text-brand-primary hover:text-brand-primary/80"
                        >
                          <Download size={10} /> Download
                        </a>
                      </div>
                    </div>
                  ))}
                  {files.length === 0 && <div className="text-center py-4 text-slate-400 text-[11px]">No resources attached</div>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 relative">
            <button onClick={() => setShowEditModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"><X size={20} /></button>
            <h2 className="text-xl font-bold text-slate-800 mb-5">Edit Project</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Project Name</label>
                <input value={editData.name} onChange={e => setEditData({ ...editData, name: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
                <textarea value={editData.description} onChange={e => setEditData({ ...editData, description: e.target.value })} rows="3" className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary resize-y" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Date</label>
                  <input type="date" value={editData.startDate} onChange={e => setEditData({ ...editData, startDate: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date</label>
                  <input type="date" value={editData.dueDate} onChange={e => setEditData({ ...editData, dueDate: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
                <select value={editData.status} onChange={e => setEditData({ ...editData, status: e.target.value })} className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer">
                  <option value="Not Started">Not Started</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <Button variant="ghost" color="gray" onClick={() => setShowEditModal(false)}>Cancel</Button>
                <Button onClick={handleSaveEdit} disabled={saving} color="brand">{saving ? 'Saving...' : 'Save Changes'}</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={24} className="text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Delete Project?</h3>
            <p className="text-sm text-slate-500 mb-6">This will permanently delete "<strong>{project.name}</strong>" and all its data. This action cannot be undone.</p>
            <div className="flex gap-3 justify-center">
              <Button variant="ghost" color="gray" onClick={() => setShowDeleteModal(false)}>Cancel</Button>
              <button onClick={handleDelete} disabled={saving} className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-60">
                {saving ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

// --- Sub Components ---

const StatCard = ({ label, value, color }) => {
  const colorMap = {
    slate: 'text-slate-700 bg-white',
    amber: 'text-amber-600 bg-amber-50',
    blue: 'text-brand-primary bg-brand-primary/10',
    emerald: 'text-emerald-600 bg-emerald-50'
  };
  return (
    <div className={`p-4 rounded-2xl border border-slate-200 flex flex-col items-center justify-center ${colorMap[color] || colorMap.slate}`}>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
};

const TaskCard = ({ task, user, onStatusChange, onPriorityChange }) => {
  const statusConfig = {
    'Pending': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
    'In Progress': { bg: 'bg-brand-primary/10', text: 'text-brand-primary', border: 'border-brand-primary/30', dot: 'bg-brand-primary' },
    'Completed': { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' }
  };
  const sc = statusColors[task.status] || statusColors['Pending'];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-md hover:border-slate-300 transition-all">
      <Link to={`/tasks/${task.id}`} className="block p-5 group">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className={`w-2.5 h-2.5 rounded-full ${sc.dot}`}></div>
            <h4 className="text-sm font-semibold text-slate-800 group-hover:text-brand-primary transition-colors">{task.title}</h4>
          </div>
          <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.preventDefault()}>
            <StatusDropdown 
              value={task.status} 
              size="xs" 
              onChange={(newStatus) => onStatusChange(task.id, newStatus)} 
            />
            <PriorityDropdown
              value={task.priority}
              size="xs"
              onChange={(newPriority) => onPriorityChange(task.id, newPriority)}
            />
            <ChevronRight size={14} className="text-slate-300 group-hover:text-brand-primary transition-colors" />
          </div>
        </div>

        {task.description && <p className="text-xs text-slate-500 mb-3 line-clamp-2 ml-5">{task.description}</p>}

        {/* Assignees & Followups inline */}
        <div className="flex items-center gap-4 ml-5 flex-wrap">
          {task.assignees?.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-medium text-slate-400 uppercase">Assigned:</span>
              <div className="flex -space-x-1.5">
                {task.assignees.slice(0, 4).map(a => (
                  <UserAvatar key={a.id} user={a} size="xs" />
                ))}
                {task.assignees.length > 4 && <span className="text-[10px] text-slate-400 ml-1">+{task.assignees.length - 4}</span>}
              </div>
            </div>
          )}
          {task.followups?.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-medium text-slate-400 uppercase">Follow-up:</span>
              <div className="flex -space-x-1.5">
                {task.followups.slice(0, 3).map(f => (
                  <UserAvatar key={f.id} user={f} size="xs" />
                ))}
                {task.followups.length > 3 && <span className="text-[10px] text-slate-400 ml-1">+{task.followups.length - 3}</span>}
              </div>
            </div>
          )}
          {task.dueDate && (
            <div className="flex items-center gap-1 text-[11px] text-slate-400 ml-auto">
              <Clock size={11} />
              {new Date(task.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
            </div>
          )}
        </div>
      </Link>

      {/* Sub-tasks preview */}
      {task.subTasks?.length > 0 && (
        <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3">
          <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">{task.subTasks.length} Sub-Tasks</div>
          <div className="space-y-1.5">
            {task.subTasks.slice(0, 3).map(sub => {
              const subSc = statusConfig[sub.status] || statusConfig['Pending'];
              return (
                <Link key={sub.id} to={`/tasks/${sub.id}`} className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-white transition-colors group/sub">
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${subSc.dot}`}></div>
                    <span className="text-xs text-slate-600 group-hover/sub:text-brand-primary transition-colors">{sub.title}</span>
                  </div>
                  <div className="flex items-center gap-2" onClick={(e) => e.preventDefault()}>
                    <StatusDropdown 
                      value={sub.status} 
                      size="xs" 
                      onChange={(newStatus) => onStatusChange(sub.id, newStatus)} 
                      readOnly={false}
                    />
                    {sub.assignees?.length > 0 && (
                      <div className="flex -space-x-1">
                        {sub.assignees.slice(0, 2).map(a => (
                          <UserAvatar key={a.id} user={a} size="xs" />
                        ))}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
            {task.subTasks.length > 3 && (
              <div className="text-[10px] text-slate-400 text-center pt-1">+{task.subTasks.length - 3} more sub-tasks</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetails;
