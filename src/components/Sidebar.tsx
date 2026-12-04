import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Compass,
  Map,
  Calendar,
  BarChart3,
  Bot,
  Target,
  Mic,
  Brain,
  Award,
  BookOpen,
  Settings,
  PlusCircle,
  Zap,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { UserProfile, UserStats } from '../types';
import { DeviceSwitcher } from './DeviceSwitcher';

export type ActiveTab =
  | 'dashboard'
  | 'planner'
  | 'roadmap'
  | 'calendar'
  | 'analytics'
  | 'coach'
  | 'missions'
  | 'viva'
  | 'knowledge-graph'
  | 'achievements'
  | 'mastery-books'
  | 'settings'
  | 'today'
  | 'subjects'
  | 'focus';

interface SidebarProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenCreateGoal: () => void;
  user: UserProfile;
  stats: UserStats;
  hasActiveGoal: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  onOpenCreateGoal,
  user,
  stats,
  hasActiveGoal,
}) => {
  // Primary core navigation items (minimal, focused)
  const primaryNavItems: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'planner', label: 'AI Planner', icon: Compass },
    { id: 'roadmap', label: 'My Learning', icon: Map },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  // Advanced features inside "More"
  const moreNavItems: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'coach', label: 'AI Coach', icon: Bot },
    { id: 'missions', label: 'Missions', icon: Target },
    { id: 'viva', label: 'Viva Mode', icon: Mic },
    { id: 'knowledge-graph', label: 'Knowledge Graph', icon: Brain },
    { id: 'achievements', label: 'Achievements', icon: Award },
    { id: 'mastery-books', label: 'Mastery Books', icon: BookOpen },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const isMoreTabActive = moreNavItems.some((item) => item.id === currentTab);

  // Remember expanded/collapsed state in localStorage
  const [moreExpanded, setMoreExpanded] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('studyos_sidebar_more_open');
      if (stored !== null) return stored === 'true';
      return false; // Default collapsed for clean simplicity
    } catch {
      return false;
    }
  });

  // Auto-expand if user navigates to an item inside More
  useEffect(() => {
    if (isMoreTabActive && !moreExpanded) {
      setMoreExpanded(true);
      try {
        localStorage.setItem('studyos_sidebar_more_open', 'true');
      } catch {}
    }
  }, [isMoreTabActive]);

  const toggleMore = () => {
    setMoreExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('studyos_sidebar_more_open', String(next));
      } catch {}
      return next;
    });
  };

  const xpProgress = Math.min(100, Math.round(((stats.totalXp % 250) / 250) * 100));

  return (
    <aside className="w-64 border-r border-[#e4e4e7] bg-[#fbfbfa] flex flex-col justify-between shrink-0 select-none h-screen sticky top-0">
      {/* Top Header */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
        <div className="p-5 pb-4 border-b border-[#f0f0f2] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-xs tracking-tight">
              S
            </div>
            <div>
              <span className="font-bold text-[#18181b] tracking-tight text-base block leading-none">
                StudyOS
              </span>
              <span className="text-[10px] text-[#71717a] tracking-wide uppercase font-medium">
                AI Learning System
              </span>
            </div>
          </div>
        </div>

        {/* Quick CTA */}
        <div className="px-3 pt-4 pb-2 shrink-0">
          <button
            onClick={onOpenCreateGoal}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create Learning Goal</span>
          </button>
        </div>

        {/* Core Primary Navigation */}
        <nav className="p-2 space-y-0.5">
          <div className="px-3 py-1">
            <span className="text-[10px] font-bold text-[#a1a1aa] uppercase tracking-wider">
              Core
            </span>
          </div>

          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              currentTab === item.id ||
              (item.id === 'roadmap' && (currentTab === 'subjects' || currentTab === 'today'));

            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-white text-indigo-600 font-semibold shadow-xs border border-[#e4e4e7]'
                    : 'text-[#52525b] hover:text-[#18181b] hover:bg-[#f4f4f5]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-indigo-600' : 'text-[#71717a]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
                {item.id === 'roadmap' && hasActiveGoal && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}

          {/* Collapsible More Section */}
          <div className="pt-2">
            <button
              onClick={toggleMore}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-[#71717a] hover:text-[#18181b] hover:bg-[#f4f4f5] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  More Features
                </span>
                {isMoreTabActive && !moreExpanded && (
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                )}
              </div>
              {moreExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {moreExpanded && (
              <div className="mt-1 pl-1 space-y-0.5 border-l-2 border-indigo-100 ml-3">
                {moreNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onSelectTab(item.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all text-left cursor-pointer ${
                        isActive
                          ? 'bg-white text-indigo-600 font-semibold shadow-2xs border border-[#e4e4e7]'
                          : 'text-[#52525b] hover:text-[#18181b] hover:bg-[#f4f4f5]'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                          isActive ? 'text-indigo-600' : 'text-[#71717a]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>
      </div>

      {/* Device View Switcher */}
      <div className="px-3 py-2 border-t border-[#f0f0f2] bg-white/50 shrink-0 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#71717a]">Layout:</span>
        <DeviceSwitcher variant="compact" />
      </div>

      {/* Bottom User Level Info */}
      <div className="p-3 border-t border-[#f0f0f2] bg-white/70 shrink-0">
        <div className="p-2.5 rounded-xl border border-[#e4e4e7] bg-white shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-700 shrink-0">
                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="truncate">
                <span className="block text-xs font-semibold text-[#18181b] truncate">
                  {user.name || 'Scholar'}
                </span>
                <span className="block text-[10px] text-indigo-600 font-medium leading-none">
                  Level {stats.level} • {stats.levelTitle}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-bold text-amber-600 shrink-0 bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200/60">
              <Zap className="w-3 h-3 fill-amber-500" />
              <span>{stats.totalXp} XP</span>
            </div>
          </div>

          <div className="w-full bg-[#f4f4f5] h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.max(8, xpProgress)}%` }}
            />
          </div>
        </div>
      </div>
    </aside>
  );
};
