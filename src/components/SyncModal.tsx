import React, { useState } from 'react';
import { Check, Copy, Download, RotateCcw, Upload, X } from 'lucide-react';
import { exportSyncCode, importSyncCode } from '../lib/storage';
import type { AppState } from '../types';

interface SyncModalProps {
  open: boolean;
  onClose: () => void;
  appState: AppState;
  validQuestionIds: Set<string>;
  onImportState: (next: AppState) => void;
  onResetProgress: () => void;
}

export const SyncModal: React.FC<SyncModalProps> = ({
  open,
  onClose,
  appState,
  validQuestionIds,
  onImportState,
  onResetProgress,
}) => {
  const [importText, setImportText] = useState('');
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const syncCode = exportSyncCode(appState);
  const trackedCount = Object.keys(appState.progress).length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(syncCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatus({ type: 'err', msg: 'Không copy tự động được — hãy bôi đen mã bên trên và copy thủ công.' });
    }
  };

  const handleImport = () => {
    try {
      const next = importSyncCode(importText, validQuestionIds);
      onImportState(next);
      setStatus({
        type: 'ok',
        msg: `Đã khôi phục tiến độ cho ${Object.keys(next.progress).length} câu hỏi!`,
      });
      setImportText('');
    } catch (e) {
      setStatus({
        type: 'err',
        msg: e instanceof Error ? e.message : 'Mã đồng bộ không hợp lệ.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 shadow-2xl p-5 sm:p-6 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-slate-100">
              Đồng bộ tiến độ giữa PC / iPad / iPhone
            </h2>
            <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
              Không cần đăng nhập — copy mã này gửi qua Zalo / iCloud Notes để chuyển sang máy khác.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-slate-800"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5">
          {/* Export */}
          <div className="rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold flex items-center gap-1.5 text-stone-800 dark:text-slate-200">
                <Download className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Mã tiến độ hiện tại ({trackedCount} câu đã lưu)
              </span>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Đã copy!' : 'Copy mã'}
              </button>
            </div>
            <textarea
              readOnly
              value={syncCode}
              rows={3}
              onClick={(e) => (e.target as HTMLTextAreaElement).select()}
              className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-stone-700 dark:text-slate-300 focus:outline-none"
            />
          </div>

          {/* Import */}
          <div className="rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700 p-4">
            <label className="text-sm font-semibold flex items-center gap-1.5 text-stone-800 dark:text-slate-200 mb-2">
              <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Nhập mã từ thiết bị khác
            </label>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Dán chuỗi bắt đầu bằng MKT1:... vào đây"
              rows={3}
              className="w-full rounded-lg border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-stone-800 dark:text-slate-200 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] text-stone-500 dark:text-slate-400">
                Thao tác này sẽ ghi đè tiến độ hiện tại trên máy này.
              </span>
              <button
                onClick={handleImport}
                disabled={!importText.trim()}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 transition shrink-0"
              >
                Khôi phục tiến độ
              </button>
            </div>
          </div>

          {status && (
            <div
              className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
                status.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                  : 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
              }`}
            >
              {status.msg}
            </div>
          )}

          {/* Reset */}
          <div className="pt-2 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between">
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Xóa toàn bộ tiến độ trên máy này
              </button>
            ) : (
              <div className="flex items-center gap-2 w-full justify-between bg-rose-50 dark:bg-rose-950/40 px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-800">
                <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  Chắc chắn xóa hết dữ liệu?
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 text-xs rounded bg-white dark:bg-slate-800 border border-stone-200 dark:border-slate-700"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                      setStatus({ type: 'ok', msg: 'Đã đặt lại toàn bộ tiến độ về 0.' });
                    }}
                    className="px-2.5 py-1 text-xs rounded bg-rose-600 text-white font-semibold"
                  >
                    Xác nhận xóa
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
