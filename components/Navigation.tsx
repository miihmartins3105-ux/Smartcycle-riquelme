import React from 'react';
import { Home, Trash2, Trophy, User } from 'lucide-react';
import { Theme } from '../types';

interface NavigationProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  theme: Theme;
}

export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab, theme }) => {
  const getThemeColor = () => {
    switch (theme) {
      case 'blue': return 'text-blue-500';
      case 'dark': return 'text-purple-500'; // Accent for dark mode
      default: return 'text-emerald-500';
    }
  };

  const navItems = [
    { id: 'home', icon: Home, label: 'Início' },
    { id: 'disposal', icon: Trash2, label: 'Descartes' },
    { id: 'points', icon: Trophy, label: 'Pontos' },
    { id: 'profile', icon: User, label: 'Perfil' },
  ];

  return (
    <div className={`fixed bottom-0 left-0 right-0 bg-white dark:bg-zinc-900 border-t border-gray-200 dark:border-zinc-800 pb-safe z-50 shadow-lg`}>
      <div className="flex justify-around items-center h-16 max-w-md mx-auto">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center w-full h-full transition-colors duration-200 ${
                isActive ? getThemeColor() : 'text-gray-400 hover:text-gray-600 dark:text-gray-500'
              }`}
            >
              <item.icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-medium mt-1">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};