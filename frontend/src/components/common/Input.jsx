import React from 'react';

const Input = ({ label, name, type = 'text', value, onChange, placeholder = '', error = '', required = false, className = '' }) => {
  return (
    <div className={`w-full ${className}`}>
      {label && (
        <label htmlFor={name} className="block text-sm font-black text-slate-800 mb-1.5 uppercase tracking-tight">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className={`w-full px-4 py-2.5 bg-slate-50/80 border ${error ? 'border-red-400 focus:ring-red-500/20' : 'border-slate-200 focus:border-brand-primary focus:ring-brand-primary/20'} rounded-xl focus:ring-2 focus:bg-white outline-none transition-colors duration-200 text-slate-800 text-sm placeholder:text-slate-400`}
      />
      {error && <p className="mt-1.5 text-xs font-medium text-red-500">{error}</p>}
    </div>
  );
};

export default Input;
