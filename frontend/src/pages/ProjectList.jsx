import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProjectsAPI, updateProjectAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Button from '../components/common/Button';
import StatusDropdown from '../components/common/StatusDropdown';
import SearchableSelect from '../components/common/SearchableSelect';
import { Calendar, CheckCircle2, Clock, Loader2, Search, ChevronLeft, ChevronRight, Trash2, Download, Filter, ArrowUpDown, Layers } from 'lucide-react';
import Input from '../components/common/Input';

const statusColors = {
  'Not Started': 'bg-slate-50 text-slate-600 border-slate-200',
  'Pending': 'bg-amber-50 text-amber-700 border-amber-200',
  'In Progress': 'bg-brand-primary/10 text-brand-primary border-brand-primary/30',
  'On Hold': 'bg-orange-50 text-orange-700 border-orange-200',
  'Completed': 'bg-emerald-50 text-emerald-700 border-emerald-200'
};

const ProjectList = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (userStr) setUser(JSON.parse(userStr));

    const fetchData = async () => {
      try {
        const data = await getProjectsAPI();
        setProjects(data);
      } catch (err) {
        setError('Failed to load projects.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const formatCSVCell = (val) => {
    if (val === null || val === undefined) return '""';
    let stringVal = String(val);
    stringVal = stringVal.replace(/\r?\n|\r/g, ' ');
    stringVal = stringVal.replace(/"/g, '""');
    return `"${stringVal}"`;
  };

  const handleExportCSV = () => {
    const filtered = projects.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                             p.description?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = !statusFilter || p.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const headers = ['ID', 'Name', 'Description', 'Status', 'Progress (%)', 'Total Tasks', 'Completed Tasks', 'Due Date'];
    const rows = filtered.map(p => [
        p.id,
        p.name,
        p.description || 'No description',
        p.status || 'Not Started',
        p.progress ?? p.stats?.progress ?? 0,
        p.totalTasks || 0,
        p.completedTasks || 0,
        p.dueDate ? new Date(p.dueDate).toLocaleDateString() : 'No Date'
    ]);

    const csvContent = '\uFEFF' + [
        headers.map(formatCSVCell).join(','), 
        ...rows.map(r => r.map(formatCSVCell).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `projects_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleProjectStatusChange = async (projectId, newStatus) => {
    // If (user?.role === 'Employee') return; // Removed restriction
    try {
      const projectToUpdate = projects.find(p => p.id === projectId);
      await updateProjectAPI(projectId, { ...projectToUpdate, status: newStatus });
      const data = await getProjectsAPI();
      setProjects(data);
    } catch (err) {
      alert('Failed to update project status.');
    }
  };

  if (loading) return <DashboardLayout><div className="p-16 text-center text-slate-400 animate-pulse text-sm">Loading projects...</div></DashboardLayout>;
  
  const canCreate = true; // All users can create for now

  return (
    <DashboardLayout>
      <div className="mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Projects</h2>
            <p className="text-slate-500 font-medium text-sm mt-1">Track progress across all projects and their portfolios</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
             <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text"
                  placeholder="Search projects, descriptions..."
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary transition-all font-medium h-[44px] shadow-sm"
                />
              </div>
              {canCreate && (
                <Button onClick={() => navigate('/projects/new')} color="brand" className="h-[44px] px-6 rounded-xl font-black uppercase text-[10px] tracking-widest shrink-0">
                  + New Project
                </Button>
              )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl">
          <div className="w-56">
            <select 
                value={statusFilter} 
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer shadow-sm h-[44px]"
            >
                <option value="">All Project Statuses</option>
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Pending">Pending</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
            </select>
          </div>
          
          <div className="ml-auto flex items-center gap-3">
              <button 
                  onClick={handleExportCSV}
                  className="h-[44px] px-5 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all border border-slate-200 bg-white shadow-sm flex items-center gap-2 text-[10px] font-black uppercase tracking-widest"
                  title="Export to CSV"
              >
                  <Download size={16} />
                  <span>Export CSV</span>
              </button>
          </div>
        </div>
      </div>

      {error && <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-xl text-sm font-medium border border-red-100">{error}</div>}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
             <div className="p-16 text-center text-slate-400 animate-pulse text-sm">Loading projects...</div>
        ) : (() => {
          const filtered = projects.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                 p.description?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = !statusFilter || p.status === statusFilter;
            return matchesSearch && matchesStatus;
          });

          // Sorting logic
          const sorted = [...filtered].sort((a, b) => {
            let valA, valB;
            if (sortBy === 'name') {
                valA = a.name.toLowerCase();
                valB = b.name.toLowerCase();
            } else if (sortBy === 'progress') {
                valA = a.progress ?? a.stats?.progress ?? 0;
                valB = b.progress ?? b.stats?.progress ?? 0;
            } else if (sortBy === 'dueDate') {
                valA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
                valB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
            } else {
                valA = new Date(a.createdAt).getTime();
                valB = new Date(b.createdAt).getTime();
            }

            if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
            if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
            return 0;
          });

          const totalPages = Math.ceil(sorted.length / itemsPerPage);
          const startIndex = (currentPage - 1) * itemsPerPage;
          const paginated = sorted.slice(startIndex, startIndex + itemsPerPage);

          if (filtered.length === 0) {
            return (
              <div className="p-16 text-center text-slate-400 font-medium">
                No projects found matching your search.
              </div>
            );
          }

          return (
            <div className="flex flex-col">
              {/* Interactive Header Row */}
              <div className="hidden md:flex items-center px-5 py-3 bg-slate-50/80 border-b border-slate-100 backdrop-blur-sm sticky top-0 z-10">
                  <div className="w-8 shrink-0"></div>
                  <div className="flex-grow px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-brand-primary transition-colors flex items-center gap-1 group" onClick={() => { setSortBy('name'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>
                      Project Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                  </div>
                  <div className="hidden lg:flex items-center gap-6 px-4 mx-2">
                       <div className="w-40 text-[10px] font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-brand-primary" onClick={() => { setSortBy('progress'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>Progress</div>
                       <div className="w-24 text-[10px] font-black text-slate-500 uppercase tracking-widest">Tasks</div>
                       <div className="w-28 text-[10px] font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:text-brand-primary" onClick={() => { setSortBy('dueDate'); setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc'); }}>Deadline</div>
                  </div>
                  <div className="w-[120px] text-[10px] font-black text-slate-500 uppercase tracking-widest text-right pr-2">Status</div>
                  <div className="w-[88px] shrink-0"></div>
              </div>

              <div className="divide-y divide-slate-100">
                {paginated.map(project => (
                  <div key={project.id} className="group flex items-center px-5 py-4 border-b border-slate-100 transition-all hover:bg-slate-50/80 bg-white cursor-pointer" onClick={() => navigate(`/projects/${project.id}`)}>
                    <div className="w-8 h-8 rounded-lg bg-brand-primary/10 flex items-center justify-center text-brand-primary group-hover:bg-brand-primary group-hover:text-white transition-all">
                        <Layers size={16} />
                    </div>
                    <div className="flex-grow flex flex-col min-w-0 px-4">
                        <span className="font-bold text-slate-800 text-sm truncate group-hover:text-brand-primary transition-colors">{project.name}</span>
                        <p className="text-xs text-slate-500 truncate mt-0.5 font-medium">{project.description || 'No description provided'}</p>
                    </div>

                    <div className="hidden lg:flex items-center gap-6 px-4 border-x border-slate-50 mx-2">
                        <div className="w-40 space-y-1.5">
                            <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase tracking-tighter">
                                <span>{project.progress ?? project.stats?.progress ?? 0}% Complete</span>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                <div 
                                    className="bg-brand-primary h-full rounded-full transition-all duration-1000" 
                                    style={{ width: `${project.progress ?? project.stats?.progress ?? 0}%` }}
                                ></div>
                            </div>
                        </div>
                        <div className="w-24">
                             <span className="text-xs font-bold text-slate-600">{project.completedTasks || 0}/{project.totalTasks || 0}</span>
                             <span className="text-[9px] text-slate-400 block font-black uppercase tracking-tighter">Tasks Done</span>
                        </div>
                        <div className="w-28 flex items-center gap-2 text-slate-600 text-xs font-bold">
                            <Calendar size={13} className="text-slate-400" />
                            {project.dueDate ? new Date(project.dueDate).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : 'No Date'}
                        </div>
                    </div>

                    <div className="flex items-center gap-4 ml-auto shrink-0">
                        <div onClick={(e) => e.stopPropagation()}>
                            <StatusDropdown 
                                value={project.status || 'Not Started'} 
                                type="project"
                                onChange={(newStatus) => handleProjectStatusChange(project.id, newStatus)}
                                size="xs"
                            />
                        </div>
                        <button className="p-2 text-slate-300 hover:text-brand-primary transition-colors">
                            <ChevronRight size={20} />
                        </button>
                    </div>
                  </div>
                ))}
              </div>

                {/* Pagination Controls */}
                {(totalPages > 1 || itemsPerPage !== 12) && (
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 p-5 bg-slate-50/50 border-t border-slate-100">
                        <div className="flex items-center gap-3">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Show</span>
                            <select 
                                value={itemsPerPage} 
                                onChange={(e) => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }}
                                className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-black text-slate-700 outline-none cursor-pointer shadow-sm"
                            >
                                <option value={6}>6</option>
                                <option value={12}>12</option>
                                <option value={24}>24</option>
                            </select>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">per page</span>
                        </div>

                        {totalPages > 1 && (
                            <div className="flex items-center gap-2">
                                <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-brand-primary disabled:opacity-30 transition-all"><ChevronLeft size={16} /></button>
                                <div className="flex items-center gap-1.5 mx-2">
                                    {[...Array(totalPages)].map((_, i) => (
                                        <button key={i} onClick={() => setCurrentPage(i + 1)} className={`w-9 h-9 rounded-xl font-black text-xs transition-all ${currentPage === i + 1 ? 'bg-brand-primary text-white shadow-xl shadow-brand-primary/30' : 'bg-white text-slate-600 border border-slate-200'}`}>{i + 1}</button>
                                    ))}
                                </div>
                                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-brand-primary disabled:opacity-30 transition-all"><ChevronRight size={16} /></button>
                            </div>
                        )}
                    </div>
                )}
            </div>
          );
        })()}
      </div>
    </DashboardLayout>
  );
};

export default ProjectList;
