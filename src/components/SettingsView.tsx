import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Settings,
  User,
  Clock,
  Calendar,
  Download,
  Upload,
  Trash2,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { UserProfile, StudyTimePreference } from '../types';
import { getStore, saveStore } from '../lib/storage';
import { DeviceSwitcher } from './DeviceSwitcher';

interface SettingsViewProps {
  user: UserProfile;
  onProfileUpdated: () => void;
  onResetAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  onProfileUpdated,
  onResetAllData,
}) => {
  const [name, setName] = useState(user.name || '');
  const [dailyMinutes, setDailyMinutes] = useState(user.dailyMinutes || 30);
  const [preferredDays, setPreferredDays] = useState<string[]>(
    user.preferredDays || ['Monday', 'Wednesday', 'Friday']
  );
  const [preferredTime, setPreferredTime] = useState<StudyTimePreference>(
    user.preferredTime || 'Evening'
  );

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const toggleDay = (day: string) => {
    if (preferredDays.includes(day)) {
      if (preferredDays.length > 1) {
        setPreferredDays(preferredDays.filter((d) => d !== day));
      }
    } else {
      setPreferredDays([...preferredDays, day]);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const store = getStore();
    store.user = {
      ...store.user,
      name: name.trim() || store.user.name,
      dailyMinutes,
      preferredDays,
      preferredTime,
    };
    saveStore(store);
    onProfileUpdated();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleExportData = () => {
    const store = getStore();
    const jsonStr = JSON.stringify(store, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StudyOS_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed && parsed.user) {
          saveStore(parsed);
          window.location.reload();
        }
      } catch (err) {
        alert('Invalid StudyOS JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 pb-20">
      {/* Header */}
      <div className="border-b border-[#f0f0f2] pb-4">
        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
          Preferences & System Settings
        </span>
        <h1 className="text-xl sm:text-2xl font-bold text-[#18181b] tracking-tight">Settings</h1>
        <p className="text-xs text-[#71717a] mt-0.5">
          Customize your learning preferences, profile name, and backup storage.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* User Name */}
        <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-[#18181b]">Personal Identity</h2>
          <div>
            <label className="block text-xs font-semibold text-[#52525b] mb-1.5">
              Your Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#d4d4d8] text-xs font-medium text-[#18181b] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
            />
          </div>
        </div>

        {/* Device Layout & Presentation */}
        <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-[#18181b]">Device Layout & Display</h2>
            <p className="text-xs text-[#71717a] mt-0.5">
              Switch between Laptop and Mobile Phone interfaces, or allow automatic detection based on screen width.
            </p>
          </div>

          <DeviceSwitcher variant="full" />
        </div>

        {/* Learning Schedule Settings */}
        <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-[#18181b]">Study Schedule Preferences</h2>

          <div>
            <label className="block text-xs font-semibold text-[#52525b] mb-1.5">
              Daily Target Study Time (Minutes)
            </label>
            <div className="flex items-center gap-2">
              {[15, 25, 30, 45, 60, 90].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyMinutes(mins)}
                  className={`flex-1 py-2 text-xs font-medium rounded-xl border transition-all ${
                    dailyMinutes === mins
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-bold'
                      : 'border-[#e4e4e7] text-[#52525b] hover:bg-[#fafafa]'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#52525b] mb-1.5">
              Preferred Study Days
            </label>
            <div className="flex flex-wrap gap-1.5">
              {daysOfWeek.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-all ${
                    preferredDays.includes(d)
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white border-[#d4d4d8] text-[#52525b] hover:bg-[#f4f4f5]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#52525b] mb-1.5">
              Preferred Study Time
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['Morning', 'Afternoon', 'Evening', 'Night'] as StudyTimePreference[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPreferredTime(t)}
                  className={`py-2 text-xs font-medium rounded-xl border text-center transition-all ${
                    preferredTime === t
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-700 font-bold'
                      : 'border-[#e4e4e7] text-[#52525b] hover:bg-[#fafafa]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          {savedSuccess && (
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              Settings saved successfully!
            </span>
          )}
          <button
            type="submit"
            className="ml-auto px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </form>

      {/* Data Export / Import */}
      <div className="p-6 rounded-2xl bg-white border border-[#e4e4e7] shadow-2xs space-y-4">
        <h2 className="text-sm font-bold text-[#18181b]">Backup & Data Portability</h2>
        <p className="text-xs text-[#71717a]">
          Your learning goals, completed sessions, notes, and XP are stored locally. You can export a backup or restore an existing one anytime.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            onClick={handleExportData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#d4d4d8] bg-white hover:bg-[#f4f4f5] text-xs font-semibold text-[#27272a]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Backup (.JSON)</span>
          </button>

          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#d4d4d8] bg-white hover:bg-[#f4f4f5] text-xs font-semibold text-[#27272a] cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Import Backup</span>
            <input type="file" accept=".json" onChange={handleImportData} className="hidden" />
          </label>
        </div>
      </div>

      {/* Reset Data */}
      <div className="p-6 rounded-2xl bg-rose-50/50 border border-rose-200 shadow-2xs space-y-3">
        <div className="flex items-center gap-2 text-rose-700 font-bold text-xs uppercase tracking-wider">
          <AlertTriangle className="w-4 h-4" />
          <span>Reset Study Data</span>
        </div>
        <p className="text-xs text-rose-800">
          This will permanently wipe all goals, subtopics, sessions, and achievements from your browser storage.
        </p>

        {showResetConfirm ? (
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => {
                onResetAllData();
                setShowResetConfirm(false);
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold shadow-xs"
            >
              Confirm Wipe Everything
            </button>
            <button
              onClick={() => setShowResetConfirm(false)}
              className="px-3 py-2 rounded-xl border border-rose-300 text-xs font-medium text-rose-900"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowResetConfirm(true)}
            className="px-4 py-2 rounded-xl border border-rose-300 text-xs font-semibold text-rose-700 hover:bg-rose-100/50 transition-colors"
          >
            Reset All Data
          </button>
        )}
      </div>
    </div>
  );
};
