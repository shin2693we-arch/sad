import { useEffect, useMemo, useRef, useState } from 'react';
import {
  getTodayDateKey,
  playBakeryReadyChime,
} from './data/menu';
import {
  completeOrderPacking,
  placeBakeryOrder,
  subscribeToTodayOrders,
} from './firebase';
import { TopNav } from './components/TopNav';
import { CustomerOrderView } from './components/CustomerOrderView';
import { CounterPackingView } from './components/CounterPackingView';
import { CounterPinModal } from './components/CounterPinModal';
import { PointsLookupModal } from './components/PointsLookupModal';
import { OrderReceiptModal } from './components/OrderReceiptModal';
import { BakeryOrder, OrderItem, OrderStatus, TabView } from './types/bakery';

const TRACKED_ORDER_STORAGE_KEY = 'dynamic_jukppang_tracked_order_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabView>('customer');
  const [isDualView, setIsDualView] = useState(false);
  const [isCounterUnlocked, setIsCounterUnlocked] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isPointsModalOpen, setIsPointsModalOpen] = useState(false);

  const [todayDateKey, setTodayDateKey] = useState<string>(() => getTodayDateKey());
  const [orders, setOrders] = useState<BakeryOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>({});
  const [phoneInput, setPhoneInput] = useState('');
  const [lastUsedPhone, setLastUsedPhone] = useState('');

  const [receiptOrderId, setReceiptOrderId] = useState<string | null>(null);
  const [trackedOrderId, setTrackedOrderId] = useState<string | null>(() => {
    try {
      const saved = window.localStorage.getItem(TRACKED_ORDER_STORAGE_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved) as { dateKey?: string; orderId?: string };
      if (parsed.dateKey === getTodayDateKey() && typeof parsed.orderId === 'string') {
        return parsed.orderId;
      }
      return null;
    } catch {
      return null;
    }
  });

  const prevStatusMapRef = useRef<Record<string, OrderStatus>>({});

  useEffect(() => {
    const interval = window.setInterval(() => {
      const currentKey = getTodayDateKey();
      setTodayDateKey((prev) => (prev !== currentKey ? currentKey : prev));
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    setIsLoadingOrders(true);
    setFirestoreError(null);

    const unsubscribe = subscribeToTodayOrders(
      todayDateKey,
      (liveOrders) => {
        setOrders(liveOrders);
        setIsLoadingOrders(false);
      },
      (err) => {
        setIsLoadingOrders(false);
        setFirestoreError(err.message);
      }
    );

    return () => unsubscribe();
  }, [todayDateKey]);

  // Persist tracked order id for today
  useEffect(() => {
    try {
      if (trackedOrderId) {
        window.localStorage.setItem(
          TRACKED_ORDER_STORAGE_KEY,
          JSON.stringify({ dateKey: todayDateKey, orderId: trackedOrderId })
        );
      } else {
        window.localStorage.removeItem(TRACKED_ORDER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [todayDateKey, trackedOrderId]);

  // Play chime when the customer's tracked order transitions from pending -> completed
  useEffect(() => {
    const prevMap = prevStatusMapRef.current;
    const nextMap: Record<string, OrderStatus> = {};

    for (const order of orders) {
      nextMap[order.id] = order.status;
      if (
        trackedOrderId &&
        order.id === trackedOrderId &&
        prevMap[order.id] === 'pending' &&
        order.status === 'completed'
      ) {
        playBakeryReadyChime();
      }
    }

    prevStatusMapRef.current = nextMap;
  }, [orders, trackedOrderId]);

  const pendingCount = useMemo(
    () => orders.filter((order) => order.status === 'pending').length,
    [orders]
  );

  const trackedOrder = useMemo(() => {
    if (!trackedOrderId) return null;
    return orders.find((order) => order.id === trackedOrderId) ?? null;
  }, [orders, trackedOrderId]);

  const receiptOrder = useMemo(() => {
    if (!receiptOrderId) return null;
    return orders.find((order) => order.id === receiptOrderId) ?? null;
  }, [orders, receiptOrderId]);

  function handleUpdateQuantity(menuId: string, nextQty: number) {
    setCartQuantities((prev) => {
      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[menuId];
        return next;
      }
      return { ...prev, [menuId]: Math.min(99, nextQty) };
    });
  }

  function handleClearCart() {
    setCartQuantities({});
  }

  async function handleSubmitOrder(items: OrderItem[], customerPhone: string) {
    const result = await placeBakeryOrder(items, todayDateKey, customerPhone);
    if (customerPhone.trim()) {
      setLastUsedPhone(customerPhone);
    }
    setTrackedOrderId(result.orderId);
    setReceiptOrderId(result.orderId);
    return result;
  }

  function handleSelectCustomerTab() {
    setIsDualView(false);
    setActiveTab('customer');
  }

  function handleSelectCounterTab() {
    if (isCounterUnlocked) {
      setIsDualView(false);
      setActiveTab('counter');
    } else {
      setIsPinModalOpen(true);
    }
  }

  function handlePinUnlock() {
    setIsCounterUnlocked(true);
    setIsPinModalOpen(false);
    setIsDualView(false);
    setActiveTab('counter');
  }

  function handleLockCounter() {
    setIsCounterUnlocked(false);
    setIsDualView(false);
    setActiveTab('customer');
  }

  function handleToggleDualView() {
    setIsDualView((prev) => !prev);
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#2D1E12]">
      <TopNav
        activeTab={activeTab}
        isDualView={isDualView}
        isCounterUnlocked={isCounterUnlocked}
        pendingCount={pendingCount}
        onSelectCustomerTab={handleSelectCustomerTab}
        onSelectCounterTab={handleSelectCounterTab}
        onToggleDualView={handleToggleDualView}
        onOpenPointsModal={() => setIsPointsModalOpen(true)}
      />

      {firestoreError && (
        <div className="mx-auto mt-4 max-w-[1640px] px-4 sm:px-6 lg:px-8">
          <div
            role="alert"
            className="rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
          >
            실시간 주문 데이터를 불러오는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.
          </div>
        </div>
      )}

      <main className={trackedOrder && !isDualView ? 'pb-24' : ''}>
        {isDualView ? (
          <div className="mx-auto max-w-[1640px] px-4 py-6 sm:px-6 lg:px-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5D9C8] bg-[#F6EFE5] px-4 py-2.5 text-xs text-[#5C4533]">
              <span className="font-semibold">
                화면 나란히 보기 모드 — 왼쪽에서 주문하면 오른쪽 카운터에 즉시 표시되고, 오른쪽에서 포장 완료를 누르면 왼쪽 알림이 즉시 바뀝니다.
              </span>
            </div>

            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#E5D9C8] bg-[#FAF6F0] p-4 sm:p-5 lg:col-span-6">
                <div className="mb-4 border-b border-[#E5D9C8] pb-2.5">
                  <span className="font-serif text-lg font-bold text-[#9E4B19]">
                    손님 주문 화면
                  </span>
                </div>
                <CustomerOrderView
                  todayDateKey={todayDateKey}
                  cartQuantities={cartQuantities}
                  phoneInput={phoneInput}
                  onPhoneInputChange={setPhoneInput}
                  onUpdateQuantity={handleUpdateQuantity}
                  onClearCart={handleClearCart}
                  onSubmitOrder={handleSubmitOrder}
                  trackedOrder={trackedOrder}
                  onOpenReceipt={(id) => setReceiptOrderId(id)}
                  onDismissTracker={() => setTrackedOrderId(null)}
                  isDualView
                />
              </div>

              <div className="rounded-2xl border border-[#D9C7B0] bg-[#F6EFE5]/45 p-4 sm:p-5 lg:col-span-6">
                <div className="mb-4 border-b border-[#E5D9C8] pb-2.5">
                  <span className="font-serif text-lg font-bold text-[#3F2A1D]">
                    카운터·포장대 화면
                  </span>
                </div>
                <CounterPackingView
                  todayDateKey={todayDateKey}
                  orders={orders}
                  isLoading={isLoadingOrders}
                  onCompleteOrder={completeOrderPacking}
                  onLockCounter={handleLockCounter}
                  isDualView
                />
              </div>
            </div>
          </div>
        ) : activeTab === 'customer' ? (
          <CustomerOrderView
            todayDateKey={todayDateKey}
            cartQuantities={cartQuantities}
            phoneInput={phoneInput}
            onPhoneInputChange={setPhoneInput}
            onUpdateQuantity={handleUpdateQuantity}
            onClearCart={handleClearCart}
            onSubmitOrder={handleSubmitOrder}
            trackedOrder={trackedOrder}
            onOpenReceipt={(id) => setReceiptOrderId(id)}
            onDismissTracker={() => setTrackedOrderId(null)}
          />
        ) : (
          <CounterPackingView
            todayDateKey={todayDateKey}
            orders={orders}
            isLoading={isLoadingOrders}
            onCompleteOrder={completeOrderPacking}
            onLockCounter={handleLockCounter}
            onGoToCustomer={handleSelectCustomerTab}
          />
        )}
      </main>

      <footer className="mt-14 border-t border-[#E5D9C8] bg-[#F3ECE1]/60 py-6">
        <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#8F7763] sm:px-6 lg:px-8">
          <span className="font-serif font-bold text-[#5C4533]">다이나믹 죽빵</span>
          <span>따뜻한 우드 오븐 제과점 · 실시간 주문 및 포인트 적립</span>
        </div>
      </footer>

      <CounterPinModal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        onUnlock={handlePinUnlock}
      />

      <PointsLookupModal
        isOpen={isPointsModalOpen}
        initialPhone={lastUsedPhone || phoneInput}
        onClose={() => setIsPointsModalOpen(false)}
      />

      <OrderReceiptModal
        order={receiptOrder}
        onClose={() => setReceiptOrderId(null)}
      />
    </div>
  );
}
