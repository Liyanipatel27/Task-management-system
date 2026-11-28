import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, X, Check } from 'lucide-react';

const MultiSelect = ({ 
  label, 
  placeholder = "Select or Search...", 
  options = [], 
  selectedIds = [], 
  onChange, 
  color = "indigo" 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  const accentMap = {
    indigo: { selected: "text-brand-primary bg-brand-primary/10 border-brand-primary/30", badge: "bg-brand-primary text-white", focus: "border-brand-primary ring-2 ring-brand-primary/20" },
    amber:  { selected: "text-amber-600 bg-amber-50 border-amber-200",   badge: "bg-amber-500 text-white",  focus: "border-amber-500 ring-2 ring-amber-500/20" }
  };
  const accent = accentMap[color] || accentMap.indigo;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt => 
    opt.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleOption = (id) => {
    const updated = selectedIds.includes(id)
      ? selectedIds.filter(item => item !== id)
      : [...selectedIds, id];
    onChange(updated);
  };

  return (
    <div className="space-y-1.5 relative" ref={dropdownRef}>
      {label && <label className="text-sm font-medium text-slate-700 block">{label}</label>}
      
      {/* Trigger */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full min-h-[44px] px-4 py-2.5 bg-slate-50/80 border rounded-xl cursor-pointer flex items-center justify-between transition-colors duration-200 hover:bg-white ${isOpen ? accent.focus : 'border-slate-200 hover:border-slate-300'}`}
      >
        <div className="flex flex-wrap gap-1.5 flex-grow">
          {selectedIds.length === 0 ? (
            <span className="text-sm text-slate-400">{placeholder}</span>
          ) : (
            selectedIds.slice(0, 3).map(id => {
              const opt = options.find(o => o.id === id);
              return (
                <div key={id} className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-medium ${accent.badge}`}>
                  {opt?.name}
                  <button onClick={(e) => { e.stopPropagation(); toggleOption(id); }} className="hover:opacity-70"><X size={12} /></button>
                </div>
              );
            })
          )}
          {selectedIds.length > 3 && (
            <span className="text-xs font-medium text-slate-500 px-2 py-0.5 bg-slate-100 rounded-lg">+{selectedIds.length - 3} more</span>
          )}
        </div>
        <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 shrink-0 ml-2 ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      <p className="text-xs text-slate-400 ml-1">Click to select one or more members</p>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-[100] top-[calc(100%+4px)] left-0 w-full bg-white rounded-xl border border-slate-200 shadow-lg p-3">
          <div className="relative mb-2">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search..."
              className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm outline-none focus:bg-white focus:border-indigo-300 transition-colors"
            />
          </div>
          
          <div className="max-h-[200px] overflow-y-auto custom-scrollbar space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-400">No results found</div>
            ) : (
              filteredOptions.map(opt => {
                const isSelected = selectedIds.includes(opt.id);
                const roleColors = {
                  Admin: 'bg-rose-100 text-rose-700',
                  Manager: 'bg-brand-primary/20 text-brand-primary',
                  Employee: 'bg-emerald-100 text-emerald-700'
                };
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleOption(opt.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors text-sm ${isSelected ? accent.selected : 'hover:bg-slate-50 text-slate-600'}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{opt.name}</span>
                      {opt.role && <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${roleColors[opt.role] || 'bg-slate-100 text-slate-600'}`}>{opt.role}</span>}
                    </div>
                    {isSelected && <Check size={14} className="shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiSelect;
