import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Lock, PackageCheck, Search } from 'lucide-react';
import {
  formatKRW,
  formatKoreanDateLabel,
  formatOrderTime,
  formatPoints,
  getMenuImagePath,
} from '../data/menu';
import { BakeryOrder } from '../types/bakery';
import { BreadImage } from './BreadImage';

interface CounterPackingViewProps {
  todayDateKey: string;
  orders: BakeryOrder[];
  isLoading: boolean;
  onCompleteOrder: (orderId: string) => Promise<void>;
  onLockCounter: () => void;
  onGoToCustomer?: () => void;
  isDualView?: boolean;
}

type StatusFilter = 'all' | 'pending' | 'completed';

export function CounterPackingView({
  todayDateKey,
  orders,
  isLoading,
  onCompleteOrder,
  onLockCounter,
  onGoToCustomer,
  isDualView = false,
}: CounterPackingViewProps) {
  const [completingIds, setCompletingIds] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const pendingOrders = useMemo(
    () => orders.filter((order) => order.status === 'pending'),
    [orders]
  );

  const completedOrders = useMemo(
    () => orders.filter((order) => order.status === 'completed'),
    [orders]
  );

  const totalRevenue = useMemo(
    () => orders.reduce((sum, order) => sum + order.totalAmount, 0),
    [orders]
  );

  const filteredTableOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...orders]
      .sort((a, b) => b.orderNumber - a.orderNumber)
      .filter((order) => {
        if (statusFilter !== 'all' && order.status !== statusFilter) {
          return false;
        }
        if (!q) return true;
        const numberMatch =
          `${order.orderNumber}번`.includes(q) || String(order.orderNumber).includes(q);
        const breadMatch = order.items.some((item) => item.name.toLowerCase().includes(q));
        return numberMatch || breadMatch;
      });
  }, [orders, statusFilter, searchQuery]);

  async function handlePackComplete(orderId: string) {
    if (completingIds[orderId]) return;
    setActionError(null);
    setCompletingIds((prev) => ({ ...prev, [orderId]: true }));
    try {
      await onCompleteOrder(orderId);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : '포장 완료 처리 중 오류가 발생했습니다.';
      setActionError(msg);
    } finally {
      setCompletingIds((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
    }
  }

  return (
    <div
      className={
        isDualView
          ? 'space-y-8'
          : 'mx-auto max-w-[1320px] space-y-10 px-4 py-6 sm:px-6 lg:px-8 lg:py-8'
      }
    >
      {/* Header & Summary KPI Strip */}
      <section className="rounded-2xl border border-[#E5D9C8] bg-[#FFFDF9] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5D9C8] pb-5">
          <div>
            <p className="text-xs font-medium text-[#8F7763]">
              {formatKoreanDateLabel(todayDateKey)} · 실시간 카운터 연동
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-[#2D1E12] sm:text-3xl">
              카운터·포장대 작업 현황
            </h1>
          </div>

          <button
            type="button"
            onClick={onLockCounter}
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-[#D9C7B0] bg-[#FAF6F0] px-3.5 py-2 text-xs font-bold text-[#3F2A1D] transition-colors hover:bg-[#EFE6D8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9E4B19] sm:text-sm"
          >
            <Lock className="h-4 w-4 text-[#9E4B19]" />
            카운터 화면 잠금
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 divide-y divide-[#EFE6D8] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="pb-4 sm:pr-5 sm:pb-0">
            <p className="text-xs font-medium text-[#8F7763]">포장 대기</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#B45309] sm:text-3xl">
              {pendingOrders.length}건
            </p>
          </div>
          <div className="pb-4 pl-4 sm:px-5 sm:pb-0">
            <p className="text-xs font-medium text-[#8F7763]">포장 완료</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#15803D] sm:text-3xl">
              {completedOrders.length}건
            </p>
          </div>
          <div className="pt-4 sm:px-5 sm:pt-0">
            <p className="text-xs font-medium text-[#8F7763]">오늘 전체 주문</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#2D1E12] sm:text-3xl">
              {orders.length}건
            </p>
          </div>
          <div className="pt-4 pl-4 sm:pl-5 sm:pt-0">
            <p className="text-xs font-medium text-[#8F7763]">오늘 총 매출</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#9E4B19] sm:text-2xl">
              {formatKRW(totalRevenue)}
            </p>
          </div>
        </div>
      </section>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B91C1C]"
        >
          {actionError}
        </div>
      )}

      {/* Section 1: Real-time Pending Packing Cards with Bread Photo Checklists */}
      <section aria-labelledby="packing-queue-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5D9C8] pb-3">
          <h2
            id="packing-queue-heading"
            className="font-serif text-xl font-bold text-[#2D1E12] sm:text-2xl"
          >
            실시간 포장 대기 주문
          </h2>
          <span className="text-xs text-[#6B5340] sm:text-sm">
            빵 사진을 확인하고 포장 후 [포장 완료]를 눌러주세요
          </span>
        </div>

        {isLoading ? (
          <div
            className={`grid gap-5 ${
              isDualView ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {[1, 2].map((slot) => (
              <div
                key={slot}
                className="h-60 animate-pulse rounded-2xl border border-[#E5D9C8] bg-[#F3ECE1]/70 p-6"
              />
            ))}
          </div>
        ) : pendingOrders.length === 0 ? (
          <div className="rounded-2xl border border-[#E5D9C8] bg-[#FFFDF9] px-6 py-10 text-center">
            <PackageCheck className="mx-auto h-10 w-10 stroke-[1.5] text-[#9E4B19]/70" />
            <h3 className="mt-3 font-serif text-lg font-bold text-[#2D1E12]">
              현재 포장 대기 중인 주문이 없습니다
            </h3>
            <p className="mt-1 text-sm text-[#6B5340]">
              손님 화면에서 새 주문이 들어오면 이곳에 즉시 카드가 나타납니다.
            </p>
            {onGoToCustomer && !isDualView && (
              <button
                type="button"
                onClick={onGoToCustomer}
                className="mt-5 inline-flex items-center rounded-xl border border-[#CBB69C] bg-[#FAF6F0] px-4 py-2 text-sm font-semibold text-[#3F2A1D] transition-colors hover:bg-[#EFE6D8]"
              >
                손님 화면으로 이동
              </button>
            )}
          </div>
        ) : (
          <div
            className={`grid gap-5 ${
              isDualView ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {pendingOrders.map((order) => {
              const isCompleting = Boolean(completingIds[order.id]);

              return (
                <article
                  key={order.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#CBB69C] bg-[#FFFDF9] p-5 shadow-xs sm:p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 border-b border-[#EFE6D8] pb-3.5">
                      <div>
                        <span className="text-xs font-medium text-[#8F7763]">주문번호</span>
                        <p className="font-mono text-3xl font-bold tabular-nums text-[#2D1E12]">
                          {order.orderNumber}번
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309]">
                          <Clock className="h-3.5 w-3.5" />
                          포장 대기
                        </span>
                        <p className="mt-1 font-mono text-xs tabular-nums text-[#8F7763]">
                          {formatOrderTime(order.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* Counter Packing Checklist with Real Bread Photos */}
                    <ul className="divide-y divide-[#F3ECE1] py-2">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 py-2.5"
                        >
                          <div className="flex items-center gap-3">
                            <BreadImage
                              src={getMenuImagePath(item.id, item.name)}
                              alt={item.name}
                              className="h-12 w-15 shrink-0 rounded-xl border border-[#E5D9C8] object-cover"
                            />
                            <div>
                              <span className="text-base font-bold text-[#2D1E12]">
                                {item.name}
                              </span>
                              <p className="font-mono text-xs tabular-nums text-[#8F7763]">
                                개당 {formatKRW(item.unitPrice)}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-lg font-bold tabular-nums text-[#9E4B19]">
                            {item.quantity}개
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-3 border-t border-[#E5D9C8] pt-4">
                    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-[#6B5340]">
                        총 <strong className="font-mono tabular-nums text-[#2D1E12]">{order.totalQuantity}</strong>개
                        {order.earnedPoints > 0 && (
                          <span className="ml-2 font-mono text-xs font-semibold text-[#9E4B19]">
                            · 적립 +{formatPoints(order.earnedPoints)}
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-base font-bold tabular-nums text-[#2D1E12]">
                        {formatKRW(order.totalAmount)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isCompleting}
                      onClick={() => handlePackComplete(order.id)}
                      className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#3F2A1D] px-4 py-3 text-sm font-bold text-[#FFFDF9] transition-colors duration-150 hover:bg-[#2D1E12] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {isCompleting ? '처리 중...' : '포장 완료'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Today's Full Orders Table */}
      <section aria-labelledby="orders-table-heading">
        <div className="mb-4 flex flex-col justify-between gap-3 border-b border-[#E5D9C8] pb-4 sm:flex-row sm:items-center">
          <div>
            <h2
              id="orders-table-heading"
              className="font-serif text-xl font-bold text-[#2D1E12] sm:text-2xl"
            >
              오늘 들어온 전체 주문 목록
            </h2>
            <p className="mt-0.5 text-xs text-[#6B5340] sm:text-sm">
              오늘 접수된 모든 주문 내역과 포장 완료 시간입니다
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8F7763]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="번호 또는 빵 이름"
                aria-label="주문번호 또는 빵 이름 검색"
                className="h-10 w-44 rounded-xl border border-[#E5D9C8] bg-[#FFFDF9] pr-3 pl-9 text-sm text-[#2D1E12] placeholder:text-[#A38E79] focus:border-[#9E4B19] focus:outline-none"
              />
            </div>

            <div
              role="group"
              aria-label="주문 상태 필터"
              className="flex items-center gap-1 rounded-xl border border-[#E5D9C8] bg-[#F3ECE1] p-1"
            >
              {(
                [
                  { id: 'all', label: '전체' },
                  { id: 'pending', label: '포장 대기' },
                  { id: 'completed', label: '포장 완료' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setStatusFilter(option.id)}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    statusFilter === option.id
                      ? 'bg-[#FFFDF9] text-[#2D1E12] shadow-xs'
                      : 'text-[#6B5340] hover:text-[#2D1E12]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E5D9C8] bg-[#FFFDF9]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5D9C8] bg-[#F6EFE5] text-xs font-semibold text-[#6B5340]">
                  <th scope="col" className="px-4 py-3.5">
                    주문번호
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    주문 시각
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    주문 내역
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    수량
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    결제금액
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    상태
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    완료 시각
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE6D8]">
                {filteredTableOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#8F7763]">
                      {orders.length === 0
                        ? '오늘 아직 접수된 주문이 없습니다.'
                        : '선택한 조건에 맞는 주문이 없습니다.'}
                    </td>
                  </tr>
                ) : (
                  filteredTableOrders.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-[#FAF6F0]/70">
                      <td className="px-4 py-3 font-mono text-base font-bold tabular-nums text-[#2D1E12]">
                        {order.orderNumber}번
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#6B5340]">
                        {formatOrderTime(order.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-[#2D1E12]">
                        {order.items.map((item) => `${item.name} ${item.quantity}`).join(', ')}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-[#2D1E12]">
                        {order.totalQuantity}개
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#2D1E12]">
                        {formatKRW(order.totalAmount)}
                      </td>
                      <td className="px-4 py-3">
                        {order.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            포장 완료
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                            <Clock className="h-3.5 w-3.5" />
                            포장 대기
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#6B5340]">
                        {order.completedAt ? formatOrderTime(order.completedAt) : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
