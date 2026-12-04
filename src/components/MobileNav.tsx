import React, { useState } from 'react';
import {
  LayoutDashboard,
  Compass,
  Map,
  Calendar,
  Menu,
  X,
  Bot,
  Target,
  Mic,
  Brain,
  Award,
  BookOpen,
  BarChart3,
  Settings,
  PlusCircle,
  Hourglass,
  Layers,
  Laptop,
  Smartphone,
} from 'lucide-react';
import { ActiveTab } from './Sidebar';
import { useLayoutMode } from '../context/LayoutContext';

interface MobileNavProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenCreateGoal: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentTab,
  onSelectTab,
  onOpenCreateGoal,
}) => {
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const { isMobile, mode, setMode } = useLayoutMode();

  // If laptop mode is active, do not render mobile navigation
  if (!isMobile) return null;

  // 5 Primary mobile navigation tabs requested by user
  const primaryTabs: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'planner', label: 'Planner', icon: Compass },
    { id: 'roadmap', label: 'Learning', icon: Map },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
  ];

  // ALL existing features accessible inside More
  const moreTabs: { id: ActiveTab; label: string; icon: React.FC<{ className?: string }>; desc: string }[] = [
    { id: 'coach', label: 'AI Coach', icon: Bot, desc: 'Interactive tutor & personalized mentor' },
    { id: 'missions', label: 'Missions', icon: Target, desc: 'Daily quests & study challenges' },
    { id: 'viva', label: 'Viva Mode', icon: Mic, desc: 'Oral defense examination' },
    { id: 'knowledge-graph', label: 'Knowledge Graph', icon: Brain, desc: 'Concept prerequisite map' },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, desc: 'Study velocity & retention tracking' },
    { id: 'achievements', label: 'Achievements', icon: Award, desc: 'Badges & XP history' },
    { id: 'mastery-books', label: 'Mastery Books', icon: BookOpen, desc: 'Synthesized textbooks & PDF export' },
    { id: 'focus', label: 'Deep Focus', icon: Hourglass, desc: 'Pomodoro timer & focus environment' },
    { id: 'subjects', label: 'All Subjects', icon: Layers, desc: 'Manage your enrolled learning goals' },
    { id: 'settings', label: 'Settings', icon: Settings, desc: 'Daily preferences & study schedule' },
  ];

  const isMoreActive = moreTabs.some((t) => t.id === currentTab);

  return (
    <>
      {/* Slide-up More Sheet */}
      {moreSheetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-end justify-center"
          onClick={() => setMoreSheetOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-t-3xl p-5 shadow-2xl space-y-4 max-h-[85vh] flex flex-col animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sheet Handle & Header */}
            <div className="w-12 h-1.5 bg-[#e4e4e7] rounded-full mx-auto shrink-0 mb-1" />
            <div className="flex items-center justify-between pb-3 border-b border-[#f0f0f2]">
              <div>
                <h3 className="text-base font-bold text-[#18181b]">StudyOS Features</h3>
                <p className="text-xs text-[#71717a]">All tools, modes, and modules</p>
              </div>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                className="p-2 rounded-xl text-[#71717a] hover:bg-[#f4f4f5] active:bg-[#e4e4e7] cursor-pointer min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable list of all features */}
            <div className="overflow-y-auto space-y-1.5 flex-1 pr-1 overscroll-contain">
              {moreTabs.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMoreSheetOpen(false);
                    }}
                    className={`w-full flex items-center gap-3.5 p-3 rounded-2xl text-left transition-all min-h-[52px] cursor-pointer ${
                      isActive
                        ? 'bg-indigo-50 border border-indigo-200 text-indigo-700'
                        : 'hover:bg-[#f4f4f5] active:bg-[#f4f4f5] text-[#27272a]'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : 'bg-[#f4f4f5] text-[#52525b]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-bold block leading-snug truncate">{item.label}</span>
                      <span className="text-[11px] text-[#71717a] block truncate">{item.desc}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Layout Mode Quick Switch */}
            <div className="pt-2 border-t border-[#f0f0f2] flex items-center justify-between">
              <span className="text-xs font-semibold text-[#71717a]">Layout Mode:</span>
              <div className="flex items-center gap-1 bg-[#f4f4f5] p-1 rounded-xl border border-[#e4e4e7]">
                <button
                  type="button"
                  onClick={() => setMode('laptop')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                    mode === 'laptop' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-[#71717a]'
                  }`}
                >
                  <Laptop className="w-3 h-3" />
                  <span>Laptop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('mobile')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                    mode === 'mobile' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-[#71717a]'
                  }`}
                >
                  <Smartphone className="w-3 h-3" />
                  <span>Mobile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('auto')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                    mode === 'auto' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-[#71717a]'
                  }`}
                >
                  <span>Auto</span>
                </button>
              </div>
            </div>

            {/* Bottom CTA Button */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  onOpenCreateGoal();
                  setMoreSheetOpen(false);
                }}
                className="w-full min-h-[48px] flex items-center justify-center gap-2 py-3 rounded-2xl bg-indigo-600 active:bg-indigo-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Create Learning Goal</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#e4e4e7] px-2 py-1 flex items-center justify-around shadow-lg safe-area-pb">
        {primaryTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all cursor-pointer min-h-[48px] ${
                isActive ? 'text-indigo-600 font-bold' : 'text-[#71717a] active:text-[#18181b]'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] tracking-tight leading-none">{tab.label}</span>
            </button>
          );
        })}

        {/* More Tab */}
        <button
          type="button"
          onClick={() => setMoreSheetOpen(true)}
          className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all cursor-pointer min-h-[48px] ${
            isMoreActive ? 'text-indigo-600 font-bold' : 'text-[#71717a] active:text-[#18181b]'
          }`}
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] tracking-tight leading-none">More</span>
        </button>
      </nav>
    </>
  );
};

