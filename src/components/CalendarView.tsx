import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  BookOpen,
  Award,
  Flag,
} from 'lucide-react';
import { LearningGoal, Subtopic, StudySessionItem } from '../types';
import { useLayoutMode } from '../context/LayoutContext';

interface CalendarViewProps {
  goals: LearningGoal[];
  activeGoal: LearningGoal | null;
  onOpenSubtopic: (subtopic: Subtopic) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  goals,
  activeGoal,
  onOpenSubtopic,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);
  const [mobileView, setMobileView] = useState<'strip' | 'grid'>('strip');
  const { isMobile } = useLayoutMode();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  // Compute current week's 7 days for the mobile day strip (Mon -> Sun)
  const currentWeekDays = useMemo(() => {
    const today = new Date();
    const currentDay = today.getDay(); // 0 is Sun
    const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(today);
    monday.setDate(today.getDate() + mondayOffset);

    const week: { name: string; dayNumber: number; dateStr: string; isToday: boolean }[] = [];
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      week.push({
        name: dayNames[i],
        dayNumber: d.getDate(),
        dateStr: dStr,
        isToday: dStr === todayStr,
      });
    }
    return week;
  }, [todayStr]);

  // Map out days of the month
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days: { dayNumber: number; dateStr: string; isCurrentMonth: boolean }[] = [];

    // Prev month padding
    const prevDaysCount = new Date(year, month, 0).getDate();
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = prevDaysCount - i;
      const dStr = new Date(year, month - 1, d).toISOString().split('T')[0];
      days.push({ dayNumber: d, dateStr: dStr, isCurrentMonth: false });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dayNumber: d, dateStr: dStr, isCurrentMonth: true });
    }

    // Next month padding to fill 35 or 42 cells
    const remaining = (7 - (days.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const dStr = new Date(year, month + 1, d).toISOString().split('T')[0];
      days.push({ dayNumber: d, dateStr: dStr, isCurrentMonth: false });
    }

    return days;
  }, [year, month]);

  // Aggregate events for dates
  const eventsByDate = useMemo(() => {
    const map = new Map<string, { type: 'session' | 'deadline' | 'completed'; label: string; subtopic?: Subtopic }[]>();

    goals.forEach((g) => {
      // Target deadline milestone
      if (g.targetCompletionDate) {
        const existing = map.get(g.targetCompletionDate) || [];
        existing.push({
          type: 'deadline',
          label: `Target: ${g.subject} (${g.topic})`,
        });
        map.set(g.targetCompletionDate, existing);
      }

      // Completed sessions
      g.subtopics.forEach((sub) => {
        sub.sessions.forEach((sess) => {
          if (sess.completed && sess.completedAt) {
            const dateStr = sess.completedAt.split('T')[0];
            const existing = map.get(dateStr) || [];
            existing.push({
              type: 'completed',
              label: `✓ ${sess.title}`,
              subtopic: sub,
            });
            map.set(dateStr, existing);
          }
        });
      });
    });

    return map;
  }, [goals]);

  const selectedDayEvents = eventsByDate.get(selectedDateStr) || [];
  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }, [selectedDateStr]);

  const selectedDateFormatted = selectedDateObj.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f0f0f2] pb-4">
        <div>
          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
            Smart Learning Calendar
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[#18181b] tracking-tight">
            {monthName}
          </h1>
          <p className="text-xs text-[#71717a] mt-0.5">
            Distributed study sessions, deadlines, and completed milestones.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile view toggle */}
          {isMobile && (
            <div className="flex items-center bg-[#f4f4f5] p-1 rounded-xl border border-[#e4e4e7] mr-1">
              <button
                type="button"
                onClick={() => setMobileView('strip')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  mobileView === 'strip' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-[#71717a]'
                }`}
              >
                Agenda
              </button>
              <button
                type="button"
                onClick={() => setMobileView('grid')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  mobileView === 'grid' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-[#71717a]'
                }`}
              >
                Month
              </button>
            </div>
          )}

          <button
            onClick={prevMonth}
            className="p-2 rounded-xl border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-[#52525b] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setCurrentDate(new Date());
              setSelectedDateStr(todayStr);
            }}
            className="px-3 py-1.5 rounded-xl border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-xs font-semibold text-[#18181b] cursor-pointer"
          >
            Today
          </button>
          <button
            onClick={nextMonth}
            className="p-2 rounded-xl border border-[#e4e4e7] bg-white hover:bg-[#f4f4f5] text-[#52525b] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MOBILE AGENDA VIEW (Horizontal Day Strip + Agenda List)  */}
      {/* ======================================================== */}
      {isMobile && mobileView === 'strip' && (
        <div className="space-y-4">
          {/* Horizontal Day Strip */}
          <div className="p-3 bg-white rounded-2xl border border-[#e4e4e7] shadow-2xs">
            <div className="flex items-center justify-between gap-1 overflow-x-auto pb-1 -mb-1">
              {currentWeekDays.map((d) => {
                const isSelected = selectedDateStr === d.dateStr;
                const dayEvents = eventsByDate.get(d.dateStr) || [];
                const hasEvents = dayEvents.length > 0;

                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    onClick={() => setSelectedDateStr(d.dateStr)}
                    className={`flex-1 min-w-[42px] min-h-[58px] py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white font-bold shadow-xs'
                        : d.isToday
                        ? 'bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold'
                        : 'bg-[#fafafa] hover:bg-[#f4f4f5] text-[#52525b]'
                    }`}
                  >
                    <span className={`text-[10px] uppercase font-bold tracking-tight ${isSelected ? 'text-indigo-100' : 'text-[#71717a]'}`}>
                      {d.name}
                    </span>
                    <span className="text-sm font-bold tabular-nums">
                      {d.dayNumber}
                    </span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isSelected
                          ? 'bg-white'
                          : hasEvents
                          ? 'bg-indigo-600'
                          : 'bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Agenda List for Selected Day */}
          <div className="p-4 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#f0f0f2]">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-bold text-[#18181b]">
                  {selectedDateFormatted}
                  {selectedDateStr === todayStr && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                      Today
                    </span>
                  )}
                </span>
              </div>
              <span className="text-[11px] font-medium text-[#71717a]">
                {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'event' : 'events'}
              </span>
            </div>

            {selectedDayEvents.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <Clock className="w-6 h-6 text-[#a1a1aa] mx-auto" />
                <p className="text-xs font-semibold text-[#52525b]">No scheduled sessions for this day</p>
                <p className="text-[11px] text-[#71717a] max-w-xs mx-auto">
                  Use this time for free review, viva oral exam practice, or jump ahead in your curriculum.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedDayEvents.map((ev, i) => (
                  <div
                    key={i}
                    onClick={() => ev.subtopic && onOpenSubtopic(ev.subtopic)}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                      ev.type === 'deadline'
                        ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                        : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {ev.type === 'deadline' ? (
                        <Flag className="w-4 h-4 text-amber-600 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <span className="text-xs font-semibold truncate">{ev.label}</span>
                    </div>
                    {ev.subtopic && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 shrink-0">
                        Open →
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FULL MONTH GRID (Desktop default, or Mobile if selected) */}
      {/* ======================================================== */}
      <div className={!isMobile || mobileView === 'grid' ? 'block' : 'hidden'}>
        {/* Days of Week Header */}
        <div className="grid grid-cols-7 text-center font-bold text-[11px] text-[#71717a] uppercase tracking-wider py-1 border-b border-[#f0f0f2]">
          <span>Sun</span>
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-7 gap-px bg-[#e4e4e7] rounded-2xl overflow-hidden border border-[#e4e4e7] shadow-2xs">
          {calendarDays.map((item, idx) => {
            const isToday = item.dateStr === todayStr;
            const dayEvents = eventsByDate.get(item.dateStr) || [];

            return (
              <div
                key={idx}
                onClick={() => {
                  setSelectedDateStr(item.dateStr);
                  setMobileView('strip');
                }}
                className={`min-h-[85px] sm:min-h-[105px] p-1.5 sm:p-2 bg-white flex flex-col justify-between transition-colors cursor-pointer ${
                  !item.isCurrentMonth ? 'bg-[#fafafa] text-[#a1a1aa]' : 'text-[#18181b]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-semibold w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center ${
                      isToday ? 'bg-indigo-600 text-white font-bold' : ''
                    }`}
                  >
                    {item.dayNumber}
                  </span>
                  {isToday && (
                    <span className="text-[8px] sm:text-[9px] font-bold uppercase text-indigo-600">Today</span>
                  )}
                </div>

                {/* Events inside day cell */}
                <div className="space-y-1 my-1 flex-1 overflow-hidden">
                  {dayEvents.slice(0, 2).map((ev, evIdx) => (
                    <div
                      key={evIdx}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (ev.subtopic) onOpenSubtopic(ev.subtopic);
                      }}
                      className={`px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] truncate font-medium cursor-pointer transition-colors ${
                        ev.type === 'deadline'
                          ? 'bg-amber-100 text-amber-900 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {ev.label}
                    </div>
                  ))}
                  {dayEvents.length > 2 && (
                    <span className="text-[8px] sm:text-[9px] text-[#71717a] block">
                      +{dayEvents.length - 2} more
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Legend */}
      <div className="flex flex-wrap items-center gap-5 text-xs text-[#71717a] pt-2">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span>Completed Session (✓)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          <span>Target Completion Deadline</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
          <span>Active Learning Focus</span>
        </div>
      </div>
    </div>
  );
};
