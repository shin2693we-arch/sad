import { Award, Columns2, Lock } from 'lucide-react';
import { TabView } from '../types/bakery';

interface TopNavProps {
  activeTab: TabView;
  isDualView: boolean;
  isCounterUnlocked: boolean;
  pendingCount: number;
  onSelectCustomerTab: () => void;
  onSelectCounterTab: () => void;
  onToggleDualView: () => void;
  onOpenPointsModal: () => void;
}

export function TopNav({
  activeTab,
  isDualView,
  isCounterUnlocked,
  pendingCount,
  onSelectCustomerTab,
  onSelectCounterTab,
  onToggleDualView,
  onOpenPointsModal,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E5D9C8] bg-[#FAF6F0]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={onSelectCustomerTab}
          className="whitespace-nowrap shrink-0 text-left font-serif text-xl font-bold tracking-tight text-[#2D1E12] transition-colors hover:text-[#9E4B19] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9E4B19] sm:text-2xl"
        >
          다이나믹 죽빵
        </button>

        {/* Zone 2: Screen Navigation Tabs */}
        <nav
          aria-label="화면 전환"
          className="flex items-center gap-1 rounded-xl border border-[#E5D9C8] bg-[#F3ECE1] p-1"
        >
          <button
            type="button"
            onClick={onSelectCustomerTab}
            className={`whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E4B19] sm:px-4 sm:text-sm ${
              !isDualView && activeTab === 'customer'
                ? 'bg-[#FFFDF9] text-[#2D1E12] shadow-xs'
                : 'text-[#6B5340] hover:text-[#2D1E12]'
            }`}
          >
            손님 화면
          </button>
          <button
            type="button"
            onClick={onSelectCounterTab}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E4B19] sm:px-4 sm:text-sm ${
              !isDualView && activeTab === 'counter'
                ? 'bg-[#FFFDF9] text-[#2D1E12] shadow-xs'
                : 'text-[#6B5340] hover:text-[#2D1E12]'
            }`}
          >
            {!isCounterUnlocked && <Lock className="h-3.5 w-3.5 text-[#8F7763]" />}
            <span>카운터·포장대</span>
            {pendingCount > 0 && (
              <span className="font-mono text-xs font-bold tabular-nums text-[#9E4B19]">
                · {pendingCount}
              </span>
            )}
          </button>
        </nav>

        {/* Zone 3: Loyalty Lookup & Dual View Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenPointsModal}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-[#D9C7B0] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#3F2A1D] transition-colors hover:bg-[#F3ECE1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E4B19] sm:px-3.5 sm:text-sm"
          >
            <Award className="h-4 w-4 text-[#9E4B19]" />
            <span>내 포인트 / 구매이력</span>
          </button>

          <button
            type="button"
            onClick={onToggleDualView}
            aria-pressed={isDualView}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E4B19] sm:px-3.5 sm:text-sm ${
              isDualView
                ? 'bg-[#9E4B19] text-[#FFFDF9] hover:bg-[#853D13]'
                : 'bg-[#3F2A1D] text-[#FFFDF9] hover:bg-[#2D1E12]'
            }`}
          >
            <Columns2 className="h-4 w-4" />
            <span>{isDualView ? '나란히 보기 해제' : '화면 나란히 보기'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
