import { useMemo, useState } from 'react';
import {
  Award,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import {
  BAKERY_MENU,
  HERO_BAKERY_IMAGE,
  calculateEarnedPoints,
  formatKRW,
  formatKoreanDateLabel,
  formatKoreanPhone,
  formatPoints,
  getMenuImagePath,
  isValidKoreanPhone,
  normalizePhoneDigits,
} from '../data/menu';
import { BakeryOrder, OrderItem } from '../types/bakery';
import { BreadImage } from './BreadImage';
import { LiveOrderTrackerBar } from './LiveOrderTrackerBar';

interface CustomerOrderViewProps {
  todayDateKey: string;
  cartQuantities: Record<string, number>;
  phoneInput: string;
  onPhoneInputChange: (nextPhone: string) => void;
  onUpdateQuantity: (menuId: string, nextQty: number) => void;
  onClearCart: () => void;
  onSubmitOrder: (
    items: OrderItem[],
    phoneNumber: string
  ) => Promise<{ orderId: string; orderNumber: number; earnedPoints: number }>;
  trackedOrder: BakeryOrder | null;
  onOpenReceipt: (orderId: string) => void;
  onDismissTracker: () => void;
  isDualView?: boolean;
}

export function CustomerOrderView({
  todayDateKey,
  cartQuantities,
  phoneInput,
  onPhoneInputChange,
  onUpdateQuantity,
  onClearCart,
  onSubmitOrder,
  trackedOrder,
  onOpenReceipt,
  onDismissTracker,
  isDualView = false,
}: CustomerOrderViewProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const cartItems = useMemo<OrderItem[]>(() => {
    return BAKERY_MENU.filter((menu) => (cartQuantities[menu.id] ?? 0) > 0).map((menu) => {
      const quantity = cartQuantities[menu.id] ?? 0;
      return {
        id: menu.id,
        name: menu.name,
        unitPrice: menu.price,
        quantity,
        subtotal: menu.price * quantity,
      };
    });
  }, [cartQuantities]);

  const totalQuantity = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const totalAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.subtotal, 0),
    [cartItems]
  );

  const phoneDigits = normalizePhoneDigits(phoneInput);
  const hasPhoneInput = phoneDigits.length > 0;
  const phoneValid = isValidKoreanPhone(phoneDigits);
  const expectedPoints = phoneValid && totalAmount > 0 ? calculateEarnedPoints(totalAmount) : 0;

  async function handleOrderSubmit() {
    if (cartItems.length === 0 || isSubmitting) return;
    if (hasPhoneInput && !phoneValid) {
      setSubmitError('휴대폰 번호 10~11자리를 정확히 입력하거나 비워두세요 (예: 010-1234-5678).');
      return;
    }

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await onSubmitOrder(cartItems, phoneInput);
      onClearCart();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '주문 처리 중 문제가 발생했습니다. 다시 시도해 주세요.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className={
        isDualView
          ? 'space-y-6'
          : 'mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8'
      }
    >
      {/* Persistent Live Order Tracker Bar (visible in Dual View pane top, or floating bottom in single view) */}
      {trackedOrder && isDualView && (
        <LiveOrderTrackerBar
          order={trackedOrder}
          onOpenReceipt={() => onOpenReceipt(trackedOrder.id)}
          onDismiss={onDismissTracker}
          isCompact
        />
      )}

      {/* Compact Artisanal Hero (hidden in compact dual view to keep menu + cart immediately scannable) */}
      {!isDualView && (
        <section className="mb-8 overflow-hidden rounded-2xl border border-[#E5D9C8] bg-[#FFFDF9]">
          <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
            <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7 lg:p-10">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#7A593E]">
                <span>{formatKoreanDateLabel(todayDateKey)}</span>
                <span aria-hidden="true">·</span>
                <span>갓 구운 수제 제과점</span>
                <span aria-hidden="true">·</span>
                <span>주문 시 5% 포인트 자동 적립</span>
              </div>
              <h1 className="mt-3 max-w-xl font-serif text-3xl font-bold leading-snug tracking-tight text-[#2D1E12] [text-wrap:balance] sm:text-4xl">
                따뜻한 우드 오븐에서 방금 꺼낸 오늘의 빵
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#6B5340] sm:text-base">
                원하시는 빵의 수량을 선택하고 주문하기를 누르시면, 1번부터 순서대로 주문번호가 발급되어 카운터와 포장대에 실시간으로 전달됩니다.
              </p>
            </div>

            <div className="relative min-h-[200px] lg:col-span-5 lg:min-h-[250px]">
              <BreadImage
                src={HERO_BAKERY_IMAGE}
                alt="다이나믹 죽빵의 갓 구운 식빵과 단팥빵"
                className="h-full w-full object-cover lg:h-full"
              />
            </div>
          </div>
        </section>
      )}

      {/* Main Split: Menu Grid + Cart */}
      <div
        className={
          isDualView
            ? 'space-y-6'
            : 'grid grid-cols-1 items-start gap-8 lg:grid-cols-12'
        }
      >
        {/* Menu Cards */}
        <section
          className={isDualView ? '' : 'lg:col-span-8'}
          aria-labelledby="menu-section-heading"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5D9C8] pb-3">
            <h2
              id="menu-section-heading"
              className="font-serif text-xl font-bold text-[#2D1E12] sm:text-2xl"
            >
              오늘의 대표 메뉴 5종
            </h2>
            <span className="text-xs text-[#6B5340] sm:text-sm">
              수량을 선택하면 장바구니에 바로 담깁니다
            </span>
          </div>

          <div
            className={`grid gap-5 ${
              isDualView
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {BAKERY_MENU.map((item) => {
              const qty = cartQuantities[item.id] ?? 0;
              const isSelected = qty > 0;

              return (
                <article
                  key={item.id}
                  className={`flex flex-col overflow-hidden rounded-2xl border bg-[#FFFDF9] transition-all duration-150 ${
                    isSelected
                      ? 'border-[#9E4B19] shadow-sm'
                      : 'border-[#E5D9C8] hover:-translate-y-0.5 hover:border-[#CBB69C]'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F3ECE1]">
                    <BreadImage
                      src={item.imagePath}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <p className="text-xs font-medium text-[#8F7763]">{item.category}</p>
                      <div className="mt-1 flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-lg font-bold text-[#2D1E12] sm:text-xl">
                          {item.name}
                        </h3>
                        <span className="font-mono text-base font-bold tabular-nums text-[#9E4B19]">
                          {formatKRW(item.price)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#6B5340] sm:text-sm">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#EFE6D8] pt-3.5">
                      <span className="text-xs font-medium text-[#6B5340]">수량 선택</span>
                      <div className="flex items-center gap-1 rounded-xl border border-[#E5D9C8] bg-[#FAF6F0] p-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, Math.max(0, qty - 1))}
                          disabled={qty === 0}
                          aria-label={`${item.name} 수량 줄이기`}
                          className="flex h-10 w-10 items-center justify-center rounded-lg text-[#3F2A1D] transition-colors duration-150 hover:bg-[#EFE6D8] disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span
                          className="min-w-[2rem] text-center font-mono text-base font-bold tabular-nums text-[#2D1E12]"
                          aria-live="polite"
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, Math.min(99, qty + 1))}
                          aria-label={`${item.name} 수량 늘리기`}
                          className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#9E4B19] text-[#FFFDF9] transition-colors duration-150 hover:bg-[#853D13]"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Cart & Loyalty Point Checkout */}
        <aside
          id="customer-cart-panel"
          className={isDualView ? '' : 'lg:sticky lg:top-20 lg:col-span-4'}
          aria-label="장바구니 및 주문 접수"
        >
          <div className="rounded-2xl border border-[#E5D9C8] bg-[#FFFDF9] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E5D9C8] pb-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#9E4B19]" />
                <h2 className="font-serif text-xl font-bold text-[#2D1E12]">장바구니</h2>
              </div>
              {cartItems.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-xs font-medium text-[#8F7763] underline-offset-4 hover:text-[#2D1E12] hover:underline"
                >
                  전체 비우기
                </button>
              )}
            </div>

            {cartItems.length === 0 ? (
              <div className="py-8 text-center">
                <UtensilsCrossed className="mx-auto h-8 w-8 stroke-[1.5] text-[#B8A590]" />
                <p className="mt-3 text-sm font-medium text-[#5C4533]">
                  아직 담은 빵이 없습니다
                </p>
                <p className="mt-1 text-xs text-[#8F7763]">
                  메뉴에서 원하시는 빵의 + 버튼을 눌러 담아주세요.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#EFE6D8] py-2">
                {cartItems.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2.5 py-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <BreadImage
                        src={getMenuImagePath(item.id, item.name)}
                        alt={item.name}
                        className="h-11 w-14 shrink-0 rounded-lg border border-[#E5D9C8] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#2D1E12]">{item.name}</p>
                        <p className="mt-0.5 font-mono text-xs tabular-nums text-[#8F7763]">
                          {formatKRW(item.unitPrice)} × {item.quantity}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <div className="flex items-center rounded-lg border border-[#E5D9C8] bg-[#FAF6F0]">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                          aria-label={`${item.name} 1개 빼기`}
                          className="flex h-8 w-8 items-center justify-center text-[#3F2A1D] hover:bg-[#EFE6D8]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[1.5rem] text-center font-mono text-xs font-bold tabular-nums text-[#2D1E12]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, Math.min(99, item.quantity + 1))}
                          aria-label={`${item.name} 1개 더하기`}
                          className="flex h-8 w-8 items-center justify-center text-[#3F2A1D] hover:bg-[#EFE6D8]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="min-w-[4.5rem] text-right font-mono text-sm font-bold tabular-nums text-[#2D1E12]">
                        {formatKRW(item.subtotal)}
                      </span>

                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, 0)}
                        aria-label={`${item.name} 장바구니에서 삭제`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8F7763] transition-colors hover:bg-[#F3ECE1] hover:text-[#9E4B19]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* 5% Loyalty Phone Input */}
            <div className="mt-2 border-t border-[#E5D9C8] pt-4">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={isDualView ? 'dual-customer-phone' : 'customer-phone'}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C4533]"
                >
                  <Award className="h-3.5 w-3.5 text-[#9E4B19]" />
                  휴대폰 번호 (5% 포인트 적립)
                </label>
                {expectedPoints > 0 && (
                  <span className="font-mono text-xs font-bold tabular-nums text-[#9E4B19]">
                    +{formatPoints(expectedPoints)} 적립 예정
                  </span>
                )}
              </div>
              <div className="relative mt-2">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8F7763]" />
                <input
                  id={isDualView ? 'dual-customer-phone' : 'customer-phone'}
                  type="tel"
                  inputMode="numeric"
                  value={phoneInput}
                  onChange={(e) => {
                    setSubmitError(null);
                    onPhoneInputChange(formatKoreanPhone(e.target.value));
                  }}
                  placeholder="010-1234-5678 (선택 입력)"
                  className="h-11 w-full rounded-xl border border-[#D9C7B0] bg-[#FAF6F0] pr-3 pl-10 font-mono text-sm text-[#2D1E12] placeholder:text-[#A38E79] focus:border-[#9E4B19] focus:bg-[#FFFDF9] focus:outline-none"
                />
              </div>
            </div>

            {/* Totals & Order Button */}
            <div className="mt-4 border-t border-[#EFE6D8] pt-4">
              <div className="flex items-center justify-between text-sm text-[#6B5340]">
                <span>총 주문 수량</span>
                <span className="font-mono font-semibold tabular-nums text-[#2D1E12]">
                  {totalQuantity}개
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-base font-bold text-[#2D1E12]">결제금액</span>
                <span className="font-mono text-2xl font-bold tabular-nums text-[#9E4B19]">
                  {formatKRW(totalAmount)}
                </span>
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-[#DC2626]/30 bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
                >
                  {submitError}
                </p>
              )}

              <button
                type="button"
                disabled={cartItems.length === 0 || isSubmitting}
                onClick={handleOrderSubmit}
                className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#9E4B19] px-5 py-3 text-base font-bold text-[#FFFDF9] transition-colors duration-150 hover:bg-[#853D13] disabled:cursor-not-allowed disabled:bg-[#D8CBB8] disabled:text-[#8F7763]"
              >
                {isSubmitting ? '주문번호 발급 중...' : '주문하기'}
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Floating Live Order Tracker Bar in single view (remains visible after closing receipt popup) */}
      {trackedOrder && !isDualView && (
        <div className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-[780px]">
          <LiveOrderTrackerBar
            order={trackedOrder}
            onOpenReceipt={() => onOpenReceipt(trackedOrder.id)}
            onDismiss={onDismissTracker}
          />
        </div>
      )}
    </div>
  );
}
