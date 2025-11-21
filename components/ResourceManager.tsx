import React, { useState, useEffect, useMemo } from 'react';
import { Teacher, Subject, StaffType } from '../types';
import { Plus, Trash2, BookOpen, User, Filter, Clock, List as ListIcon, CheckCircle2, XCircle, CalendarDays, AlertCircle, Users, Pencil, Save, X, Link as LinkIcon, Briefcase, StickyNote, AlertTriangle } from 'lucide-react';
import { DEPARTMENTS, BATCHES, STAFF_TYPES, WORKLOAD_LIMITS, COLORS } from '../constants';

interface ResourceManagerProps {
  type: 'TEACHER' | 'SUBJECT';
  items: Teacher[] | Subject[];
  onAdd: (item: any) => void;
  onDelete: (id: string) => void;
  onUpdate?: (item: any) => void;
  subjectsForLookup?: Subject[]; // New prop to lookup subjects for specialty
}

export const ResourceManager: React.FC<ResourceManagerProps> = ({ type, items, onAdd, onDelete, onUpdate, subjectsForLookup = [] }) => {
  const [newItem, setNewItem] = useState<any>(
    type === 'TEACHER' 
      ? { name: '', specialty: '', color: '#60A5FA', unavailable: '', staffType: StaffType.FULL_TIME, notes: '' }
      : { name: '', code: '', credits: 3, department: DEPARTMENTS[0], batch: BATCHES[0], prerequisites: '' }
  );
  
  const [filterDepartment, setFilterDepartment] = useState<string>('ALL');
  const [filterBatch, setFilterBatch] = useState<string>('ALL');
  const [filterSpecialty, setFilterSpecialty] = useState<string>('ALL');
  const [filterStaffType, setFilterStaffType] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'LIST' | 'AVAILABILITY'>('LIST');
  const [isFormOpen, setIsFormOpen] = useState(false);
  
  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});

  // Reset view mode when switching types
  useEffect(() => {
    setViewMode('LIST');
    setEditingId(null);
    setIsFormOpen(false);
  }, [type]);

  // Helper to get subjects filtered by department
  const getSubjectsByDept = (dept: string) => {
      return subjectsForLookup.filter(s => s.department === dept);
  };

  const handleAdd = () => {
    const id = Math.random().toString(36).substr(2, 9);
    
    let itemToAdd = { ...newItem, id };

    if (type === 'TEACHER') {
        // Automatically assign a unique color
        const usedColors = new Set((items as Teacher[]).map(t => t.color));
        const nextColor = COLORS.find(c => !usedColors.has(c)) || COLORS[Math.floor(Math.random() * COLORS.length)];
        itemToAdd.color = nextColor;
    }

    onAdd(itemToAdd);
    
    // Reset
    setNewItem(type === 'TEACHER' 
      ? { name: '', specialty: '', color: '#60A5FA', unavailable: '', staffType: StaffType.FULL_TIME, notes: '' }
      : { name: '', code: '', credits: 3, department: DEPARTMENTS[0], batch: BATCHES[0], prerequisites: '' }
    );
  };

  const startEdit = (item: any) => {
      setEditingId(item.id);
      setEditForm({ ...item });
  };

  const cancelEdit = () => {
      setEditingId(null);
      setEditForm({});
  };

  const saveEdit = () => {
      if (onUpdate) {
          onUpdate(editForm);
      }
      setEditingId(null);
      setEditForm({});
  };

  // Toggle availability directly from the matrix
  const toggleDayAvailability = (teacher: Teacher, dayShort: string) => {
      if (!onUpdate) return;

      const current = teacher.unavailable || "";
      const isUnavailable = current.toLowerCase().includes(dayShort.toLowerCase());
      
      let newUnavailable = "";
      if (isUnavailable) {
           // Remove the day
           const days = current.split(',').map(d => d.trim()).filter(d => !d.toLowerCase().includes(dayShort.toLowerCase()));
           newUnavailable = days.join(', ');
      } else {
          // Add the day
          newUnavailable = current ? `${current}, ${dayShort}` : dayShort;
          // Clean up leading comma if current was empty string but technically falsy check passed odd
          if (newUnavailable.startsWith(', ')) newUnavailable = newUnavailable.substring(2);
      }

      onUpdate({ ...teacher, unavailable: newUnavailable });
  };

  // Extract unique specialties for the filter dropdown
  const specialties = type === 'TEACHER' 
    ? Array.from(new Set((items as Teacher[]).map(t => t.specialty))).sort() 
    : [];

  const filteredItems = items.filter((item: any) => {
      if (type === 'SUBJECT') {
          const deptMatch = filterDepartment === 'ALL' || item.department === filterDepartment;
          const batchMatch = filterBatch === 'ALL' || item.batch === filterBatch;
          return deptMatch && batchMatch;
      }
      if (type === 'TEACHER') {
          const specialtyMatch = filterSpecialty === 'ALL' || item.specialty === filterSpecialty;
          const typeMatch = filterStaffType === 'ALL' || item.staffType === filterStaffType;
          return specialtyMatch && typeMatch;
      }
      return true;
  });

  // Helper to check if a day is mentioned in unavailability string
  const checkAvailability = (unavailableStr: string | undefined, dayShort: string) => {
      if (!unavailableStr) return 'AVAILABLE';
      // Simple keyword matching for "Mon", "Tue", etc.
      if (unavailableStr.toLowerCase().includes(dayShort.toLowerCase())) return 'UNAVAILABLE';
      return 'AVAILABLE';
  };

  // Helper validation for prerequisites
  const validatePrerequisites = (prereqStr: string, currentSubjectId?: string) => {
      if (!prereqStr || type !== 'SUBJECT') return null;
      const codes = prereqStr.split(',').map(s => s.trim()).filter(s => s);
      if (codes.length === 0) return null;

      const subjects = items as Subject[];
      const invalid: string[] = [];
      const selfReference = codes.some(c => {
          const current = subjects.find(s => s.id === currentSubjectId);
          return current && (c.toLowerCase() === current.code.toLowerCase() || c.toLowerCase() === current.name.toLowerCase());
      });

      codes.forEach(code => {
          // Check if code exists in subject list (name or code)
          // Exclude self if editing
          const exists = subjects.find(s => 
              (s.code.toLowerCase() === code.toLowerCase() || s.name.toLowerCase() === code.toLowerCase()) && 
              s.id !== currentSubjectId
          );
          if (!exists) invalid.push(code);
      });

      if (selfReference) return { type: 'error', message: "Circular dependency: Subject cannot be its own prerequisite." };
      if (invalid.length > 0) return { type: 'warning', message: `Subjects not found: ${invalid.join(', ')}` };
      
      return { type: 'success', message: "All prerequisites valid." };
  };

  const weekDays = [
      { label: 'Mon', key: 'Mon' },
      { label: 'Tue', key: 'Tue' },
      { label: 'Wed', key: 'Wed' },
      { label: 'Thu', key: 'Thu' },
      { label: 'Fri', key: 'Fri' },
      { label: 'Sat', key: 'Sat' },
      { label: 'Sun', key: 'Sun' }
  ];

  const getStaffTypeColor = (type: StaffType) => {
      switch(type) {
          case StaffType.COORDINATOR: return 'bg-purple-100 text-purple-700 border-purple-200';
          case StaffType.VISITING: return 'bg-orange-100 text-orange-700 border-orange-200';
          case StaffType.FULL_TIME: return 'bg-indigo-100 text-indigo-700 border-indigo-200';
          default: return 'bg-slate-100 text-slate-700 border-slate-200';
      }
  };

  const getWorkloadLimitLabel = (type: StaffType) => {
      const limit = WORKLOAD_LIMITS[type];
      return limit ? `Max ${limit}h/week` : 'Flexible hours';
  };

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      {/* Shared Datalist for Batch Suggestions */}
      <datalist id="batch-options">
        {BATCHES.map(b => <option key={b} value={b} />)}
      </datalist>

      <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
        <div>
            <h1 className="text-3xl font-bold text-slate-900 font-display">
            {type === 'TEACHER' ? 'Lecturer Management' : 'Subject Management'}
            </h1>
            <p className="text-slate-500 mt-1">Manage the resources and constraints for BCAS Campus.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
            {/* Quick Add Button - Only in List View */}
            {viewMode === 'LIST' && (
                <button
                    onClick={() => setIsFormOpen(!isFormOpen)}
                    className={`
                        flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all shadow-sm
                        ${isFormOpen 
                            ? 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200' 
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-200 hover:shadow-indigo-300 hover:-translate-y-0.5'}
                    `}
                >
                    <Plus size={18} className={`transition-transform duration-300 ${isFormOpen ? 'rotate-45' : ''}`} />
                    {isFormOpen ? 'Close' : 'Quick Add'}
                </button>
            )}

            {type === 'SUBJECT' && (
                <>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
                        <Filter size={18} className="text-slate-400 ml-2" />
                        <select 
                            value={filterDepartment}
                            onChange={(e) => setFilterDepartment(e.target.value)}
                            className="bg-transparent text-sm font-medium text-slate-700 outline-none cursor-pointer pr-2"
                        >
                            <option value="ALL">All Departments</option>
                            {DEPARTMENTS.map(dept => (
                                <option key={dept} value={dept}>{dept}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
                        <Users size={18} className="text-slate-400 ml-2" />
                        <select 
                            value={filterBatch}
                            onChange={(e) => setFilterBatch(e.target.value)}
                            className="bg-transparent text-sm font-medium text-slate-700 outline-none cursor-pointer pr-2"
                        >
                            <option value="ALL">All Batches</option>
                            {BATCHES.map(b => (
                                <option key={b} value={b}>{b}</option>
                            ))}
                        </select>
                    </div>
                </>
            )}

            {type === 'TEACHER' && (
                <>
                    {/* View Toggle */}
                    <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-inner">
                        <button 
                            onClick={() => setViewMode('LIST')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${viewMode === 'LIST' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <ListIcon size={16} />
                            List
                        </button>
                        <button 
                            onClick={() => setViewMode('AVAILABILITY')}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${viewMode === 'AVAILABILITY' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                            <CalendarDays size={16} />
                            Availability
                        </button>
                    </div>

                    {/* Filter Specialty */}
                    <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
                        <Filter size={18} className="text-slate-400 ml-2" />
                        <select 
                            value={filterSpecialty}
                            onChange={(e) => setFilterSpecialty(e.target.value)}
                            className="bg-transparent text-sm font-medium text-slate-700 outline-none cursor-pointer pr-2"
                        >
                            <option value="ALL">All Specialties</option>
                            {specialties.map(spec => (
                                <option key={spec} value={spec}>{spec}</option>
                            ))}
                        </select>
                    </div>

                    {/* Filter Staff Type */}
                    <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-slate-200 shadow-sm">
                        <Briefcase size={18} className="text-slate-400 ml-2" />
                        <select 
                            value={filterStaffType}
                            onChange={(e) => setFilterStaffType(e.target.value)}
                            className="bg-transparent text-sm font-medium text-slate-700 outline-none cursor-pointer pr-2"
                        >
                            <option value="ALL">All Staff Types</option>
                            {STAFF_TYPES.map(st => (
                                <option key={st} value={st}>{st}</option>
                            ))}
                        </select>
                    </div>
                </>
            )}
        </div>
      </header>

      {/* Matrix View for Availability */}
      {type === 'TEACHER' && viewMode === 'AVAILABILITY' ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in">
              <div className="overflow-x-auto">
                  <table className="w-full min-w-[800px]">
                      <thead>
                          <tr className="bg-slate-50 border-b border-slate-200">
                              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-[250px]">Lecturer</th>
                              {weekDays.map(day => (
                                  <th key={day.key} className="px-4 py-4 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">{day.label}</th>
                              ))}
                              <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-[200px]">Notes</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {filteredItems.length === 0 && (
                              <tr>
                                  <td colSpan={9} className="px-6 py-12 text-center text-slate-400">No lecturers found matching the filter.</td>
                              </tr>
                          )}
                          {filteredItems.map((teacher: Teacher) => (
                              <tr key={teacher.id} className="hover:bg-slate-50/80 transition-colors group">
                                  <td className="px-6 py-4">
                                      <div className="flex items-center gap-3">
                                          <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0 text-white shadow-sm" style={{ backgroundColor: teacher.color }}>
                                              {teacher.name.charAt(0)}
                                          </div>
                                          <div>
                                              <div className="font-bold text-slate-800">{teacher.name}</div>
                                              <div className="text-xs text-slate-500 flex flex-col">
                                                  <span>{teacher.specialty}</span>
                                                  <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider w-fit ${getStaffTypeColor(teacher.staffType)}`}>
                                                      {teacher.staffType}
                                                  </span>
                                              </div>
                                          </div>
                                      </div>
                                  </td>
                                  {weekDays.map(day => {
                                      const status = checkAvailability(teacher.unavailable, day.key);
                                      return (
                                          <td 
                                            key={day.key} 
                                            className="px-4 py-4 text-center cursor-pointer hover:bg-slate-100/50 transition-colors select-none"
                                            onClick={() => toggleDayAvailability(teacher, day.key)}
                                            title={`Click to toggle ${day.label} availability`}
                                          >
                                              {status === 'AVAILABLE' ? (
                                                  <div className="inline-flex flex-col items-center gap-1 group/indicator">
                                                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-sm group-hover/indicator:bg-emerald-200 transition-colors">
                                                          <CheckCircle2 size={18} />
                                                      </div>
                                                  </div>
                                              ) : (
                                                  <div className="inline-flex flex-col items-center gap-1">
                                                      <div className="w-8 h-8 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shadow-sm hover:bg-red-200 transition-colors">
                                                          <XCircle size={18} />
                                                      </div>
                                                  </div>
                                              )}
                                          </td>
                                      );
                                  })}
                                  <td className="px-6 py-4">
                                      {teacher.unavailable ? (
                                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-100 text-xs font-medium max-w-[200px] truncate">
                                              <AlertCircle size={12} />
                                              {teacher.unavailable}
                                          </span>
                                      ) : (
                                          <span className="text-xs text-slate-400 italic">Full Availability</span>
                                      )}
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          </div>
      ) : (
        /* Split View (Add Form + List) */
        <div className={`grid grid-cols-1 ${isFormOpen ? 'lg:grid-cols-3' : ''} gap-8`}>
            {/* Add Form - Conditionally Rendered */}
            {isFormOpen && (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm h-fit sticky top-6 animate-fade-in slide-in-from-top-4 duration-300">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 font-display">
                        <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                        <Plus size={18} />
                        </div>
                        Add New {type === 'TEACHER' ? 'Lecturer' : 'Subject'}
                    </h3>
                    
                    <div className="space-y-4">
                        <div>
                        <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Name</label>
                        <input 
                            value={newItem.name}
                            onChange={(e) => setNewItem({...newItem, name: e.target.value})}
                            className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm transition-all bg-slate-50 focus:bg-white"
                            placeholder={type === 'TEACHER' ? "Dr. Smith" : "Advanced Math"}
                        />
                        </div>
                        
                        {type === 'TEACHER' ? (
                        <>
                            <div>
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Specialty (Subject)</label>
                                <div className="relative mt-1">
                                    <select
                                        value={newItem.specialty}
                                        onChange={(e) => setNewItem({...newItem, specialty: e.target.value})}
                                        className="w-full px-3 py-3 border border-slate-200 rounded-xl text-sm text-slate-600 outline-none focus:border-indigo-500 appearance-none bg-slate-50 focus:bg-white transition-all"
                                    >
                                        <option value="">Select Specialty</option>
                                        {DEPARTMENTS.map(dept => {
                                            const deptSubjects = getSubjectsByDept(dept);
                                            if (deptSubjects.length === 0) return null;
                                            return (
                                                <optgroup key={dept} label={dept}>
                                                    {deptSubjects.map(s => (
                                                        <option key={s.id} value={s.name}>{s.name}</option>
                                                    ))}
                                                </optgroup>
                                            );
                                        })}
                                    </select>
                                    <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-slate-400">
                                        <BookOpen size={14} />
                                    </div>
                                </div>
                            </div>
                            <div>
                                <div className="flex justify-between items-baseline">
                                    <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Staff Type</label>
                                    <span className="text-[10px] font-bold text-indigo-600">
                                        {getWorkloadLimitLabel(newItem.staffType)}
                                    </span>
                                </div>
                                <div className="relative">
                                    <select 
                                        value={newItem.staffType}
                                        onChange={(e) => setNewItem({...newItem, staffType: e.target.value})}
                                        className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm appearance-none bg-slate-50 focus:bg-white transition-all"
                                    >
                                        {STAFF_TYPES.map(st => (
                                            <option key={st} value={st}>{st}</option>
                                        ))}
                                    </select>
                                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                                        <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                                    </div>
                                </div>
                            </div>
                            <div>
                            <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Unavailable Time</label>
                            <input 
                                value={newItem.unavailable}
                                onChange={(e) => setNewItem({...newItem, unavailable: e.target.value})}
                                className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm transition-all bg-slate-50 focus:bg-white"
                                placeholder="e.g. Mondays, Fridays 2pm+"
                                />
                                <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1">
                                    <AlertCircle size={10} />
                                    Used for visual availability matrix
                                </p>
                            </div>
                            <div>
                                <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Notes</label>
                                <textarea
                                value={newItem.notes}
                                onChange={(e) => setNewItem({...newItem, notes: e.target.value})}
                                className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm transition-all bg-slate-50 focus:bg-white resize-none"
                                rows={3}
                                placeholder="Additional comments..."
                                />
                            </div>
                        </>
                        ) : (
                        <>
                            <div>
                            <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Code</label>
                            <input 
                                value={newItem.code}
                                onChange={(e) => setNewItem({...newItem, code: e.target.value})}
                                className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm transition-all bg-slate-50 focus:bg-white"
                                placeholder="CS101"
                            />
                            </div>
                            <div>
                            <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Department</label>
                            <div className="relative">
                                <select 
                                    value={newItem.department}
                                    onChange={(e) => setNewItem({...newItem, department: e.target.value})}
                                    className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm appearance-none bg-slate-50 focus:bg-white transition-all"
                                >
                                    {DEPARTMENTS.map(dept => (
                                        <option key={dept} value={dept}>{dept}</option>
                                    ))}
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-500">
                                    <svg className="fill-current h-3 w-3" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                                </div>
                            </div>
                            </div>
                            <div>
                            <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Batch Cohort</label>
                            <div className="relative">
                                <input 
                                    list="batch-options"
                                    value={newItem.batch}
                                    onChange={(e) => setNewItem({...newItem, batch: e.target.value})}
                                    className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm transition-all bg-slate-50 focus:bg-white"
                                    placeholder="Select or Type Batch"
                                />
                            </div>
                            </div>
                            <div>
                            <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Credits</label>
                            <input 
                                type="number"
                                value={newItem.credits}
                                onChange={(e) => setNewItem({...newItem, credits: parseInt(e.target.value)})}
                                className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm transition-all bg-slate-50 focus:bg-white"
                            />
                            </div>
                            <div>
                            <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Prerequisites</label>
                            <input 
                                value={newItem.prerequisites}
                                onChange={(e) => setNewItem({...newItem, prerequisites: e.target.value})}
                                className="w-full mt-1 px-3 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm transition-all bg-slate-50 focus:bg-white"
                                placeholder="e.g. CS101, MATH101"
                            />
                            </div>
                        </>
                        )}

                        <button 
                        onClick={handleAdd}
                        disabled={!newItem.name}
                        className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-all disabled:opacity-50 shadow-lg shadow-indigo-200 active:scale-95 mt-4"
                        >
                        Add to Database
                        </button>
                    </div>
                </div>
            )}

            {/* List */}
            <div className={`${isFormOpen ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-4`}>
                {filteredItems.length === 0 && (
                    <div className="text-center py-16 bg-slate-50 rounded-[2rem] border border-dashed border-slate-200">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                            {type === 'TEACHER' ? <User size={24} /> : <BookOpen size={24} />}
                        </div>
                        <p className="text-slate-400 font-medium">No {type === 'TEACHER' ? 'lecturers' : 'subjects'} found.</p>
                    </div>
                )}
                {filteredItems.map((item: any) => (
                <div key={item.id} className={`flex items-center justify-between p-5 bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all group animate-fade-in ${editingId === item.id ? 'border-indigo-300 ring-2 ring-indigo-100' : 'border-slate-200'}`}>
                    <div className="flex items-center gap-5 w-full">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${type === 'TEACHER' ? '' : 'bg-blue-50 text-blue-600'}`} style={type === 'TEACHER' ? { backgroundColor: item.color || '#60A5FA', color: '#fff' } : {}}>
                        {type === 'TEACHER' ? <User size={22} /> : <BookOpen size={22} />}
                        </div>
                        
                        {/* Edit Mode */}
                        {editingId === item.id ? (
                            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input 
                                    value={editForm.name}
                                    onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                                    className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
                                    placeholder="Name"
                                />
                                {type === 'TEACHER' ? (
                                    <>
                                        {/* Inline Edit Specialty - Grouped Dropdown */}
                                        <div className="relative">
                                            <select
                                                value={editForm.specialty}
                                                onChange={(e) => setEditForm({...editForm, specialty: e.target.value})}
                                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 outline-none focus:border-indigo-500 appearance-none"
                                            >
                                                <option value="">Select Specialty</option>
                                                {DEPARTMENTS.map(dept => {
                                                    const deptSubjects = getSubjectsByDept(dept);
                                                    if (deptSubjects.length === 0) return null;
                                                    return (
                                                        <optgroup key={dept} label={dept}>
                                                            {deptSubjects.map(s => (
                                                                <option key={s.id} value={s.name}>{s.name}</option>
                                                            ))}
                                                        </optgroup>
                                                    );
                                                })}
                                            </select>
                                            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-slate-400">
                                                <BookOpen size={12} />
                                            </div>
                                        </div>

                                        <div className="relative">
                                            <div className="absolute right-0 top-0 text-[10px] text-indigo-500 font-bold pr-2 pt-1 pointer-events-none">
                                                {getWorkloadLimitLabel(editForm.staffType)}
                                            </div>
                                            <select 
                                                value={editForm.staffType}
                                                onChange={(e) => setEditForm({...editForm, staffType: e.target.value})}
                                                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 outline-none focus:border-indigo-500 appearance-none"
                                            >
                                                {STAFF_TYPES.map(st => (
                                                    <option key={st} value={st}>{st}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <input 
                                            value={editForm.unavailable}
                                            onChange={(e) => setEditForm({...editForm, unavailable: e.target.value})}
                                            className="sm:col-span-2 px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 outline-none focus:border-indigo-500"
                                            placeholder="Availability (e.g. Mon 10-12)"
                                        />
                                        <textarea
                                            value={editForm.notes}
                                            onChange={(e) => setEditForm({...editForm, notes: e.target.value})}
                                            className="sm:col-span-2 px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 outline-none focus:border-indigo-500 resize-none"
                                            rows={2}
                                            placeholder="Notes"
                                        />
                                    </>
                                ) : (
                                    <div className="flex gap-2 flex-col sm:flex-row sm:col-span-2">
                                        <div className="flex gap-2 w-full">
                                            <input 
                                                value={editForm.code}
                                                onChange={(e) => setEditForm({...editForm, code: e.target.value})}
                                                className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono font-bold text-slate-600 outline-none focus:border-indigo-500 w-24"
                                                placeholder="Code"
                                            />
                                            <input 
                                                type="number"
                                                value={editForm.credits}
                                                onChange={(e) => setEditForm({...editForm, credits: parseInt(e.target.value)})}
                                                className="px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 outline-none focus:border-indigo-500 w-20"
                                            />
                                            <div className="relative w-full">
                                                <select 
                                                    value={editForm.department}
                                                    onChange={(e) => setEditForm({...editForm, department: e.target.value})}
                                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 outline-none focus:border-indigo-500 appearance-none"
                                                >
                                                    {DEPARTMENTS.map(dept => (
                                                        <option key={dept} value={dept}>{dept}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="flex gap-2 flex-col sm:flex-row sm:col-span-2">
                                            <div className="relative w-full">
                                                <input 
                                                    list="batch-options"
                                                    value={editForm.batch}
                                                    onChange={(e) => setEditForm({...editForm, batch: e.target.value})}
                                                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 outline-none focus:border-indigo-500"
                                                    placeholder="Select or Type Batch"
                                                />
                                            </div>
                                            <div className="w-full">
                                                <input 
                                                    value={editForm.prerequisites}
                                                    onChange={(e) => setEditForm({...editForm, prerequisites: e.target.value})}
                                                    className={`w-full px-3 py-2 border rounded-lg text-sm text-slate-600 outline-none focus:border-indigo-500 ${validatePrerequisites(editForm.prerequisites, editForm.id)?.type === 'warning' ? 'border-amber-300' : 'border-slate-200'}`}
                                                    placeholder="Prerequisites"
                                                />
                                                {editForm.prerequisites && (
                                                    <div className={`mt-1 text-[9px] font-bold flex items-center gap-1 ${validatePrerequisites(editForm.prerequisites, editForm.id)?.type === 'warning' ? 'text-amber-600' : 'text-emerald-600'}`}>
                                                        {validatePrerequisites(editForm.prerequisites, editForm.id)?.type === 'warning' ? <AlertTriangle size={8} /> : <CheckCircle2 size={8} />}
                                                        {validatePrerequisites(editForm.prerequisites, editForm.id)?.message}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* Display Mode */
                            <div>
                                <h4 className="font-bold text-slate-800 text-lg flex items-center gap-2 font-display">
                                    {item.name}
                                    {type === 'TEACHER' && item.unavailable && (
                                        <span className="text-[10px] bg-red-50 text-red-600 px-2 py-0.5 rounded-full border border-red-100 flex items-center gap-1 font-sans font-bold uppercase tracking-wider">
                                            <Clock size={10} />
                                            Unavailable: {item.unavailable}
                                        </span>
                                    )}
                                </h4>
                                <div className="text-sm text-slate-500 font-medium">
                                    {type === 'TEACHER' ? (
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-indigo-500">{item.specialty}</span>
                                            <span className={`inline-block px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider w-fit ${getStaffTypeColor(item.staffType)}`}>
                                                {item.staffType}
                                            </span>
                                            {item.notes && (
                                                <div className="mt-2 text-xs text-slate-400 flex items-start gap-1.5 bg-slate-50 p-2 rounded-lg">
                                                    <StickyNote size={12} className="mt-0.5 shrink-0" />
                                                    <p className="italic leading-relaxed">{item.notes}</p>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-1 mt-1">
                                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-xs text-slate-600 font-bold">{item.code}</span>
                                                    <span>{item.credits} Credits</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {item.department && <span className="hidden sm:inline text-slate-300 text-xs">•</span>}
                                                    {item.department && <span className="text-slate-400 text-xs">{item.department}</span>}
                                                    {item.batch && (
                                                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-1 ${BATCHES.includes(item.batch) ? 'bg-indigo-50 text-indigo-600' : 'bg-purple-50 text-purple-600 border border-purple-100'}`}>
                                                            {item.batch}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            {item.prerequisites && (
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                                        <LinkIcon size={10} />
                                                        Prereq:
                                                    </span>
                                                    <span className="text-xs text-slate-600 font-medium bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">{item.prerequisites}</span>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                        {editingId === item.id ? (
                            <>
                                <button 
                                    onClick={cancelEdit}
                                    className="p-2 text-red-400 hover:bg-red-50 rounded-xl transition-all"
                                    title="Cancel"
                                >
                                    <X size={20} />
                                </button>
                                <button 
                                    onClick={saveEdit}
                                    className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                                    title="Save Changes"
                                >
                                    <Save size={20} />
                                </button>
                            </>
                        ) : (
                            <>
                                {onUpdate && (
                                    <button 
                                        onClick={() => startEdit(item)}
                                        className="p-2 text-slate-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                                        title="Edit"
                                    >
                                        <Pencil size={18} />
                                    </button>
                                )}
                                <button 
                                    onClick={() => onDelete(item.id)}
                                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                                    title="Delete"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </>
                        )}
                    </div>
                </div>
                ))}
            </div>
        </div>
      )}
    </div>
  );
};