import { useEffect, useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';

interface CounterPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: () => void;
}

const COUNTER_PIN = '8245';

export function CounterPinModal({ isOpen, onClose, onUnlock }: CounterPinModalProps) {
  const [pin, setPin] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setPin('');
      setErrorMessage(null);
      return;
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Backspace') {
        setErrorMessage(null);
        setPin((prev) => prev.slice(0, -1));
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        setErrorMessage(null);
        setPin((prev) => {
          if (prev.length >= 4) return prev;
          const next = prev + e.key;
          if (next.length === 4) {
            if (next === COUNTER_PIN) {
              window.setTimeout(() => onUnlock(), 80);
            } else {
              window.setTimeout(() => {
                setErrorMessage('비밀번호가 일치하지 않습니다. 다시 입력해 주세요.');
                setPin('');
              }, 120);
            }
          }
          return next;
        });
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onUnlock]);

  if (!isOpen) return null;

  function handleDigitPress(digit: string) {
    setErrorMessage(null);
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);

    if (next.length === 4) {
      if (next === COUNTER_PIN) {
        window.setTimeout(() => onUnlock(), 80);
      } else {
        window.setTimeout(() => {
          setErrorMessage('비밀번호가 일치하지 않습니다. 다시 입력해 주세요.');
          setPin('');
        }, 140);
      }
    }
  }

  function handleBackspace() {
    setErrorMessage(null);
    setPin((prev) => prev.slice(0, -1));
  }

  function handleClear() {
    setErrorMessage(null);
    setPin('');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E12]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#D9C7B0] bg-[#FFFDF9] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EFE6D8] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F3ECE1] text-[#3F2A1D]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 id="pin-modal-title" className="font-serif text-lg font-bold text-[#2D1E12]">
                카운터·포장대 보안 잠금
              </h2>
              <p className="text-xs text-[#6B5340]">직원용 4자리 비밀번호를 입력해 주세요</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="비밀번호 입력창 닫기"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8F7763] hover:bg-[#F3ECE1] hover:text-[#2D1E12]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 PIN Indicators */}
        <div className="mt-6 flex justify-center gap-3" aria-label="입력된 비밀번호 자리수">
          {[0, 1, 2, 3].map((index) => {
            const filled = index < pin.length;
            return (
              <div
                key={index}
                className={`flex h-13 w-13 items-center justify-center rounded-xl border text-xl font-bold transition-colors ${
                  filled
                    ? 'border-[#9E4B19] bg-[#F6EFE5] text-[#2D1E12]'
                    : 'border-[#E5D9C8] bg-[#FAF6F0] text-[#B8A590]'
                }`}
              >
                {filled ? '●' : ''}
              </div>
            );
          })}
        </div>

        <div className="mt-3 min-h-[1.5rem] text-center">
          {errorMessage ? (
            <p role="alert" className="text-xs font-semibold text-[#B91C1C]">
              {errorMessage}
            </p>
          ) : (
            <p className="text-xs text-[#8F7763]">키보드 숫자 또는 아래 패드를 눌러주세요</p>
          )}
        </div>

        {/* Numeric Keypad */}
        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigitPress(digit)}
              className="flex h-13 items-center justify-center rounded-xl border border-[#E5D9C8] bg-[#FAF6F0] font-mono text-xl font-bold text-[#2D1E12] transition-colors hover:bg-[#F3ECE1] active:bg-[#E8DBC8]"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="flex h-13 items-center justify-center rounded-xl border border-[#E5D9C8] bg-[#F3ECE1] text-xs font-semibold text-[#6B5340] transition-colors hover:bg-[#E8DBC8] hover:text-[#2D1E12]"
          >
            전체 지움
          </button>
          <button
            type="button"
            onClick={() => handleDigitPress('0')}
            className="flex h-13 items-center justify-center rounded-xl border border-[#E5D9C8] bg-[#FAF6F0] font-mono text-xl font-bold text-[#2D1E12] transition-colors hover:bg-[#F3ECE1] active:bg-[#E8DBC8]"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="한 자리 지우기"
            className="flex h-13 items-center justify-center rounded-xl border border-[#E5D9C8] bg-[#F3ECE1] text-[#3F2A1D] transition-colors hover:bg-[#E8DBC8]"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
