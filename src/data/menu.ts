import { MenuItem } from '../types/bakery';

export const HERO_BAKERY_IMAGE = '/src/assets/images/hero_bakery_breads_1794536899347.jpg';

export const BAKERY_MENU: MenuItem[] = [
  {
    id: 'shokupan',
    name: '식빵',
    price: 5000,
    category: '시그니처 식빵',
    description: '생우유와 발효 버터를 듬뿍 넣어 결대로 촉촉하게 찢어지는 담백한 식빵',
    imagePath: '/src/assets/images/menu_shokupan_1794536898624.jpg',
  },
  {
    id: 'red-bean-bun',
    name: '단팥빵',
    price: 3000,
    category: '전통 단과자빵',
    description: '직접 쒀낸 국내산 통팥 앙금을 얇고 부드러운 빵피에 가득 채운 옛날 단팥빵',
    imagePath: '/src/assets/images/menu_red_bean_bun_1794536900109.jpg',
  },
  {
    id: 'salt-bread',
    name: '소금빵',
    price: 3500,
    category: '버터 페이스트리',
    description: '바삭한 버터 바닥면과 촉촉한 속살 위로 짭조름한 말돈 소금을 올린 소금빵',
    imagePath: '/src/assets/images/menu_salt_bread_1794536898664.jpg',
  },
  {
    id: 'chestnut-bread',
    name: '밤식빵',
    price: 6000,
    category: '시그니처 식빵',
    description: '달콤한 아몬드 소보로 토핑 아래 통밤 다이스가 알차게 박혀 있는 고소한 밤식빵',
    imagePath: '/src/assets/images/menu_chestnut_bread_1794536900962.jpg',
  },
  {
    id: 'milk-cream-bread',
    name: '우유크림빵',
    price: 3800,
    category: '생크림 디저트빵',
    description: '폭신한 브리오슈 속에 100% 동물성 생우유 크림을 아낌없이 채운 부드러운 크림빵',
    imagePath: '/src/assets/images/menu_milk_cream_bread_1794536901113.jpg',
  },
];

export const MENU_BY_ID: Record<string, MenuItem> = Object.fromEntries(
  BAKERY_MENU.map((item) => [item.id, item])
);

export function getMenuImagePath(itemId: string, itemName?: string): string {
  if (MENU_BY_ID[itemId]) {
    return MENU_BY_ID[itemId].imagePath;
  }
  if (itemName) {
    const matched = BAKERY_MENU.find((m) => m.name === itemName);
    if (matched) return matched.imagePath;
  }
  return HERO_BAKERY_IMAGE;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatKoreanDateLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split('-');
  if (!year || !month || !day) return dateKey;
  return `${year}년 ${Number(month)}월 ${Number(day)}일`;
}

export function formatKRW(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}

export function formatPoints(points: number): string {
  return `${points.toLocaleString('ko-KR')} P`;
}

export function formatOrderTime(date: Date | null): string {
  if (!date) return '방금 전';
  return date.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatDateTimeLabel(date: Date | null, fallbackDateKey?: string): string {
  if (!date) return fallbackDateKey ?? '방금 전';
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const time = date.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${month}월 ${day}일 ${time}`;
}

export function normalizePhoneDigits(input: string): string {
  return input.replace(/\D/g, '').slice(0, 11);
}

export function formatKoreanPhone(input: string): string {
  const digits = normalizePhoneDigits(input);
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7, 11)}`;
}

export function isValidKoreanPhone(input: string): boolean {
  const digits = normalizePhoneDigits(input);
  return /^01[0-9]{8,9}$/.test(digits);
}

export function maskKoreanPhone(input: string): string {
  const digits = normalizePhoneDigits(input);
  if (digits.length < 10) return '';
  const tail = digits.slice(-4);
  return `${digits.slice(0, 3)}-****-${tail}`;
}

export function calculateEarnedPoints(totalAmount: number): number {
  return Math.floor(totalAmount * 0.05);
}

export function playBakeryReadyChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5 warm chime

    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = now + index * 0.14;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.18, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.6);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore audio context restriction errors
  }
}
