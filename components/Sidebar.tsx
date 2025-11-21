import React from 'react';
import { View } from '../types';
import { Calendar, LayoutDashboard, Wand2, Users, BookOpen, GraduationCap, Building2, LogOut, Bell } from 'lucide-react';

interface SidebarProps {
  currentView: View;
  onChangeView: (view: View) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView }) => {
  const menuItems = [
    { view: View.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
    { view: View.TIMETABLE, label: 'Timetable', icon: Calendar },
    { view: View.GENERATOR, label: 'AI Generator', icon: Wand2 },
    { view: View.TEACHERS, label: 'Lecturers', icon: Users },
    { view: View.SUBJECTS, label: 'Modules', icon: BookOpen },
    { view: View.EVENTS, label: 'Campus Updates', icon: Bell },
  ];

  return (
    <aside className="fixed left-4 top-4 bottom-4 w-20 md:w-72 bg-[#0f172a]/95 backdrop-blur-xl text-white flex flex-col rounded-[2.5rem] z-50 shadow-2xl border border-white/10 overflow-hidden transition-all duration-300 group">
      {/* Logo Area */}
      <div className="p-8 flex items-center gap-4 justify-center md:justify-start relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-indigo-500/20 to-transparent opacity-50 pointer-events-none"></div>
        <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/30 relative z-10">
          <Building2 size={24} className="text-white" />
        </div>
        <div className="hidden md:block relative z-10">
          <h1 className="font-display font-bold text-2xl tracking-tight leading-none text-white">BCAS</h1>
          <span className="text-[10px] text-indigo-300 font-bold tracking-[0.2em] uppercase">Campus</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto scrollbar-none">
        <div className="px-4 pb-2 hidden md:block text-xs font-bold text-slate-500 uppercase tracking-wider">Main Menu</div>
        {menuItems.map((item) => {
          const isActive = currentView === item.view;
          return (
            <button
              key={item.view}
              onClick={() => onChangeView(item.view)}
              className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 relative overflow-hidden group/btn
                ${isActive 
                  ? 'bg-white text-indigo-950 shadow-lg shadow-white/10 scale-[1.02]' 
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
            >
              {isActive && (
                <div className="absolute left-0 top-0 h-full w-1.5 bg-indigo-500" />
              )}
              <item.icon 
                size={22} 
                className={`transition-colors duration-300 shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-500 group-hover/btn:text-white'}`} 
              />
              <span className={`hidden md:block font-medium text-sm ${isActive ? 'font-bold' : ''}`}>{item.label}</span>
              
              {isActive && (
                 <div className="hidden md:block absolute right-4 w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer / User Profile */}
      <div className="p-4 mt-auto">
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-3xl p-4 hidden md:flex items-center gap-3 border border-slate-700/50 relative overflow-hidden">
            <div className="absolute inset-0 bg-indigo-500/10 animate-pulse"></div>
            <div className="w-10 h-10 rounded-full bg-indigo-900/50 flex items-center justify-center border border-indigo-500/30 text-indigo-300">
                <GraduationCap size={20} />
            </div>
            <div className="flex-1 min-w-0 relative z-10">
                <h4 className="text-sm font-bold text-white truncate">Admin User</h4>
                <p className="text-xs text-slate-400 truncate">BCAS System</p>
            </div>
            <button className="text-slate-500 hover:text-white transition-colors relative z-10">
                <LogOut size={18} />
            </button>
        </div>
        <div className="md:hidden flex justify-center p-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.6)]"></div>
        </div>
      </div>
    </aside>
  );
};