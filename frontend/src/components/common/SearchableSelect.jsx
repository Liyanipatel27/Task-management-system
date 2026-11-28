import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, X, Check } from 'lucide-react';

/**
 * SearchableSelect Component
 * @param {string} label - Label for the field
 * @param {string} placeholder - Placeholder text
 * @param {Array} options - Array of objects to select from
 * @param {string|number|Array} value - Currently selected ID(s)
 * @param {function} onChange - Callback when selection changes
 * @param {boolean} multiple - Whether to allow multiple selections
 * @param {string} searchField - Field to use for searching (default: 'name' or 'title')
 * @param {function} renderOption - Custom function to render each option in the list
 * @param {function} renderValue - Custom function to render the selected value in the trigger
 */
const SearchableSelect = ({ 
  label, 
  placeholder = "Select or Search...", 
  options = [], 
  value, 
  onChange, 
  multiple = false,
  searchField = 'title',
  renderOption,
  renderValue,
  color = "brand"
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  const accentMap = {
    brand:  { selected: "text-brand-primary bg-brand-primary/5 border-brand-primary/20", badge: "bg-brand-primary text-white", focus: "border-brand-primary ring-2 ring-brand-primary/20", text: "text-brand-primary" },
    indigo: { selected: "text-brand-primary bg-brand-primary/10 border-brand-primary/30", badge: "bg-brand-primary text-white", focus: "border-brand-primary ring-2 ring-brand-primary/20", text: "text-brand-primary" },
    amber:  { selected: "text-amber-600 bg-amber-50 border-amber-200",   badge: "bg-amber-500 text-white",  focus: "border-amber-500 ring-2 ring-amber-500/20", text: "text-amber-600" }
  };
  const accent = accentMap[color] || accentMap.indigo;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt => {
    const sValue = opt[searchField] || opt.name || opt.title || '';
    return sValue.toString().toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleSelect = (id) => {
    if (multiple) {
      const currentValues = Array.isArray(value) ? value : [];
      const updated = currentValues.includes(id)
        ? currentValues.filter(v => v !== id)
        : [...currentValues, id];
      onChange(updated);
    } else {
      onChange(id === value ? '' : id);
      setIsOpen(false);
      setSearchTerm('');
    }
  };

  const getSelectedOptions = () => {
    if (multiple) {
      return options.filter(opt => (Array.isArray(value) ? value : []).includes(opt.id));
    }
    return options.find(opt => opt.id === value);
  };

  const selected = getSelectedOptions();

  return (
    <div className="space-y-1.5 relative" ref={dropdownRef}>
      {label && <label className="text-sm font-medium text-slate-700 block">{label}</label>}
      
      {/* Trigger */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full min-h-[44px] px-4 py-2.5 bg-slate-50/80 border rounded-xl cursor-pointer flex items-center justify-between transition-all duration-200 hover:bg-white ${isOpen ? accent.focus : 'border-slate-200 hover:border-slate-300'}`}
      >
        <div className="flex flex-wrap gap-1.5 flex-grow truncate mr-2">
          {(!value || (multiple && value.length === 0)) ? (
            <span className="text-sm text-slate-400">{placeholder}</span>
          ) : multiple ? (
            selected.slice(0, 2).map(opt => (
              <div key={opt.id} className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-medium ${accent.badge}`}>
                {renderValue ? renderValue(opt) : (opt[searchField] || opt.name || opt.title)}
                <button onClick={(e) => { e.stopPropagation(); handleSelect(opt.id); }} className="hover:opacity-70"><X size={12} /></button>
              </div>
            ))
          ) : selected ? (
            <span className="text-sm font-medium text-slate-700 truncate">
              {renderValue ? renderValue(selected) : (selected[searchField] || selected.name || selected.title)}
            </span>
          ) : (
            <span className="text-sm text-slate-400">{placeholder}</span>
          )}
          {multiple && selected.length > 2 && (
            <span className="text-xs font-medium text-slate-500 px-2 py-0.5 bg-slate-100 rounded-lg">+{selected.length - 2} more</span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
            {value && !multiple && (
                <button 
                  onClick={(e) => { e.stopPropagation(); onChange(''); }}
                  className="p-1 text-slate-300 hover:text-slate-500 rounded-full transition-colors"
                >
                    <X size={14} />
                </button>
            )}
            <ChevronDown size={16} className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-[101] top-[calc(100%+4px)] left-0 w-full bg-white rounded-xl border border-slate-200 shadow-2xl p-3 animate-in fade-in zoom-in duration-200">
          <div className="relative mb-3">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Start typing to filter..."
              className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-sm outline-none focus:bg-white focus:border-indigo-300 transition-all font-medium"
            />
          </div>
          
          <div className="max-h-[250px] overflow-y-auto custom-scrollbar space-y-1 pr-1">
            {filteredOptions.length === 0 ? (
              <div className="py-10 text-center">
                  <div className="text-slate-300 mb-2 font-black uppercase tracking-widest text-[10px]">No matches found</div>
                  <p className="text-xs text-slate-400 px-4">Try a different search term or check if the item exists.</p>
              </div>
            ) : (
              filteredOptions.map(opt => {
                const isSelected = multiple 
                    ? (Array.isArray(value) && value.includes(opt.id))
                    : value === opt.id;
                
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelect(opt.id)}
                    className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-left transition-all text-sm group ${isSelected ? accent.selected : 'hover:bg-slate-50 active:bg-slate-100'}`}
                  >
                    <div className="flex-grow min-w-0 pr-2">
                       {renderOption ? renderOption(opt, isSelected) : (
                           <span className={`font-medium block truncate ${isSelected ? accent.text : 'text-slate-700 group-hover:text-slate-900'}`}>
                               {opt[searchField] || opt.name || opt.title}
                           </span>
                       )}
                    </div>
                    {isSelected && <Check size={16} className={`shrink-0 ${accent.text}`} strokeWidth={3} />}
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

export default SearchableSelect;
