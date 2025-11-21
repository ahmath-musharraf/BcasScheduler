import React, { useState } from 'react';
import { Subject, Teacher, TimetableData } from '../types';
import { generateTimetableWithGemini } from '../services/geminiService';
import { Sparkles, AlertTriangle, Briefcase, Layers, Calendar, Monitor, Building2, MapPin, Wand2 } from 'lucide-react';
import { DEPARTMENTS, BATCHES } from '../constants';

interface AIGeneratorProps {
  subjects: Subject[];
  teachers: Teacher[];
  onTimetableGenerated: (data: TimetableData) => void;
}

export const AIGenerator: React.FC<AIGeneratorProps> = ({ subjects, teachers, onTimetableGenerated }) => {
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [batch, setBatch] = useState(BATCHES[0]);
  const [programName, setProgramName] = useState("HND in Computing");
  const [semester, setSemester] = useState("Semester 1");
  const [preferredRoom, setPreferredRoom] = useState("Auto-Assign");
  const [constraints, setConstraints] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate Room Options
  const roomOptions = [
    "Auto-Assign",
    "Lecture Halls Only",
    "Computer Labs Only",
    ...Array.from({ length: 12 }, (_, i) => `Hall ${i + 1}`),
    ...Array.from({ length: 4 }, (_, i) => `Computer Lab ${i + 1}`)
  ];

  const handleGenerate = async () => {
    if(!process.env.API_KEY) {
        setError("API Key is missing. Please check your configuration.");
        return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await generateTimetableWithGemini(
        department,
        batch,
        programName,
        semester,
        preferredRoom,
        subjects,
        teachers,
        constraints || "Minimize gaps between classes. Prioritize morning lectures."
      );
      onTimetableGenerated(data);
    } catch (err) {
      setError("Failed to generate timetable. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto animate-fade-in pb-12">
      <datalist id="batch-options-ai">
        {BATCHES.map(b => <option key={b} value={b} />)}
      </datalist>

      <div className="text-center mb-12 pt-8">
        <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-[2rem] mb-6 shadow-2xl shadow-indigo-200 rotate-3 hover:rotate-0 transition-transform duration-500 group">
          <Wand2 className="text-white w-12 h-12 group-hover:scale-110 transition-transform" />
        </div>
        <h1 className="text-5xl font-display font-bold text-slate-900 tracking-tight mb-4">Magic Scheduler</h1>
        <p className="text-slate-500 text-lg max-w-2xl mx-auto leading-relaxed">
          Configure your parameters below and let our <span className="text-indigo-600 font-bold">Gemini AI</span> engine architect the perfect weekly timetable for your department.
        </p>
      </div>

      <div className="glass-panel bg-white/80 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 overflow-hidden relative">
        {loading && (
          <div className="absolute inset-0 bg-white/90 backdrop-blur-xl z-20 flex flex-col items-center justify-center text-center p-8 animate-fade-in">
            <div className="relative w-24 h-24 mb-8">
                 <div className="absolute inset-0 border-4 border-indigo-100 rounded-full"></div>
                 <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                 <Sparkles className="absolute inset-0 m-auto text-indigo-600 animate-pulse" size={32} />
            </div>
            <h3 className="text-3xl font-display font-bold text-indigo-900 mb-3">Architecting Schedule...</h3>
            <p className="text-slate-500 max-w-md text-lg">
              Analyzing {subjects.length} subjects and {teachers.length} lecturers against campus constraints.
            </p>
          </div>
        )}

        {/* Wizard Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 bg-slate-50/50 border-b border-slate-200/60">
             <div className="p-6 flex flex-col items-center text-center border-b md:border-b-0 md:border-r border-slate-200/60">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mb-3 shadow-sm">
                    <Briefcase size={20} />
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Step 1</span>
                <span className="font-bold text-slate-800">Target Group</span>
             </div>
             <div className="p-6 flex flex-col items-center text-center border-b md:border-b-0 md:border-r border-slate-200/60">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center mb-3 shadow-sm">
                    <Layers size={20} />
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Step 2</span>
                <span className="font-bold text-slate-800">Context</span>
             </div>
             <div className="p-6 flex flex-col items-center text-center">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3 shadow-sm">
                    <Calendar size={20} />
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Step 3</span>
                <span className="font-bold text-slate-800">Preferences</span>
             </div>
        </div>

        <div className="p-8 md:p-12 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Department</label>
                <div className="relative group">
                    <select 
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full appearance-none bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 block p-4 pr-8 font-bold outline-none transition-all cursor-pointer group-hover:bg-white"
                    >
                        {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                </div>
            </div>

            <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Batch Cohort</label>
                <div className="relative group">
                    <input 
                        list="batch-options-ai"
                        value={batch}
                        onChange={(e) => setBatch(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 block p-4 font-bold outline-none transition-all group-hover:bg-white"
                        placeholder="Select or Type Batch Name"
                    />
                </div>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Program Title</label>
              <input
                type="text"
                value={programName}
                onChange={(e) => setProgramName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 block p-4 font-medium outline-none transition-all"
                placeholder="e.g. HND in Civil Engineering"
              />
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Semester</label>
              <input
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 block p-4 font-medium outline-none transition-all"
                placeholder="e.g. Semester 2"
              />
            </div>

            {/* New Room Selection */}
            <div className="space-y-3 md:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                    Preferred Venue
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">OPTIONAL</span>
                </label>
                <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <MapPin size={18} className="text-indigo-400" />
                    </div>
                    <select 
                        value={preferredRoom}
                        onChange={(e) => setPreferredRoom(e.target.value)}
                        className="w-full appearance-none bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 block p-4 pl-12 pr-8 font-bold outline-none transition-all cursor-pointer group-hover:bg-white"
                    >
                        {roomOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-slate-500">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                </div>
            </div>
          </div>

          {/* Resource Indicators */}
          <div className="grid grid-cols-2 gap-4 p-5 bg-indigo-50/50 rounded-2xl border border-indigo-100/50">
            <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white text-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
                    <Building2 size={24} />
                </div>
                <div>
                    <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">Resources</p>
                    <p className="text-lg font-display font-bold text-slate-800">12 Lecture Halls</p>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white text-purple-600 rounded-xl flex items-center justify-center shadow-sm">
                    <Monitor size={24} />
                </div>
                <div>
                    <p className="text-[10px] text-purple-400 font-bold uppercase tracking-widest">Resources</p>
                    <p className="text-lg font-display font-bold text-slate-800">4 Computer Labs</p>
                </div>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
              Special Constraints & Rules
            </label>
            <textarea
              rows={3}
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              placeholder="e.g., Avoid arranging classes on Friday during Jummah time. Professor Smith is only available on Mondays."
              className="w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-2xl focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 block p-4 outline-none transition-all resize-none font-medium placeholder:font-normal"
            />
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-700 text-sm animate-fade-in">
              <AlertTriangle size={20} className="shrink-0"/>
              {error}
            </div>
          )}

          <div className="pt-6 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-6">
             <p className="text-sm text-slate-500 font-medium">
                Ready to schedule for <span className="text-slate-900 font-bold">{subjects.length} subjects</span>
             </p>
            <button
                onClick={handleGenerate}
                disabled={loading}
                className="w-full md:w-auto bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white px-10 py-4 rounded-2xl font-bold shadow-xl shadow-indigo-200 active:scale-95 transition-all flex items-center justify-center gap-3 text-lg group relative overflow-hidden"
            >
                <span className="relative z-10">{loading ? 'Processing...' : 'Generate Schedule'}</span>
                {!loading && <Sparkles size={20} className="relative z-10 group-hover:rotate-12 transition-transform" />}
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};