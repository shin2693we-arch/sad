export type TabView = 'customer' | 'counter';

export type OrderStatus = 'pending' | 'completed';

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  imagePath: string;
}

export interface OrderItem {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface BakeryOrder {
  id: string;
  orderNumber: number;
  dateKey: string;
  items: OrderItem[];
  totalQuantity: number;
  totalAmount: number;
  earnedPoints: number;
  maskedPhone?: string;
  status: OrderStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
  completedAt: Date | null;
}

export interface CustomerProfile {
  phone: string;
  displayPhone: string;
  points: number;
  orderCount: number;
  totalSpent: number;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface CustomerHistoryEntry {
  id: string;
  orderId: string;
  phone: string;
  orderNumber: number;
  dateKey: string;
  items: OrderItem[];
  totalQuantity: number;
  totalAmount: number;
  earnedPoints: number;
  createdAt: Date | null;
}
