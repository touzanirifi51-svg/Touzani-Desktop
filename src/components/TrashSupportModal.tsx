import { useState } from 'react';
import { Clock, Headphones, RotateCcw, Send, Trash2, X } from 'lucide-react';
import {
  getDaysRemaining,
  type SupportRequest,
  type TrashBinItem,
} from '../utils/masterControl';

interface TrashSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  trashItems: TrashBinItem[];
  supportRequests: SupportRequest[];
  isSignedIn: boolean;
  onRestoreTask: (item: TrashBinItem) => void;
  onSendSupportRequest: (message: string, trashItem?: TrashBinItem) => Promise<void>;
  onSignIn: () => void;
}

export function TrashSupportModal({
  isOpen,
  onClose,
  trashItems,
  supportRequests,
  isSignedIn,
  onRestoreTask,
  onSendSupportRequest,
  onSignIn,
}: TrashSupportModalProps) {
  const [tab, setTab] = useState<'trash' | 'support'>('trash');
  const [message, setMessage] = useState('أريد استرجاع مهمة حذفتها');
  const [selectedItem, setSelectedItem] = useState<TrashBinItem | undefined>(undefined);
  const [sending, setSending] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      await onSendSupportRequest(message.trim(), selectedItem);
      setMessage('أريد استرجاع مهمة حذفتها');
      setSelectedItem(undefined);
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="سلة المحذوفات وطلبات الدعم"
    >
      <div
        className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-right shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            سلة المحذوفات والدعم
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('trash')}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'trash'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            سلة المحذوفات ({trashItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('support')}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'support'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            طلبات الدعم ({supportRequests.length})
          </button>
        </div>

        {tab === 'trash' && (
          <div className="mt-4 space-y-2.5">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              المهام المحذوفة تُحفظ لمدة 30 يوماً قبل الحذف النهائي، ويمكنك استرجاعها مباشرة أو إرسال طلب دعم للمدير.
            </p>
            {trashItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                سلة المحذوفات فارغة حالياً.
              </div>
            ) : (
              trashItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.text}
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                      <Clock className="h-3 w-3" />
                      متبقي {getDaysRemaining(item.expiresAt)} يوم
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onRestoreTask(item)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
                    >
                      <RotateCcw className="h-3 w-3" />
                      استرجاع
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setMessage(`أريد استرجاع مهمة حذفتها: ${item.text}`);
                        setTab('support');
                      }}
                      className="inline-flex min-h-[32px] items-center rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      طلب دعم
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'support' && (
          <div className="mt-4 space-y-4">
            {!isSignedIn ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-700 dark:bg-slate-800/60">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  سجّل الدخول بحساب Google لإرسال طلب دعم للمدير ومتابعة حالة استرجاع مهامك.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="mt-3 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  تسجيل الدخول بـ Google
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                <textarea
                  rows={3}
                  maxLength={600}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="أريد استرجاع مهمة حذفتها..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="submit"
                  disabled={sending || !message.trim()}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sending ? 'جارٍ الإرسال...' : 'إرسال طلب الدعم للمدير'}
                </button>
              </form>
            )}

            {supportRequests.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  طلباتك السابقة:
                </p>
                {supportRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {req.message}
                      </span>
                      <span
                        className={`shrink-0 font-bold ${
                          req.status === 'pending'
                            ? 'text-amber-600 dark:text-amber-400'
                            : req.status === 'resolved'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-500'
                        }`}
                      >
                        {req.status === 'pending'
                          ? 'قيد الانتظار'
                          : req.status === 'resolved'
                            ? 'تمت الاستعادة'
                            : 'مرفوض'}
                      </span>
                    </div>
                    {req.adminReply && (
                      <p className="mt-1 text-slate-500 dark:text-slate-400">رد المدير: {req.adminReply}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
