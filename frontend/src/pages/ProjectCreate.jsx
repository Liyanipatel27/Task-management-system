import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProjectAPI } from '../services/api';
import DashboardLayout from '../components/layout/DashboardLayout';
import Input from '../components/common/Input';
import Button from '../components/common/Button';

const ProjectCreate = () => {
  const [formData, setFormData] = useState({ name: '', description: '', startDate: '', dueDate: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name) {
      setError('Project name is required.');
      return;
    }

    setLoading(true);
    try {
      await createProjectAPI(formData);
      setSuccessMsg('Project created successfully! Redirecting...');
      setTimeout(() => navigate('/projects'), 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create project. Check your permissions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto">
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2.5">
             <svg className="w-6 h-6 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
             </svg>
             New Project
          </h2>
          
          {error && <div className="mb-5 p-3 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm font-medium">{error}</div>}
          {successMsg && <div className="mb-5 p-3 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100 text-sm font-medium">{successMsg}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input 
              label="Project Name" 
              name="name" 
              value={formData.name} 
              onChange={handleChange} 
              required 
              placeholder="e.g., Q3 Analytics Dashboard" 
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="4"
                className="w-full px-4 py-3 bg-slate-50/80 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary outline-none transition-colors text-sm resize-y placeholder:text-slate-400"
                placeholder="Describe the project objectives and scope..."
              ></textarea>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Start Date</label>
                <input 
                  type="date" 
                  name="startDate" 
                  value={formData.startDate} 
                  onChange={handleChange} 
                  className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer" 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date</label>
                <input 
                  type="date" 
                  name="dueDate" 
                  value={formData.dueDate} 
                  onChange={handleChange} 
                  className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary cursor-pointer" 
                />
              </div>
            </div>

            <div className="pt-5 border-t border-slate-100 flex justify-end gap-3">
              <Button type="button" variant="ghost" color="gray" onClick={() => navigate('/projects')}>Cancel</Button>
               <Button type="submit" disabled={loading} color="brand">
                {loading ? 'Creating...' : 'Create Project'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProjectCreate;
