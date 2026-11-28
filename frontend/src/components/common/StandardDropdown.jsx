import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

const StandardDropdown = ({ 
  value, 
  onChange, 
  options, 
  label = '', 
  variant = 'default', // 'default', 'status', 'priority'
  size = 'md',
  disabled = false,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value) || options[0];

  const sizeClasses = {
    xs: 'px-2 py-0.5 text-[10px] h-6',
    sm: 'px-2.5 py-1 text-xs h-8',
    md: 'px-3 py-1.5 text-sm h-10',
    lg: 'px-4 py-2 text-base h-12'
  };

  const variantClasses = {
    default: 'bg-white border-slate-200 text-slate-700 hover:border-brand-primary/50',
    status: `${selectedOption?.bg || 'bg-slate-50'} ${selectedOption?.border || 'border-slate-200'} ${selectedOption?.text || 'text-slate-700'}`,
    priority: `${selectedOption?.bg || 'bg-white'} ${selectedOption?.border || 'border-slate-200'} ${selectedOption?.text || 'text-slate-700'}`
  };

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      {label && <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">{label}</label>}
      
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center justify-between gap-2 rounded-xl border font-bold transition-all duration-200
          ${sizeClasses[size]} 
          ${variantClasses[variant]}
          ${isOpen ? 'ring-4 ring-brand-primary/10 border-brand-primary z-20' : ''}
          disabled:opacity-50 disabled:cursor-not-allowed
        `}
      >
        <div className="flex items-center gap-2 truncate">
          {selectedOption?.dot && <div className={`w-2 h-2 rounded-full ${selectedOption.dot}`} />}
          <span className="truncate">{selectedOption?.label || value}</span>
        </div>
        <ChevronDown size={14} className={`shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : 'text-slate-400'}`} />
      </button>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 min-w-[160px] bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-1.5">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`
                  w-full flex items-center justify-between px-3 py-2 text-sm rounded-xl transition-colors
                  ${value === option.value ? 'bg-brand-primary/5 text-brand-primary' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                `}
              >
                <div className="flex items-center gap-2.5">
                  {option.dot && <div className={`w-2 h-2 rounded-full ${option.dot}`} />}
                  <span className="font-semibold">{option.label}</span>
                </div>
                {value === option.value && <Check size={14} className="text-brand-primary" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StandardDropdown;
