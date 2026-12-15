import React, { useState } from 'react';
import { CloudUpload, FolderOpen, RefreshCw } from 'lucide-react';
import type { IntakeDraftSummary } from '../types';

interface Props {
  showIntro?: boolean;
  inline?: boolean;
  busy: boolean;
  disabled: boolean;
  completed: boolean;
  status: string;
  activeId?: string;
  savedAt?: string;
  drafts: IntakeDraftSummary[];
  error: string;
  onSave: () => void;
  onRefresh: () => void;
  onOpen: (draft: IntakeDraftSummary) => void;
  onDiscard: (draft: IntakeDraftSummary) => void;
  onNew: () => void;
}
export function IntakeDraftBar({inline=false,busy,disabled,completed,status,activeId,savedAt,drafts,error,onSave,onRefresh,onOpen,onDiscard,onNew}: Props) {
  const [expanded,setExpanded] = useState(false);
  const [discardId,setDiscardId] = useState<string|null>(null);
  const latestReadyDraft = !activeId ? drafts.find(d => d.ready !== false) : undefined;
  const actionButtons = (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={disabled || busy || completed} onClick={onSave} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"><CloudUpload className="h-4 w-4" />{busy ? 'Đang đồng bộ…' : 'Lưu tạm'}</button>
      <button type="button" disabled={busy} onClick={() => {setExpanded(!expanded);if (!expanded) onRefresh();}} aria-expanded={expanded} className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white hover:bg-indigo-50 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-indigo-800 disabled:opacity-50 cursor-pointer"><FolderOpen className="h-4 w-4" />Bản nháp của tôi{drafts.length > 0 ? <span className="px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold">{drafts.length}</span> : null}</button>
      {activeId && <button type="button" disabled={busy || disabled} onClick={onNew} className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2.5 text-xs text-slate-600 disabled:opacity-50 cursor-pointer">Tạo đợt nhập mới</button>}
    </div>
  );
  const draftsList = (
    <div className="space-y-2">
      <div className="flex items-center justify-between"><h4 className="text-sm font-semibold">Bản nháp của tôi</h4><button type="button" disabled={busy} onClick={onRefresh} aria-label="Làm mới bản nháp" className="rounded p-2 text-indigo-700 cursor-pointer"><RefreshCw className="h-4 w-4" /></button></div>
      {!drafts.length && <p className="text-xs text-slate-500">Chưa có bản nháp. Bấm Làm mới nếu bạn vừa lưu trên thiết bị khác.</p>}
      {drafts.map(draft => <div key={draft.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3">
        <div className="min-w-0"><p className="break-words text-sm font-semibold">{draft.title}{activeId === draft.id ? ' • Đang mở' : ''}</p><p className="mt-1 text-xs text-slate-500">Bước {draft.step} • {draft.employeeCount} nhân viên • {draft.documentCount} tài liệu • {new Date(draft.timestamp).toLocaleString('vi-VN')}</p></div>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={busy || disabled || draft.ready === false} onClick={() => onOpen(draft)} className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-50 cursor-pointer">Tiếp tục</button>
          {discardId === draft.id ? <><span className="self-center text-xs text-rose-700">Xóa bản nháp và tài liệu tạm?</span><button type="button" disabled={busy} onClick={() => {onDiscard(draft);setDiscardId(null);}} className="rounded-lg bg-rose-600 px-3 py-2 text-xs text-white cursor-pointer">Xác nhận bỏ</button><button type="button" disabled={busy} onClick={() => setDiscardId(null)} className="px-2 text-xs cursor-pointer">Hủy</button></> : <button type="button" disabled={busy || disabled} onClick={() => setDiscardId(draft.id)} className="rounded-lg px-3 py-2 text-xs text-rose-700 cursor-pointer">Bỏ bản nháp</button>}
        </div>
      </div>)}
    </div>
  );
  if (inline) {
    return (
      <div className="relative flex flex-wrap items-center gap-2">
        {actionButtons}
        {(busy || savedAt) && (
          <span role="status" className="text-[11px] text-indigo-700 font-medium">
            {busy ? status : `Đã lưu ${new Date(savedAt!).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`}
          </span>
        )}
        {error && <span role="alert" className="text-xs text-rose-700 font-medium">{error}</span>}
        {expanded && (
          <div className="absolute bottom-full right-0 mb-2 w-[min(92vw,520px)] max-h-[60vh] overflow-y-auto z-30 rounded-xl border border-indigo-200 bg-white p-3.5 shadow-xl">
            {draftsList}
          </div>
        )}
      </div>
    );
  }
  return <section aria-label="Lưu tạm và bản nháp của tôi" className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      {actionButtons}
      {(busy || savedAt) && (
        <p role="status" className="text-xs text-indigo-800">
          {busy ? status : `Đã lưu tạm lúc ${new Date(savedAt!).toLocaleString('vi-VN')}`}
        </p>
      )}
    </div>
    {latestReadyDraft && (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-950">
        <div>
          <span className="font-bold">Có bản nháp đang làm dở từ thiết bị/phiên trước:</span>{' '}
          <span className="font-semibold text-indigo-900">{latestReadyDraft.title}</span>{' '}
          <span className="text-amber-800">(Bước {latestReadyDraft.step} • {latestReadyDraft.employeeCount} nhân viên • {latestReadyDraft.documentCount} tài liệu • {new Date(latestReadyDraft.timestamp).toLocaleString('vi-VN')})</span>
        </div>
        <button
          type="button"
          disabled={busy || disabled}
          onClick={() => onOpen(latestReadyDraft)}
          className="rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer shrink-0"
        >
          Tiếp tục ngay
        </button>
      </div>
    )}
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {expanded && <div className="border-t border-indigo-200 pt-3">{draftsList}</div>}
  </section>;
}
