import React from 'react';
import { ArrowLeftRight, BookOpenCheck, Moon, ShieldAlert, Sun } from 'lucide-react';

export type MainTab = 'home' | 'traps';

interface NavbarProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  trapCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSync: () => void;
  inSession: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  trapCount,
  theme,
  onToggleTheme,
  onOpenSync,
  inSession,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 dark:border-slate-800 bg-[#FAF8F5]/95 dark:bg-slate-950/95 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
        {/* Brand */}
        <button
          onClick={() => !inSession && onSelectTab('home')}
          className={`flex items-center gap-2.5 text-left min-w-0 ${inSession ? 'cursor-default' : 'cursor-pointer'}`}
        >
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-700 dark:bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <BookOpenCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold tracking-tight text-stone-900 dark:text-slate-100 truncate">
              MKT Final Drill
            </div>
            <div className="hidden sm:block text-[11px] text-stone-500 dark:text-slate-400 truncate">
              Tiếng Anh Chuyên Ngành Marketing · 243 câu chuẩn đề
            </div>
          </div>
        </button>

        {/* Center Tabs (hidden when inside an active quiz/results session) */}
        {!inSession && (
          <nav className="flex items-center bg-stone-200/70 dark:bg-slate-900 p-1 rounded-xl border border-stone-200 dark:border-slate-800">
            <button
              onClick={() => onSelectTab('home')}
              className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                activeTab === 'home'
                  ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-xs'
                  : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
              }`}
            >
              Phòng luyện đề
            </button>
            <button
              onClick={() => onSelectTab('traps')}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition ${
                activeTab === 'traps'
                  ? 'bg-white dark:bg-slate-800 text-stone-900 dark:text-slate-100 shadow-xs'
                  : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-200'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Sổ Bẫy đề</span>
              <span className="hidden xs:inline-block px-1.5 py-0.5 text-[10px] rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                {trapCount}
              </span>
            </button>
          </nav>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!inSession && (
            <button
              onClick={onOpenSync}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800 transition"
              title="Đồng bộ tiến độ giữa PC, iPad, iPhone"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">Đồng bộ</span>
            </button>
          )}
          <button
            onClick={onToggleTheme}
            className="p-2 rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-slate-300 hover:bg-stone-50 dark:hover:bg-slate-800 transition"
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            title={theme === 'dark' ? 'Chế độ Sáng (giấy thi)' : 'Chế độ Tối (ban đêm)'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
        </div>
      </div>
    </header>
  );
};
