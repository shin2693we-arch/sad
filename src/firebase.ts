import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  calculateEarnedPoints,
  formatKoreanPhone,
  isValidKoreanPhone,
  maskKoreanPhone,
  normalizePhoneDigits,
} from './data/menu';
import {
  BakeryOrder,
  CustomerHistoryEntry,
  CustomerProfile,
  OrderItem,
} from './types/bakery';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

function toDateOrNull(value: unknown): Date | null {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  return null;
}

export function subscribeToTodayOrders(
  dateKey: string,
  onOrders: (orders: BakeryOrder[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'orders';
  const ordersQuery = query(collection(db, path), where('dateKey', '==', dateKey));

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const parsed: BakeryOrder[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          orderNumber: Number(data.orderNumber ?? 0),
          dateKey: String(data.dateKey ?? dateKey),
          items: Array.isArray(data.items) ? (data.items as OrderItem[]) : [],
          totalQuantity: Number(data.totalQuantity ?? 0),
          totalAmount: Number(data.totalAmount ?? 0),
          earnedPoints: Number(data.earnedPoints ?? 0),
          maskedPhone: typeof data.maskedPhone === 'string' ? data.maskedPhone : undefined,
          status: data.status === 'completed' ? 'completed' : 'pending',
          createdAt: toDateOrNull(data.createdAt),
          updatedAt: toDateOrNull(data.updatedAt),
          completedAt: toDateOrNull(data.completedAt),
        };
      });

      parsed.sort((a, b) => a.orderNumber - b.orderNumber);
      onOrders(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function placeBakeryOrder(
  rawItems: OrderItem[],
  dateKey: string,
  rawPhoneInput?: string
): Promise<{ orderId: string; orderNumber: number; earnedPoints: number }> {
  const sanitizedItems: OrderItem[] = rawItems
    .filter((item) => item.quantity > 0)
    .slice(0, 5)
    .map((item) => {
      const quantity = Math.min(Math.max(Math.trunc(item.quantity), 1), 99);
      const unitPrice = Math.trunc(item.unitPrice);
      return {
        id: item.id.slice(0, 32),
        name: item.name.slice(0, 30),
        unitPrice,
        quantity,
        subtotal: unitPrice * quantity,
      };
    });

  if (sanitizedItems.length === 0) {
    throw new Error('장바구니에 담긴 빵이 없습니다.');
  }

  const phoneDigits = normalizePhoneDigits(rawPhoneInput ?? '');
  const hasValidPhone = phoneDigits.length > 0 && isValidKoreanPhone(phoneDigits);
  if (phoneDigits.length > 0 && !hasValidPhone) {
    throw new Error('올바른 휴대폰 번호 10~11자리를 입력해 주세요 (예: 010-1234-5678).');
  }

  const totalQuantity = sanitizedItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = sanitizedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const earnedPoints = hasValidPhone ? calculateEarnedPoints(totalAmount) : 0;
  const maskedPhone = hasValidPhone ? maskKoreanPhone(phoneDigits) : undefined;
  const displayPhone = hasValidPhone ? formatKoreanPhone(phoneDigits) : '';

  const counterPath = `dailyCounters/${dateKey}`;
  const counterRef = doc(db, 'dailyCounters', dateKey);
  const orderRef = doc(collection(db, 'orders'));
  const customerRef = hasValidPhone ? doc(db, 'customers', phoneDigits) : null;
  const historyRef = hasValidPhone
    ? doc(db, 'customers', phoneDigits, 'history', orderRef.id)
    : null;

  try {
    const result = await runTransaction(db, async (transaction) => {
      // All reads MUST happen before any writes in a Firestore transaction
      const counterSnap = await transaction.get(counterRef);
      const customerSnap = customerRef ? await transaction.get(customerRef) : null;

      const nextOrderNumber = counterSnap.exists()
        ? Number(counterSnap.data().lastOrderNumber ?? 0) + 1
        : 1;

      if (counterSnap.exists()) {
        transaction.update(counterRef, {
          lastOrderNumber: nextOrderNumber,
          updatedAt: serverTimestamp(),
        });
      } else {
        transaction.set(counterRef, {
          dateKey,
          lastOrderNumber: nextOrderNumber,
          updatedAt: serverTimestamp(),
        });
      }

      const orderPayload: Record<string, unknown> = {
        orderNumber: nextOrderNumber,
        dateKey,
        items: sanitizedItems,
        totalQuantity,
        totalAmount,
        earnedPoints,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (maskedPhone) {
        orderPayload.maskedPhone = maskedPhone;
      }

      transaction.set(orderRef, orderPayload);

      if (customerRef && historyRef) {
        if (customerSnap && customerSnap.exists()) {
          const prevData = customerSnap.data();
          transaction.update(customerRef, {
            displayPhone,
            points: Number(prevData.points ?? 0) + earnedPoints,
            orderCount: Number(prevData.orderCount ?? 0) + 1,
            totalSpent: Number(prevData.totalSpent ?? 0) + totalAmount,
            updatedAt: serverTimestamp(),
          });
        } else {
          transaction.set(customerRef, {
            phone: phoneDigits,
            displayPhone,
            points: earnedPoints,
            orderCount: 1,
            totalSpent: totalAmount,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        transaction.set(historyRef, {
          orderId: orderRef.id,
          phone: phoneDigits,
          orderNumber: nextOrderNumber,
          dateKey,
          items: sanitizedItems,
          totalQuantity,
          totalAmount,
          earnedPoints,
          createdAt: serverTimestamp(),
        });
      }

      return {
        orderId: orderRef.id,
        orderNumber: nextOrderNumber,
        earnedPoints,
      };
    });

    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${counterPath} & orders/${orderRef.id}`);
  }
}

export async function completeOrderPacking(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
      completedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupCustomerLoyalty(rawPhoneInput: string): Promise<{
  profile: CustomerProfile | null;
  history: CustomerHistoryEntry[];
}> {
  const phoneDigits = normalizePhoneDigits(rawPhoneInput);
  if (!isValidKoreanPhone(phoneDigits)) {
    throw new Error('올바른 휴대폰 번호 10~11자리를 입력해 주세요.');
  }

  const profilePath = `customers/${phoneDigits}`;
  const historyPath = `customers/${phoneDigits}/history`;

  let profile: CustomerProfile | null = null;
  try {
    const profileSnap = await getDoc(doc(db, 'customers', phoneDigits));
    if (profileSnap.exists()) {
      const data = profileSnap.data();
      profile = {
        phone: String(data.phone ?? phoneDigits),
        displayPhone: String(data.displayPhone ?? formatKoreanPhone(phoneDigits)),
        points: Number(data.points ?? 0),
        orderCount: Number(data.orderCount ?? 0),
        totalSpent: Number(data.totalSpent ?? 0),
        createdAt: toDateOrNull(data.createdAt),
        updatedAt: toDateOrNull(data.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  let history: CustomerHistoryEntry[] = [];
  try {
    const historyQuery = query(
      collection(db, 'customers', phoneDigits, 'history'),
      where('phone', '==', phoneDigits)
    );
    const historySnap = await getDocs(historyQuery);
    history = historySnap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        orderId: String(data.orderId ?? docSnap.id),
        phone: String(data.phone ?? phoneDigits),
        orderNumber: Number(data.orderNumber ?? 0),
        dateKey: String(data.dateKey ?? ''),
        items: Array.isArray(data.items) ? (data.items as OrderItem[]) : [],
        totalQuantity: Number(data.totalQuantity ?? 0),
        totalAmount: Number(data.totalAmount ?? 0),
        earnedPoints: Number(data.earnedPoints ?? 0),
        createdAt: toDateOrNull(data.createdAt),
      };
    });

    history.sort((a, b) => {
      const timeA = a.createdAt ? a.createdAt.getTime() : 0;
      const timeB = b.createdAt ? b.createdAt.getTime() : 0;
      return timeB - timeA;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, historyPath);
  }

  return { profile, history };
}
