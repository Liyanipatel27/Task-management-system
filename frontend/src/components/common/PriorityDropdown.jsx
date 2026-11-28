import React from 'react';
import StandardDropdown from './StandardDropdown';

const priorityOptions = [
  { value: 'Low', label: 'Low', bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-200', dot: 'bg-slate-400' },
  { value: 'Medium', label: 'Medium', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
  { value: 'High', label: 'High', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500' },
  { value: 'Urgent', label: 'Urgent', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-600' }
];

const PriorityDropdown = ({ value, onChange, size = 'sm', disabled = false, className = '' }) => {
  return (
    <StandardDropdown
      value={value}
      onChange={onChange}
      options={priorityOptions}
      variant="priority"
      size={size}
      disabled={disabled}
      className={className}
    />
  );
};

export default PriorityDropdown;
