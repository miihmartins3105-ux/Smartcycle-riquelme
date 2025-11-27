import React from 'react';
import { Flame } from 'lucide-react';
import { User, Theme } from '../types';

interface HeaderProps {
  user: User;
  theme: Theme;
  onFireClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, theme, onFireClick }) => {
  const getHeaderStyle = () => {
    switch(theme) {
      case 'blue': return 'bg-blue-600';
      case 'dark': return 'bg-zinc-900 border-b border-zinc-800';
      default: return 'bg-emerald-600';
    }
  };

  return (
    <header className={`${getHeaderStyle()} text-white p-4 fixed top-0 w-full z-40 transition-colors duration-300 shadow-md`}>
      <div className="max-w-md mx-auto flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center font-bold">
            SC
          </div>
          <span className="font-bold text-lg tracking-tight">SmartCycle</span>
        </div>
        
        <button 
          onClick={onFireClick}
          className="flex items-center space-x-1 bg-white/10 px-3 py-1.5 rounded-full hover:bg-white/20 transition active:scale-95"
        >
          <span className="font-bold text-sm">{user.streakDays}</span>
          <Flame 
            className="text-orange-400 fill-orange-500 fire-animation" 
            size={20} 
          />
        </button>
      </div>
    </header>
  );
};