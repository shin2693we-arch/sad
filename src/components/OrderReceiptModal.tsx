import { useEffect } from 'react';
import { Award, CheckCircle2, Clock, Receipt, X } from 'lucide-react';
import {
  formatKRW,
  formatOrderTime,
  formatPoints,
  getMenuImagePath,
} from '../data/menu';
import { BakeryOrder } from '../types/bakery';
import { BreadImage } from './BreadImage';

interface OrderReceiptModalProps {
  order: BakeryOrder | null;
  onClose: () => void;
}

export function OrderReceiptModal({ order, onClose }: OrderReceiptModalProps) {
  useEffect(() => {
    if (!order) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const isCompleted = order.status === 'completed';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E12]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#D9C7B0] bg-[#FFFDF9] shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5D9C8] bg-[#F6EFE5] px-6 py-4">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-[#9E4B19]" />
            <h2 id="receipt-modal-title" className="font-serif text-lg font-bold text-[#2D1E12]">
              다이나믹 죽빵 주문 영수증
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="영수증 창 닫기"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8F7763] hover:bg-[#EFE6D8] hover:text-[#2D1E12]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Ticket Number & Live Status */}
        <div className="border-b border-[#EFE6D8] px-6 py-6 text-center">
          <p className="text-xs font-medium text-[#8F7763]">발급된 주문번호</p>
          <p className="mt-1 font-mono text-5xl font-bold tabular-nums tracking-tight text-[#2D1E12]">
            #{order.orderNumber}번
          </p>
          <p className="mt-1.5 font-mono text-xs tabular-nums text-[#8F7763]">
            접수 시각 {formatOrderTime(order.createdAt)}
          </p>

          <div className="mt-4 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold">
            {isCompleted ? (
              <span className="inline-flex items-center gap-1.5 text-[#15803D]">
                <CheckCircle2 className="h-4 w-4" />
                포장이 완료되었습니다! 카운터에서 픽업해 주세요
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[#B45309]">
                <Clock className="h-4 w-4" />
                포장 대기 중 — 정성껏 빵을 담고 있습니다
              </span>
            )}
          </div>
        </div>

        {/* Ordered Items with Bread Photos */}
        <div className="max-h-[42vh] overflow-y-auto px-6 py-4">
          <p className="text-xs font-semibold text-[#8F7763]">주문 내역</p>
          <ul className="mt-2.5 divide-y divide-[#EFE6D8]">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-3">
                  <BreadImage
                    src={getMenuImagePath(item.id, item.name)}
                    alt={item.name}
                    className="h-11 w-14 shrink-0 rounded-lg border border-[#E5D9C8] object-cover"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#2D1E12]">{item.name}</p>
                    <p className="font-mono text-xs tabular-nums text-[#8F7763]">
                      {formatKRW(item.unitPrice)} × {item.quantity}개
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-[#2D1E12]">
                  {formatKRW(item.subtotal)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Payment & Loyalty Points Summary */}
        <div className="border-t border-[#E5D9C8] bg-[#FAF6F0] px-6 py-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-bold text-[#2D1E12]">
              총 결제금액 ({order.totalQuantity}개)
            </span>
            <span className="font-mono text-xl font-bold tabular-nums text-[#9E4B19]">
              {formatKRW(order.totalAmount)}
            </span>
          </div>

          {order.earnedPoints > 0 ? (
            <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#DFD2C0] bg-[#FFFDF9] px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#5C4533]">
                <Award className="h-4 w-4 text-[#9E4B19]" />
                5% 포인트 적립 완료 {order.maskedPhone ? `(${order.maskedPhone})` : ''}
              </span>
              <span className="font-mono text-sm font-bold tabular-nums text-[#9E4B19]">
                +{formatPoints(order.earnedPoints)}
              </span>
            </div>
          ) : (
            <p className="mt-2 text-xs text-[#8F7763]">
              휴대폰 번호 미입력 주문 (포인트 미적립)
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-[#3F2A1D] text-sm font-bold text-[#FFFDF9] transition-colors hover:bg-[#2D1E12]"
          >
            확인 (닫아도 진행 상태는 계속 표시됩니다)
          </button>
        </div>
      </div>
    </div>
  );
}
