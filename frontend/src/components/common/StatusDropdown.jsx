import React from 'react';
import StandardDropdown from './StandardDropdown';

const statusConfigs = {
  task: [
    { value: 'Not Started', label: 'Not Started', bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200', dot: 'bg-slate-400' },
    { value: 'Pending', label: 'Pending', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
    { value: 'Approved', label: 'Approved', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
    { value: 'In Progress', label: 'In Progress', bg: 'bg-brand-primary/10', text: 'text-brand-primary', border: 'border-brand-primary/30', dot: 'bg-brand-primary' },
    { value: 'On Hold', label: 'On Hold', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500' },
    { value: 'Completed', label: 'Completed', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
    { value: 'Canceled', label: 'Canceled', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500' }
  ],
  project: [
    { value: 'Not Started', label: 'Not Started', bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200', dot: 'bg-slate-400' },
    { value: 'Pending', label: 'Pending', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
    { value: 'In Progress', label: 'In Progress', bg: 'bg-brand-primary/10', text: 'text-brand-primary', border: 'border-brand-primary/30', dot: 'bg-brand-primary' },
    { value: 'On Hold', label: 'On Hold', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500' },
    { value: 'Completed', label: 'Completed', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' }
  ]
};

const StatusDropdown = ({ value, onChange, type = 'task', size = 'sm', disabled = false, className = '' }) => {
  const options = statusConfigs[type] || statusConfigs.task;

  return (
    <StandardDropdown
      value={value}
      onChange={onChange}
      options={options}
      variant="status"
      size={size}
      disabled={disabled}
      className={className}
    />
  );
};

export default StatusDropdown;
