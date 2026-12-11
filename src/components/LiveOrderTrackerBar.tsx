import { CheckCircle2, Clock, Receipt, X } from 'lucide-react';
import { formatKRW } from '../data/menu';
import { BakeryOrder } from '../types/bakery';

interface LiveOrderTrackerBarProps {
  order: BakeryOrder;
  onOpenReceipt: () => void;
  onDismiss: () => void;
  isCompact?: boolean;
}

export function LiveOrderTrackerBar({
  order,
  onOpenReceipt,
  onDismiss,
  isCompact = false,
}: LiveOrderTrackerBarProps) {
  const isCompleted = order.status === 'completed';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl border shadow-lg transition-colors duration-200 ${
        isCompleted
          ? 'border-[#15803D]/40 bg-[#ECFDF5] text-[#14532D]'
          : 'border-[#CBB69C] bg-[#3F2A1D] text-[#FFFDF9]'
      } ${isCompact ? 'p-3.5' : 'px-5 py-3.5'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isCompleted ? 'bg-[#15803D] text-white' : 'bg-[#9E4B19] text-[#FFFDF9]'
            }`}
          >
            {isCompleted ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
          </div>

          <div className="min-w-0 flex-1">
            {isCompleted ? (
              <p className="text-sm font-bold leading-snug sm:text-base">
                🎉 [#{order.orderNumber}번] 빵 포장이 완료되었습니다! 카운터에서 픽업해주세요
              </p>
            ) : (
              <p className="text-sm font-bold leading-snug sm:text-base">
                [#{order.orderNumber}번] 주문 접수 완료 · 정성껏 빵을 포장하고 있습니다
              </p>
            )}
            <p
              className={`mt-0.5 truncate text-xs ${
                isCompleted ? 'text-[#166534]' : 'text-[#E5D9C8]'
              }`}
            >
              {order.items.map((item) => `${item.name} ${item.quantity}`).join(', ')} ·{' '}
              <span className="font-mono tabular-nums">{formatKRW(order.totalAmount)}</span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenReceipt}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
              isCompleted
                ? 'bg-[#15803D] text-white hover:bg-[#166534]'
                : 'bg-[#FFFDF9] text-[#2D1E12] hover:bg-[#F3ECE1]'
            }`}
          >
            <Receipt className="h-3.5 w-3.5" />
            영수증 다시 보기
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="주문 진행 알림 닫기"
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
              isCompleted
                ? 'text-[#166534] hover:bg-[#DCFCE7]'
                : 'text-[#D6C5B0] hover:bg-[#523828] hover:text-white'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
