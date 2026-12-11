import { FormEvent, useEffect, useState } from 'react';
import { Award, History, Phone, Search, X } from 'lucide-react';
import {
  formatDateTimeLabel,
  formatKRW,
  formatKoreanPhone,
  formatPoints,
  getMenuImagePath,
  isValidKoreanPhone,
} from '../data/menu';
import { lookupCustomerLoyalty } from '../firebase';
import { CustomerHistoryEntry, CustomerProfile } from '../types/bakery';
import { BreadImage } from './BreadImage';

interface PointsLookupModalProps {
  isOpen: boolean;
  initialPhone: string;
  onClose: () => void;
}

export function PointsLookupModal({
  isOpen,
  initialPhone,
  onClose,
}: PointsLookupModalProps) {
  const [phoneInput, setPhoneInput] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [history, setHistory] = useState<CustomerHistoryEntry[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialPhone) {
      const formatted = formatKoreanPhone(initialPhone);
      setPhoneInput(formatted);
      if (isValidKoreanPhone(formatted)) {
        void runLookup(formatted);
      }
    }
  }, [isOpen, initialPhone]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function runLookup(targetPhone: string) {
    setErrorMessage(null);
    if (!isValidKoreanPhone(targetPhone)) {
      setErrorMessage('올바른 휴대폰 번호 10~11자리를 입력해 주세요 (예: 010-1234-5678).');
      return;
    }

    setIsSearching(true);
    try {
      const result = await lookupCustomerLoyalty(targetPhone);
      setProfile(result.profile);
      setHistory(result.history);
      setHasSearched(true);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : '포인트 조회 중 문제가 발생했습니다.'
      );
    } finally {
      setIsSearching(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runLookup(phoneInput);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E12]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="points-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#D9C7B0] bg-[#FFFDF9] shadow-xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E5D9C8] bg-[#F6EFE5] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#9E4B19] text-[#FFFDF9]">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h2 id="points-modal-title" className="font-serif text-xl font-bold text-[#2D1E12]">
                내 포인트 및 빵 구매이력
              </h2>
              <p className="text-xs text-[#6B5340]">
                주문 시 입력하신 휴대폰 번호로 적립된 5% 포인트를 조회합니다
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="포인트 조회창 닫기"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8F7763] hover:bg-[#EFE6D8] hover:text-[#2D1E12]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="border-b border-[#EFE6D8] px-6 py-4">
          <label htmlFor="loyalty-phone-lookup" className="block text-xs font-semibold text-[#6B5340]">
            휴대폰 번호 입력
          </label>
          <div className="mt-2 flex gap-2">
            <div className="relative flex-1">
              <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8F7763]" />
              <input
                id="loyalty-phone-lookup"
                type="tel"
                inputMode="numeric"
                value={phoneInput}
                onChange={(e) => {
                  setErrorMessage(null);
                  setPhoneInput(formatKoreanPhone(e.target.value));
                }}
                placeholder="010-1234-5678"
                className="h-11 w-full rounded-xl border border-[#D9C7B0] bg-[#FAF6F0] pr-3 pl-10 font-mono text-sm font-medium text-[#2D1E12] placeholder:text-[#A38E79] focus:border-[#9E4B19] focus:bg-[#FFFDF9] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[#9E4B19] px-5 text-sm font-bold text-[#FFFDF9] transition-colors hover:bg-[#853D13] disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              {isSearching ? '조회 중...' : '조회하기'}
            </button>
          </div>
          {errorMessage && (
            <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C]">
              {errorMessage}
            </p>
          )}
        </form>

        {/* Results Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {!hasSearched ? (
            <div className="py-10 text-center">
              <History className="mx-auto h-9 w-9 stroke-[1.5] text-[#B8A590]" />
              <p className="mt-3 text-sm font-medium text-[#5C4533]">
                휴대폰 번호를 입력하고 조회하기를 눌러주세요
              </p>
              <p className="mt-1 text-xs text-[#8F7763]">
                보유 포인트(P), 총 구매 횟수, 과거 빵 구매 내역을 바로 확인할 수 있습니다.
              </p>
            </div>
          ) : !profile ? (
            <div className="rounded-2xl border border-[#EFE6D8] bg-[#FAF6F0] px-5 py-10 text-center">
              <p className="font-serif text-base font-bold text-[#2D1E12]">
                아직 적립된 내역이 없습니다
              </p>
              <p className="mt-1.5 text-xs text-[#6B5340]">
                주문 시 장바구니에 휴대폰 번호를 입력하시면 결제 금액의 5%가 포인트로 자동 적립됩니다.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Loyalty Summary Metrics */}
              <div className="grid grid-cols-3 divide-x divide-[#E5D9C8] rounded-2xl border border-[#E5D9C8] bg-[#FAF6F0] p-4">
                <div className="pr-3">
                  <p className="text-xs font-medium text-[#8F7763]">현재 보유 포인트</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#9E4B19] sm:text-2xl">
                    {formatPoints(profile.points)}
                  </p>
                </div>
                <div className="px-3">
                  <p className="text-xs font-medium text-[#8F7763]">총 구매 횟수</p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#2D1E12] sm:text-2xl">
                    {profile.orderCount}회
                  </p>
                </div>
                <div className="pl-3">
                  <p className="text-xs font-medium text-[#8F7763]">누적 주문 금액</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#2D1E12] sm:text-xl">
                    {formatKRW(profile.totalSpent)}
                  </p>
                </div>
              </div>

              {/* Detailed History List */}
              <div>
                <h3 className="text-sm font-bold text-[#2D1E12]">
                  과거 빵 구매 내역 상세 ({history.length}건)
                </h3>

                {history.length === 0 ? (
                  <p className="mt-3 text-xs text-[#8F7763]">상세 구매 내역이 없습니다.</p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {history.map((entry) => (
                      <li
                        key={entry.id}
                        className="rounded-2xl border border-[#E5D9C8] bg-[#FFFDF9] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D8] pb-2.5">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-bold tabular-nums text-[#2D1E12]">
                              #{entry.orderNumber}번
                            </span>
                            <span aria-hidden="true" className="text-[#CBB69C]">·</span>
                            <span className="text-[#6B5340]">
                              {formatDateTimeLabel(entry.createdAt, entry.dateKey)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                            <span className="font-bold text-[#2D1E12]">
                              {formatKRW(entry.totalAmount)}
                            </span>
                            <span className="font-bold text-[#9E4B19]">
                              +{formatPoints(entry.earnedPoints)}
                            </span>
                          </div>
                        </div>

                        <ul className="mt-3 space-y-2">
                          {entry.items.map((item) => (
                            <li
                              key={`${entry.id}-${item.id}`}
                              className="flex items-center justify-between gap-3 text-sm"
                            >
                              <div className="flex items-center gap-2.5">
                                <BreadImage
                                  src={getMenuImagePath(item.id, item.name)}
                                  alt={item.name}
                                  className="h-9 w-11 shrink-0 rounded-lg border border-[#E5D9C8] object-cover"
                                />
                                <span className="font-medium text-[#2D1E12]">
                                  {item.name} × {item.quantity}개
                                </span>
                              </div>
                              <span className="font-mono text-xs font-semibold tabular-nums text-[#6B5340]">
                                {formatKRW(item.subtotal)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
