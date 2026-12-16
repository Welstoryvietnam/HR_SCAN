import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  type ExitInterviewRecord,
  type ExitFilters,
  type ExitDashboardData,
  type TaxonomyItem,
  HM1_ORDER,
  HM2_LIST,
  TAXONOMY_28_ITEMS,
  TENURE_BUCKETS,
  getTaxonomyItems,
  suggestHierarchyForPhong,
  getAllRoomsFromHierarchy,
  calculateTenure
} from '../data/exitInterviewTaxonomy';
import type { KhoiNode, UserProfile } from '../types';
import { DEFAULT_JOB_POSITIONS, findJobByPosition } from '../data/jobPositionHierarchy';
import { safeFetchJson } from '../utils/apiHelper';
import { formatDateDDMMYYYY } from '../utils/dateFormat';
import { DateInputDDMMYYYY } from './DateInputDDMMYYYY';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import {
  UserMinus,
  Sparkles,
  FileSpreadsheet,
  Download,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  RefreshCw,
  RotateCcw,
  Search,
  Filter,
  Layers,
  BarChart3,
  Calendar,
  Building2,
  Briefcase,
  HelpCircle,
  Settings,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  UploadCloud,
  FileText,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Info,
  Check,
  X
} from 'lucide-react';

interface ExitInterviewManagerProps {
  currentUser: UserProfile;
  organizationHierarchy?: KhoiNode[];
}

type ActiveSubTab = 'intake' | 'review' | 'dashboard';

interface IntakeDraftRow {
  key: string;
  employeeId: string;
  fullName: string;
  birthDate: string;
  khoi: string;
  ban: string;
  phong: string;
  jobFunction: string;
  position: string;
  employeeType: string;
  hireDate: string;
  exitDate: string;
  reasonByForm: string;
  reasonByInterview: string;
  interviewer: string;
  interviewDate: string;
  q1Plan: string;
  q2Equipment: string;
  q3Satisfaction: string;
  q4Suggestion: string;
  q5Other: string;
  isExpanded: boolean;
}

const HM1_COLORS: Record<string, string> = {
  'Vấn đề cá nhân': '#3b82f6', // Blue
  'Vấn đề công ty': '#f59e0b', // Amber
  'Vi phạm nội quy': '#ef4444'  // Rose
};

const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/10clhN-xifT33dS3GlW2WTVtuWIHYxD9rVHC1RHDiz8w/edit?gid=112654175#gid=112654175';

interface ReviewCardItemProps {
  rec: ExitInterviewRecord;
  normalizeChamChong: boolean;
  onConfirmClarification: (
    id: string,
    payload: { hm1?: string; hm2?: string; hm3?: string; answer?: string; note?: string }
  ) => void;
  onDeleteRecord: (id: string) => void;
  onSingleClassify: (id: string) => void;
  isClassifying: boolean;
  onStartEdit: (id: string) => void;
}

const ReviewCardItem = React.memo<ReviewCardItemProps>(({
  rec,
  normalizeChamChong,
  onConfirmClarification,
  onDeleteRecord,
  onSingleClassify,
  isClassifying,
  onStartEdit
}) => {
  const isNeedClarify = rec.status === 'NEED_CLARIFICATION';
  const isPending = rec.status === 'PENDING';
  const isConfirmed = rec.status === 'CONFIRMED' || rec.status === 'CLASSIFIED';

  const [hm1, setHm1] = useState(rec.hm1 || 'Vấn đề cá nhân');
  const [hm2, setHm2] = useState(rec.hm2 || 'Gia đình');
  const [hm3, setHm3] = useState(rec.hm3 || 'Chăm con');
  const [answerText, setAnswerText] = useState('');

  useEffect(() => {
    if (rec.hm1) setHm1(rec.hm1);
    if (rec.hm2) setHm2(rec.hm2);
    if (rec.hm3) setHm3(rec.hm3);
  }, [rec.hm1, rec.hm2, rec.hm3]);

  const currentHm2List = useMemo(() => HM2_LIST.filter((x) => x.hm1 === hm1), [hm1]);
  const currentHm3List = useMemo(
    () =>
      getTaxonomyItems(normalizeChamChong).filter(
        (x) => x.hm1 === hm1 && x.hm2 === hm2
      ),
    [normalizeChamChong, hm1, hm2]
  );

  return (
    <div
      className={`bg-white rounded-2xl shadow-sm border p-4 sm:p-5 transition space-y-3.5 ${
        isNeedClarify
          ? 'border-amber-300 bg-amber-50/20 ring-1 ring-amber-300'
          : isPending
          ? 'border-blue-200 bg-blue-50/10'
          : 'border-slate-200'
      }`}
    >
      {/* Top row: Employee metadata + Status Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono font-bold text-xs px-2 py-0.5 bg-slate-100 text-slate-800 rounded">
            {rec.employeeId}
          </span>
          <h3 className="text-sm font-bold text-slate-900">
            {rec.fullName}
          </h3>
          {rec.birthDate && (
            <span className="text-[11px] text-slate-500 font-mono" title="Ngày sinh">
              (Sinh: {rec.birthDate})
            </span>
          )}
          {rec.employeeType && (
            <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 font-bold text-[11px] rounded border border-indigo-200">
              {rec.employeeType}
            </span>
          )}
          <span className="text-slate-300">&bull;</span>
          <span className="text-xs text-slate-600 font-medium">
            {rec.position} ({rec.jobFunction})
          </span>
          <span className="text-slate-300">&bull;</span>
          <span className="text-xs text-slate-500">
            {rec.phong} &bull; {rec.khoi}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isNeedClarify && (
            <span className="px-2.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-300 rounded-full text-xs font-bold flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              Cần làm rõ
            </span>
          )}
          {isPending && (
            <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 border border-blue-200 rounded-full text-xs font-bold flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              Chờ phân loại
            </span>
          )}
          {isConfirmed && (
            <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Đã chốt phân loại
            </span>
          )}

          <button
            type="button"
            onClick={() => onDeleteRecord(rec.id)}
            className="p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer"
            title="Xóa ca này"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Middle row: Reasons & Tenure */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
        <div className="md:col-span-2 space-y-1">
          <div>
            <span className="font-semibold text-slate-500">Lý do theo phỏng vấn:</span>{' '}
            <span className="font-bold text-slate-900 bg-yellow-100/70 px-1.5 py-0.5 rounded">
              {rec.reasonByInterview || '(Chưa ghi)'}
            </span>
          </div>
          {rec.reasonByForm && (
            <div className="text-slate-500">
              <span className="font-medium">Lý do theo đơn:</span> {rec.reasonByForm}
            </div>
          )}
          {rec.q1Plan && (
            <div className="text-slate-500 text-[11px]">
              <span className="font-medium">1. Kế hoạch:</span> {rec.q1Plan}
            </div>
          )}
        </div>

        <div className="space-y-1 border-t md:border-t-0 md:border-l border-slate-200 md:pl-3">
          <div className="text-slate-600">
            <span className="font-medium">Ngày vào &bull; nghỉ:</span>{' '}
            <span className="font-mono">{formatDateDDMMYYYY(rec.hireDate) || '...'} &rarr; {formatDateDDMMYYYY(rec.exitDate) || '...'}</span>
          </div>
          <div className="text-slate-700 font-semibold">
            Thâm niên: <span className="text-blue-700 font-bold">{rec.tenureDisplay}</span> ({rec.tenureBucket})
          </div>
          {(rec.interviewer || rec.interviewDate) && (
            <div className="text-slate-500 text-[11px] pt-0.5">
              <span className="font-medium">Phụ trách:</span> {rec.interviewer || '(Chưa ghi)'}
              {rec.interviewDate && <span className="font-mono"> &bull; PV: {formatDateDDMMYYYY(rec.interviewDate)}</span>}
            </div>
          )}
        </div>
      </div>

      {/* AI CLARIFICATION INTERACTIVE BOX (Khi status = NEED_CLARIFICATION) */}
      {isNeedClarify && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-3 text-xs text-amber-900 animate-in zoom-in-95">
          <div className="flex items-start gap-2">
            <HelpCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-bold text-slate-900 text-xs">
                {rec.clarificationQuestion || 'Lý do chưa đủ rõ. Vui lòng làm rõ nhánh phân loại:'}
              </div>
              {rec.aiRationale && (
                <div className="text-[11px] text-slate-500">
                  Gợi ý từ AI: {rec.aiRationale}
                </div>
              )}
            </div>
          </div>

          {/* (A) Gợi ý chọn nhanh 2-4 nút */}
          {rec.suggestedOptions && rec.suggestedOptions.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                (A) Chọn nhanh phương án phù hợp:
              </div>
              <div className="flex flex-wrap gap-2">
                {rec.suggestedOptions.map((opt, oIdx) => (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() =>
                      onConfirmClarification(rec.id, {
                        hm1: opt.hm1,
                        hm2: opt.hm2,
                        hm3: opt.hm3,
                        note: opt.hint || `Chọn: ${opt.hm3}`
                      })
                    }
                    className="px-3 py-1.5 bg-white hover:bg-amber-100 border border-amber-300 text-slate-800 rounded-xl text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer text-left"
                  >
                    <Check className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <div>
                      <span className="font-bold text-blue-700">{opt.hm3}</span>
                      <span className="text-slate-400 text-[10px] ml-1">
                        ({opt.hm1} &gt; {opt.hm2})
                      </span>
                      {opt.hint && (
                        <div className="text-[10px] text-slate-500 leading-tight">
                          {opt.hint}
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* (B) Hoặc nhập câu trả lời bổ sung để AI phân loại lại */}
          <div className="space-y-1 pt-1 border-t border-amber-200/60">
            <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              (B) Hoặc nhập thêm thông tin để AI phân loại lại:
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Ví dụ: Công ty không kỷ luật, cho tự viết đơn nghỉ việc..."
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-white border border-amber-300 rounded-xl text-xs focus:ring-1 focus:ring-amber-500"
              />
              <button
                type="button"
                onClick={() => {
                  if (!answerText.trim()) return;
                  onConfirmClarification(rec.id, {
                    answer: answerText.trim()
                  });
                }}
                disabled={!answerText.trim()}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-40"
              >
                Gửi &amp; AI phân loại lại
              </button>
            </div>
          </div>

          {/* (C) Hoặc chọn thủ công 3 dropdown liên hoàn */}
          <div className="space-y-1 pt-1 border-t border-amber-200/60">
            <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              (C) Hoặc chọn thủ công 3 cấp chuẩn (HM1 &rarr; HM2 &rarr; HM3):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              {/* HM1 */}
              <select
                value={hm1}
                onChange={(e) => {
                  const newHm1 = e.target.value;
                  const firstHm2 = HM2_LIST.find((x) => x.hm1 === newHm1)?.hm2 || '';
                  const firstHm3 =
                    getTaxonomyItems(normalizeChamChong).find(
                      (x) => x.hm1 === newHm1 && x.hm2 === firstHm2
                    )?.hm3 || '';
                  setHm1(newHm1);
                  setHm2(firstHm2);
                  setHm3(firstHm3);
                }}
                className="px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
              >
                {HM1_ORDER.map((h1) => (
                  <option key={h1} value={h1}>
                    {h1}
                  </option>
                ))}
              </select>

              {/* HM2 */}
              <select
                value={hm2}
                onChange={(e) => {
                  const newHm2 = e.target.value;
                  const firstHm3 =
                    getTaxonomyItems(normalizeChamChong).find(
                      (x) => x.hm1 === hm1 && x.hm2 === newHm2
                    )?.hm3 || '';
                  setHm2(newHm2);
                  setHm3(firstHm3);
                }}
                className="px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
              >
                {currentHm2List.map((h2) => (
                  <option key={h2.hm2} value={h2.hm2}>
                    {h2.hm2}
                  </option>
                ))}
              </select>

              {/* HM3 */}
              <select
                value={hm3}
                onChange={(e) => setHm3(e.target.value)}
                className="px-2 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
              >
                {currentHm3List.map((h3) => (
                  <option key={h3.id} value={h3.hm3}>
                    {h3.hm3}
                  </option>
                ))}
              </select>

              {/* Confirm Button */}
              <button
                type="button"
                onClick={() =>
                  onConfirmClarification(rec.id, {
                    hm1,
                    hm2,
                    hm3,
                    note: 'Xác nhận thủ công 3 cấp'
                  })
                }
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition cursor-pointer"
              >
                Xác nhận 3 cấp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMED / CLASSIFIED BADGE DISPLAY */}
      {isConfirmed && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-slate-700">Kết quả phân loại:</span>
            <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded font-semibold">
              {rec.hm1}
            </span>
            <span className="text-slate-400">&gt;</span>
            <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded font-semibold">
              {rec.hm2}
            </span>
            <span className="text-slate-400">&gt;</span>
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold">
              {rec.hm3}
            </span>
            {rec.aiRationale && (
              <span className="text-[11px] text-slate-500 ml-2 italic">
                ({rec.aiRationale})
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onStartEdit(rec.id)}
            className="text-xs text-blue-600 hover:underline font-semibold cursor-pointer"
          >
            Chỉnh sửa phân loại
          </button>
        </div>
      )}

      {/* PENDING: Single trigger button */}
      {isPending && (
        <div className="flex items-center justify-between bg-blue-50/40 p-2.5 rounded-xl border border-blue-100 text-xs">
          <span className="text-blue-800 font-medium">
            Ca này chưa được phân loại. Bạn có thể bấm để AI xử lý riêng ca này:
          </span>
          <button
            type="button"
            disabled={isClassifying}
            onClick={() => onSingleClassify(rec.id)}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition cursor-pointer flex items-center gap-1 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Chạy AI ca này</span>
          </button>
        </div>
      )}
    </div>
  );
});

export const ExitInterviewManager: React.FC<ExitInterviewManagerProps> = ({
  currentUser,
  organizationHierarchy
}) => {
  const [activeSubTab, setActiveSubTab] = useState<ActiveSubTab>('dashboard');
  const [interviews, setInterviews] = useState<ExitInterviewRecord[]>([]);
  const [dashboardData, setDashboardData] = useState<ExitDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isClassifying, setIsClassifying] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  // Settings & Gemini API state
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [normalizeChamChong, setNormalizeChamChong] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [sheetUrlInput, setSheetUrlInput] = useState(DEFAULT_SHEET_URL);

  // Filters state
  const [filters, setFilters] = useState<ExitFilters>({
    fromDate: '',
    toDate: '',
    khoi: 'ALL',
    ban: 'ALL',
    phong: 'ALL',
    position: 'ALL',
    tenureBucket: 'ALL',
    status: 'ALL',
    search: ''
  });

  // Export options
  const [hidePii, setHidePii] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // View toggle for Pillar 2 (Chức vụ vs Công việc)
  const [pillar2ViewMode, setPillar2ViewMode] = useState<'position' | 'jobFunction'>('position');

  // Review Tab Filter
  const [reviewStatusFilter, setReviewStatusFilter] = useState<'ALL' | 'NEED_CLARIFICATION' | 'PENDING' | 'CONFIRMED'>('ALL');

  // Intake multi-row draft table
  const [draftRows, setDraftRows] = useState<IntakeDraftRow[]>(() => [
    createEmptyDraftRow(),
    createEmptyDraftRow(),
    createEmptyDraftRow()
  ]);

  // Import drawer/modal state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');

  // Review tab search & pagination state (avoids freezing DOM with 800+ records)
  const [reviewSearchText, setReviewSearchText] = useState('');
  const [reviewPage, setReviewPage] = useState(1);
  const [reviewPageSize, setReviewPageSize] = useState(20);

  function createEmptyDraftRow(): IntakeDraftRow {
    const firstJob = DEFAULT_JOB_POSITIONS[0];
    return {
      key: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      employeeId: '',
      fullName: '',
      birthDate: '',
      khoi: '',
      ban: '',
      phong: '',
      jobFunction: firstJob?.name || 'Bán Hàng',
      position: firstJob?.chucVus[0] || 'Cửa Hàng Trưởng',
      employeeType: 'FIELD',
      hireDate: '',
      exitDate: '',
      reasonByForm: '',
      reasonByInterview: '',
      interviewer: '',
      interviewDate: '',
      q1Plan: '',
      q2Equipment: '',
      q3Satisfaction: '',
      q4Suggestion: '',
      q5Other: '',
      isExpanded: false
    };
  }

  // Pre-flatten rooms list from hierarchy
  const availableRooms = useMemo(() => {
    return getAllRoomsFromHierarchy(organizationHierarchy);
  }, [organizationHierarchy]);

  // Load state from backend
  const loadState = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await safeFetchJson<{
        success: boolean;
        interviews: ExitInterviewRecord[];
        dashboard: ExitDashboardData;
        settings: {
          hasApiKey: boolean;
          normalizeChamChong: boolean;
          lastSheetUrl: string;
        };
      }>('/api/exit-interviews', { method: 'GET' });

      if (res.ok && res.data?.success) {
        setInterviews(res.data.interviews || []);
        setDashboardData(res.data.dashboard);
        setNormalizeChamChong(Boolean(res.data.settings?.normalizeChamChong));
        setHasApiKey(Boolean(res.data.settings?.hasApiKey));
        if (res.data.settings?.lastSheetUrl) {
          setSheetUrlInput(res.data.settings.lastSheetUrl);
        }
      }
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: `Lỗi kết nối máy chủ: ${err.message || 'Không thể tải dữ liệu.'}`
      });
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  // Filtered interviews for Review Tab (supports instant search across fields)
  const reviewFilteredInterviews = useMemo(() => {
    return interviews.filter((rec) => {
      if (reviewStatusFilter === 'NEED_CLARIFICATION' && rec.status !== 'NEED_CLARIFICATION') return false;
      if (reviewStatusFilter === 'PENDING' && rec.status !== 'PENDING') return false;
      if (reviewStatusFilter === 'CONFIRMED' && (rec.status !== 'CONFIRMED' && rec.status !== 'CLASSIFIED')) return false;
      const q = (reviewSearchText || '').toLowerCase().trim();
      if (q) {
        const match =
          (rec.employeeId || '').toLowerCase().includes(q) ||
          (rec.fullName || '').toLowerCase().includes(q) ||
          (rec.reasonByInterview || '').toLowerCase().includes(q) ||
          (rec.hm3 || '').toLowerCase().includes(q) ||
          (rec.phong || '').toLowerCase().includes(q) ||
          (rec.position || '').toLowerCase().includes(q) ||
          (rec.jobFunction || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [interviews, reviewStatusFilter, reviewSearchText]);

  const totalReviewItems = reviewFilteredInterviews.length;
  const totalReviewPages = Math.max(1, Math.ceil(totalReviewItems / reviewPageSize));
  const currentSafeReviewPage = Math.min(Math.max(1, reviewPage), totalReviewPages);

  const paginatedReviewInterviews = useMemo(() => {
    const start = (currentSafeReviewPage - 1) * reviewPageSize;
    return reviewFilteredInterviews.slice(start, start + reviewPageSize);
  }, [reviewFilteredInterviews, currentSafeReviewPage, reviewPageSize]);

  const pendingOnPageIds = useMemo(
    () => paginatedReviewInterviews.filter((r) => r.status === 'PENDING').map((r) => r.id),
    [paginatedReviewInterviews]
  );

  const handleSingleClassify = useCallback(async (id: string) => {
    setIsClassifying(true);
    try {
      const res = await safeFetchJson<any>('/api/exit-interviews/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id] })
      });
      if (res.ok) await loadState(true);
    } finally {
      setIsClassifying(false);
    }
  }, []);

  const handleStartEdit = useCallback((id: string) => {
    setInterviews((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status: 'NEED_CLARIFICATION', clarificationQuestion: 'HR chọn lại nhánh phân loại mong muốn:' }
          : r
      )
    );
  }, []);

  // Check completeness for Excel export
  const pendingCount = useMemo(
    () => interviews.filter((r) => r.status === 'PENDING').length,
    [interviews]
  );
  const needClarificationCount = useMemo(
    () => interviews.filter((r) => r.status === 'NEED_CLARIFICATION').length,
    [interviews]
  );
  const incompleteCount = pendingCount + needClarificationCount;
  const isExportUnlocked = interviews.length > 0 && incompleteCount === 0;

  // Auto-fill Khối and Ban when HR changes Phòng
  const handleDraftRoomChange = (idx: number, roomName: string) => {
    setDraftRows((prev) => {
      const next = [...prev];
      const row = { ...next[idx], phong: roomName };
      const matched = suggestHierarchyForPhong(organizationHierarchy, roomName);
      if (matched) {
        row.khoi = matched.khoi;
        row.ban = matched.ban;
      }
      next[idx] = row;
      return next;
    });
  };

  // Step 1: Save batch of entered rows to backend (PENDING)
  const handleSaveDraftBatch = async () => {
    const validRows = draftRows.filter(
      (r) => r.employeeId.trim() || r.fullName.trim() || r.reasonByInterview.trim()
    );
    if (validRows.length === 0) {
      setNotification({
        type: 'error',
        message: 'Vui lòng nhập ít nhất 1 dòng có thông tin (Mã NV, Họ tên hoặc Lý do phỏng vấn).'
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await safeFetchJson<{
        success: boolean;
        savedCount: number;
        total: number;
        error?: string;
      }>('/api/exit-interviews/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: validRows })
      });

      if (res.ok && res.data?.success) {
        setNotification({
          type: 'success',
          message: `Đã lưu thành công ${res.data.savedCount} ca phỏng vấn ở trạng thái "Chờ phân loại / PENDING". Bạn có thể bấm "Chạy AI phân loại" bất kỳ lúc nào.`
        });
        // Reset draft table with 3 empty rows
        setDraftRows([createEmptyDraftRow(), createEmptyDraftRow(), createEmptyDraftRow()]);
        await loadState(true);
        setActiveSubTab('review');
        setReviewStatusFilter('PENDING');
      } else {
        setNotification({
          type: 'error',
          message: res.data?.error || 'Lỗi khi lưu danh sách nhân viên.'
        });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Lỗi kết nối khi lưu.' });
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Run AI classification on PENDING records (or current page)
  const handleRunAiClassification = async (
    options: { ids?: string[]; forceAll?: boolean } | boolean = false
  ) => {
    const payload = typeof options === 'boolean' ? { forceAll: options } : options;
    setIsClassifying(true);
    try {
      const res = await safeFetchJson<{
        success: boolean;
        processed: number;
        classifiedCount: number;
        clarificationCount: number;
        error?: string;
      }>('/api/exit-interviews/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok && res.data?.success) {
        setNotification({
          type: 'success',
          message: `AI đã xử lý ${res.data.processed} ca: ${res.data.classifiedCount} ca đã phân loại thành công, ${res.data.clarificationCount} ca cần HR làm rõ.`
        });
        await loadState(true);
        setActiveSubTab('review');
        if (res.data.clarificationCount > 0) {
          setReviewStatusFilter('NEED_CLARIFICATION');
        }
      } else {
        setNotification({
          type: 'error',
          message: res.data?.error || 'Lỗi khi chạy AI phân loại.'
        });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Lỗi khi gọi AI phân loại.' });
    } finally {
      setIsClassifying(false);
    }
  };

  // Clarify: Quick reply click or dropdown selection
  const handleConfirmClarification = async (
    id: string,
    payload: { hm1?: string; hm2?: string; hm3?: string; answer?: string; note?: string }
  ) => {
    try {
      const res = await safeFetchJson<{ success: boolean; record: ExitInterviewRecord; error?: string }>(
        `/api/exit-interviews/${encodeURIComponent(id)}/clarify`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (res.ok && res.data?.success) {
        setNotification({
          type: 'success',
          message: 'Đã cập nhật phân loại thành công cho ca phỏng vấn!'
        });
        await loadState(true);
      } else {
        setNotification({
          type: 'error',
          message: res.data?.error || 'Lỗi khi cập nhật làm rõ.'
        });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message });
    }
  };

  // Google Sheet Sync
  const handleImportGoogleSheet = async () => {
    if (!sheetUrlInput.trim()) {
      setNotification({ type: 'error', message: 'Vui lòng nhập đường dẫn Google Sheets.' });
      return;
    }
    setIsLoading(true);
    try {
      const res = await safeFetchJson<{
        success: boolean;
        importedCount: number;
        total: number;
        error?: string;
      }>('/api/exit-interviews/import-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sheetUrl: sheetUrlInput.trim(), mode: importMode })
      });

      if (res.ok && res.data?.success) {
        setNotification({
          type: 'success',
          message: `Đồng bộ thành công ${res.data.importedCount} ca phỏng vấn từ Google Sheet! (Tổng hiện có: ${res.data.total} ca)`
        });
        setShowImportModal(false);
        await loadState(true);
        setActiveSubTab('review');
      } else {
        setNotification({
          type: 'error',
          message: res.data?.error || 'Không thể đồng bộ từ Google Sheet.'
        });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  // CSV / Text Paste Sync
  const handleImportText = async () => {
    if (!importText.trim()) {
      setNotification({ type: 'error', message: 'Vui lòng dán dữ liệu bảng hoặc CSV.' });
      return;
    }
    setIsLoading(true);
    try {
      const res = await safeFetchJson<{
        success: boolean;
        importedCount: number;
        total: number;
        error?: string;
      }>('/api/exit-interviews/import-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: importText, mode: importMode, source: 'manual-paste' })
      });

      if (res.ok && res.data?.success) {
        setNotification({
          type: 'success',
          message: `Đã nạp thành công ${res.data.importedCount} ca từ dữ liệu dán! (Tổng: ${res.data.total})`
        });
        setImportText('');
        setShowImportModal(false);
        await loadState(true);
        setActiveSubTab('review');
      } else {
        setNotification({
          type: 'error',
          message: res.data?.error || 'Lỗi khi đọc dữ liệu dán.'
        });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  // Export Excel (.xlsx)
  const handleExportXlsx = async (force = false) => {
    if (!isExportUnlocked && !force) {
      setNotification({
        type: 'error',
        message: `Khóa xuất Excel: Hiện còn ${incompleteCount} ca chưa hoàn thành phân loại (Chờ phân loại hoặc Cần làm rõ). Vui lòng hoàn tất phân loại 100% để mở khóa báo cáo chuẩn!`
      });
      return;
    }

    setIsExporting(true);
    try {
      const url = new URL('/api/exit-interviews/export-xlsx', window.location.origin);
      if (hidePii) url.searchParams.set('hidePii', '1');
      if (force) url.searchParams.set('force', '1');
      if (filters.fromDate) url.searchParams.set('fromDate', filters.fromDate);
      if (filters.toDate) url.searchParams.set('toDate', filters.toDate);
      if (filters.khoi && filters.khoi !== 'ALL') url.searchParams.set('khoi', filters.khoi);
      if (filters.ban && filters.ban !== 'ALL') url.searchParams.set('ban', filters.ban);
      if (filters.phong && filters.phong !== 'ALL') url.searchParams.set('phong', filters.phong);
      if (filters.position && filters.position !== 'ALL') url.searchParams.set('position', filters.position);
      if (filters.employeeType && filters.employeeType !== 'ALL') url.searchParams.set('employeeType', filters.employeeType);
      if (filters.interviewer && filters.interviewer !== 'ALL') url.searchParams.set('interviewer', filters.interviewer);
      if (filters.tenureBucket && filters.tenureBucket !== 'ALL') url.searchParams.set('tenureBucket', filters.tenureBucket);

      const resp = await fetch(url.toString(), { method: 'GET' });
      if (!resp.ok) {
        const errJson = await resp.json().catch(() => null);
        throw new Error(errJson?.error || `HTTP ${resp.status}`);
      }

      const blob = await resp.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      a.download = `Bao_cao_Phong_van_Nghi_viec_${stamp}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(downloadUrl);

      setNotification({
        type: 'success',
        message: 'Đã xuất file báo cáo Excel (.xlsx) 3 sheet thành công!'
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: `Lỗi xuất Excel: ${err.message}`
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Reset sample dataset
  const handleResetSample = async () => {
    if (!confirm('Bạn có chắc muốn đặt lại dữ liệu mẫu (12 ca phỏng vấn chuẩn)?')) return;
    setIsLoading(true);
    try {
      const res = await safeFetchJson<{ success: boolean; total: number }>('/api/exit-interviews/reset-sample', {
        method: 'POST'
      });
      if (res.ok && res.data?.success) {
        setNotification({
          type: 'success',
          message: `Đã nạp lại ${res.data.total} ca mẫu thành công!`
        });
        await loadState(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Delete single record
  const handleDeleteRecord = async (id: string) => {
    if (!confirm('Xác nhận xóa ca phỏng vấn này khỏi hệ thống?')) return;
    try {
      const res = await safeFetchJson<{ success: boolean; total: number }>(
        `/api/exit-interviews/${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
      if (res.ok && res.data?.success) {
        setNotification({ type: 'info', message: 'Đã xóa bản ghi phỏng vấn.' });
        await loadState(true);
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message });
    }
  };

  // Save Settings
  const handleSaveSettings = async () => {
    try {
      const res = await safeFetchJson<{ success: boolean; settings: any }>('/api/exit-interviews/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          geminiApiKey: apiKeyInput.trim() || undefined,
          normalizeChamChong,
          lastSheetUrl: sheetUrlInput.trim()
        })
      });
      if (res.ok && res.data?.success) {
        setHasApiKey(Boolean(res.data.settings?.hasApiKey));
        setShowSettingsModal(false);
        setNotification({ type: 'success', message: 'Đã cập nhật cài đặt thành công!' });
        await loadState(true);
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message });
    }
  };

  // Count filled rows in draft table
  const filledDraftCount = draftRows.filter(
    (r) => r.employeeId.trim() || r.fullName.trim() || r.reasonByInterview.trim()
  ).length;

  return (
    <div className="space-y-5 max-w-7xl mx-auto pb-12">
      {/* HEADER BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white rounded-2xl p-3.5 sm:p-6 shadow-xl border border-blue-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span className="p-2 bg-blue-600/30 border border-blue-400/30 rounded-xl text-blue-300">
                <UserMinus className="w-5 h-5 text-rose-400" />
              </span>
              <span className="text-xs uppercase tracking-widest font-bold text-blue-300">
                WELV HR WORKSPACE &bull; AI AGENT
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              Phân loại Phỏng vấn Nghỉ việc &amp; Dashboard Báo cáo
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Chuẩn hóa 20 cột Google Sheets &bull; Phân loại 3 cấp khóa cứng (3 HM1 / 8 HM2 / 28 HM3) &bull; Tương tác hỏi lại khi lý do mơ hồ &bull; Mở khóa xuất Excel (.xlsx) khi hoàn tất 100%.
            </p>
          </div>

          {/* Quick Action Buttons on Top Banner */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Run AI Button */}
            <button
              type="button"
              onClick={() => handleRunAiClassification(false)}
              disabled={isClassifying || interviews.length === 0}
              className="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
              title="Phân loại tự động các ca đang Chờ phân loại (PENDING)"
            >
              <Sparkles className={`w-4 h-4 text-amber-300 ${isClassifying ? 'animate-spin' : ''}`} />
              <span>{isClassifying ? 'Đang phân loại...' : `Chạy AI (${pendingCount} ca)`}</span>
            </button>

            {/* Export Excel Button with Lock State */}
            <button
              type="button"
              onClick={() => handleExportXlsx(false)}
              disabled={isExporting || interviews.length === 0}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer border ${
                isExportUnlocked
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 ring-2 ring-emerald-400/40 animate-pulse'
                  : 'bg-slate-800/80 hover:bg-slate-800 text-slate-300 border-slate-700'
              }`}
              title={
                isExportUnlocked
                  ? 'Đã mở khóa xuất báo cáo Excel 3 sheet!'
                  : `Đang khóa: Còn ${incompleteCount} ca chưa xong`
              }
            >
              {isExportUnlocked ? (
                <>
                  <Unlock className="w-4 h-4 text-emerald-300" />
                  <span>Xuất Excel (.xlsx)</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-amber-400" />
                  <span>Khóa Excel ({incompleteCount})</span>
                </>
              )}
            </button>

            {/* Settings Button */}
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="p-2 bg-white/10 hover:bg-white/20 text-slate-200 rounded-xl transition cursor-pointer"
              title="Cài đặt chuẩn & Khóa API Gemini"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* TOAST NOTIFICATION */}
      {notification && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-md animate-fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : notification.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : notification.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
            )}
            <span className="font-medium leading-tight">{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="p-1 hover:bg-black/5 rounded text-slate-500 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* SUB-TABS NAVIGATION (Tab 1: Nhập liệu & Đồng bộ | Tab 2: AI Phân loại & Hỏi lại | Tab 3: Dashboard Báo cáo) */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveSubTab('dashboard')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>3. Dashboard Báo Cáo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('review')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer relative ${
              activeSubTab === 'review'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>2. AI Phân Loại &amp; Hỏi Lại</span>
            {needClarificationCount > 0 && (
              <span className="px-1.5 py-0.2 bg-amber-500 text-white text-[10px] rounded-full font-bold ml-1">
                {needClarificationCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('intake')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'intake'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>1. Nhập Liệu &amp; Đồng Bộ</span>
            {filledDraftCount > 0 && (
              <span className="px-1.5 py-0.2 bg-blue-100 text-blue-700 text-[10px] rounded-full font-bold ml-1">
                {filledDraftCount}
              </span>
            )}
          </button>
        </div>

        {/* Right side shortcuts */}
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowImportModal(true)}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5 text-blue-600" />
            <span>Đồng bộ Sheet / CSV</span>
          </button>

          <button
            type="button"
            onClick={handleResetSample}
            className="px-2.5 py-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            title="Nạp lại 12 ca mẫu"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: NHẬP LIỆU & ĐỒNG BỘ (DATA INTAKE & SYNC) */}
      {/* ========================================================================= */}
      {activeSubTab === 'intake' && (
        <div className="space-y-4 animate-fade-in">
          {/* Top helper card */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                  Nhập nhanh nhiều nhân viên phỏng vấn nghỉ việc cùng lúc
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kết nối tự động với cây Cơ cấu tổ chức (khi chọn/nhập <strong>Phòng</strong>, hệ thống tự điền <strong>Khối</strong> và <strong>Ban</strong>). Bấm <strong>Lưu danh sách</strong> để lưu ở trạng thái <em>Chờ phân loại</em>, sau đó HR chủ động bấm <strong>Chạy AI phân loại</strong>.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setDraftRows((prev) => [...prev, createEmptyDraftRow()])
                  }
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Thêm 1 dòng</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraftRows((prev) => [
                      ...prev,
                      createEmptyDraftRow(),
                      createEmptyDraftRow(),
                      createEmptyDraftRow(),
                      createEmptyDraftRow(),
                      createEmptyDraftRow()
                    ])
                  }
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Thêm 5 dòng</span>
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3 w-10 text-center">#</th>
                    <th className="py-2.5 px-3 w-28">Mã NV *</th>
                    <th className="py-2.5 px-3 w-36">Họ và tên *</th>
                    <th className="py-2.5 px-3 w-28">Ngày sinh</th>
                    <th className="py-2.5 px-3 w-44">Phòng (Bộ phận) *</th>
                    <th className="py-2.5 px-3 w-32">Khối &bull; Ban</th>
                    <th className="py-2.5 px-3 w-36">Công việc *</th>
                    <th className="py-2.5 px-3 w-36">Chức vụ *</th>
                    <th className="py-2.5 px-3 w-24">Phân loại</th>
                    <th className="py-2.5 px-3 w-28">Ngày vào</th>
                    <th className="py-2.5 px-3 w-28">Ngày nghỉ</th>
                    <th className="py-2.5 px-3 min-w-[180px]">Lý do phỏng vấn *</th>
                    <th className="py-2.5 px-3 w-32">Người phụ trách</th>
                    <th className="py-2.5 px-3 w-28">Ngày PV</th>
                    <th className="py-2.5 px-3 w-20 text-center">Khảo sát</th>
                    <th className="py-2.5 px-3 w-12 text-center">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {draftRows.map((row, idx) => (
                    <React.Fragment key={row.key}>
                      <tr className="hover:bg-slate-50/70 transition">
                        <td className="py-2 px-3 text-center text-slate-400 font-mono">
                          {idx + 1}
                        </td>

                        {/* Mã NV */}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            placeholder="WV..."
                            value={row.employeeId}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], employeeId: val };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 font-mono font-medium"
                          />
                        </td>

                        {/* Họ và tên */}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            placeholder="Nguyễn Văn A"
                            value={row.fullName}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], fullName: val };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 font-medium"
                          />
                        </td>

                        {/* Ngày sinh */}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            placeholder="DD/MM/YYYY"
                            value={row.birthDate}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], birthDate: val };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                          />
                        </td>

                        {/* Phòng with Datalist for autocomplete */}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            list={`rooms-list-${idx}`}
                            placeholder="Chọn hoặc gõ Phòng..."
                            value={row.phong}
                            onChange={(e) => handleDraftRoomChange(idx, e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-blue-500"
                          />
                          <datalist id={`rooms-list-${idx}`}>
                            {availableRooms.map((r, rIdx) => (
                              <option key={rIdx} value={r.phong}>
                                {r.khoi} &gt; {r.ban}
                              </option>
                            ))}
                          </datalist>
                        </td>

                        {/* Khối & Ban (Auto-filled) */}
                        <td className="py-2 px-2 text-[11px] text-slate-500 leading-tight">
                          <div className="font-semibold text-slate-700 truncate max-w-[120px]" title={row.khoi || 'Chưa phân Khối'}>
                            {row.khoi || '(Chưa có Khối)'}
                          </div>
                          <div className="text-slate-400 truncate max-w-[120px]" title={row.ban || 'Chưa phân Ban'}>
                            {row.ban || '(Chưa có Ban)'}
                          </div>
                        </td>

                        {/* Công việc (Tiêu chuẩn hệ thống) */}
                        <td className="py-2 px-2">
                          <select
                            value={row.jobFunction}
                            onChange={(e) => {
                              const newJob = e.target.value;
                              const found = DEFAULT_JOB_POSITIONS.find((j) => j.name === newJob);
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = {
                                  ...next[idx],
                                  jobFunction: newJob,
                                  position: found?.chucVus[0] || next[idx].position
                                };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-medium text-blue-900 focus:ring-1 focus:ring-blue-500"
                          >
                            {!DEFAULT_JOB_POSITIONS.some((j) => j.name === row.jobFunction) && row.jobFunction && (
                              <option value={row.jobFunction}>{row.jobFunction}</option>
                            )}
                            {DEFAULT_JOB_POSITIONS.map((j) => (
                              <option key={j.id} value={j.name}>
                                {j.name}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Chức vụ (Phụ thuộc Công việc) */}
                        <td className="py-2 px-2">
                          {(() => {
                            const currentJobObj =
                              DEFAULT_JOB_POSITIONS.find((j) => j.name === row.jobFunction) || DEFAULT_JOB_POSITIONS[0];
                            const chucVuOptions = currentJobObj?.chucVus || [];
                            return (
                              <select
                                value={row.position}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setDraftRows((prev) => {
                                    const next = [...prev];
                                    next[idx] = { ...next[idx], position: val };
                                    return next;
                                  });
                                }}
                                className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-medium text-slate-800 focus:ring-1 focus:ring-blue-500"
                              >
                                {!chucVuOptions.includes(row.position) && row.position && (
                                  <option value={row.position}>{row.position}</option>
                                )}
                                {chucVuOptions.map((cv) => (
                                  <option key={cv} value={cv}>
                                    {cv}
                                  </option>
                                ))}
                              </select>
                            );
                          })()}
                        </td>

                        {/* Phân loại (Loại nhân viên) */}
                        <td className="py-2 px-2">
                          <select
                            value={row.employeeType}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], employeeType: val };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white font-medium text-slate-800"
                          >
                            <option value="FIELD">FIELD</option>
                            <option value="OFFICE">OFFICE</option>
                            <option value="Khác">Khác</option>
                          </select>
                        </td>

                        {/* Ngày vào */}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            placeholder="DD/MM/YYYY"
                            value={row.hireDate}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], hireDate: val };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                          />
                        </td>

                        {/* Ngày nghỉ */}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            placeholder="DD/MM/YYYY"
                            value={row.exitDate}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], exitDate: val };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                          />
                        </td>

                        {/* Lý do theo phỏng vấn */}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            placeholder="Ghi rõ lý do phỏng vấn..."
                            value={row.reasonByInterview}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], reasonByInterview: val };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-medium focus:ring-1 focus:ring-blue-500"
                          />
                        </td>

                        {/* Người phụ trách */}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            placeholder="HR phụ trách..."
                            value={row.interviewer}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], interviewer: val };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs"
                          />
                        </td>

                        {/* Ngày phỏng vấn */}
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            placeholder="DD/MM/YYYY"
                            value={row.interviewDate}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], interviewDate: val };
                                return next;
                              });
                            }}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                          />
                        </td>

                        {/* Toggle expand 5 survey questions */}
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              setDraftRows((prev) => {
                                const next = [...prev];
                                next[idx] = { ...next[idx], isExpanded: !next[idx].isExpanded };
                                return next;
                              });
                            }}
                            className={`p-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                              row.isExpanded
                                ? 'bg-blue-100 text-blue-700'
                                : 'text-slate-500 hover:bg-slate-100'
                            }`}
                            title="Điền thêm câu hỏi 1-5 và lý do theo đơn"
                          >
                            {row.isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </td>

                        {/* Delete row */}
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              if (draftRows.length <= 1) {
                                setDraftRows([createEmptyDraftRow()]);
                              } else {
                                setDraftRows((prev) => prev.filter((_, i) => i !== idx));
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Xóa dòng này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>

                      {/* Expanded row for 5 survey questions */}
                      {row.isExpanded && (
                        <tr className="bg-slate-50/60 border-b border-slate-200">
                          <td colSpan={16} className="p-3 text-xs">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-inner">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  Lý do theo đơn:
                                </label>
                                <input
                                  type="text"
                                  placeholder="Ghi lý do ghi trên đơn..."
                                  value={row.reasonByForm}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setDraftRows((prev) => {
                                      const next = [...prev];
                                      next[idx] = { ...next[idx], reasonByForm: val };
                                      return next;
                                    });
                                  }}
                                  className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  1. Kế hoạch sau khi nghỉ việc:
                                </label>
                                <input
                                  type="text"
                                  placeholder="Về quê, tìm việc mới, ở nhà..."
                                  value={row.q1Plan}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setDraftRows((prev) => {
                                      const next = [...prev];
                                      next[idx] = { ...next[idx], q1Plan: val };
                                      return next;
                                    });
                                  }}
                                  className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  2. Điều kiện làm việc (trang bị đủ không?):
                                </label>
                                <input
                                  type="text"
                                  placeholder="Đủ trang thiết bị / còn thiếu..."
                                  value={row.q2Equipment}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setDraftRows((prev) => {
                                      const next = [...prev];
                                      next[idx] = { ...next[idx], q2Equipment: val };
                                      return next;
                                    });
                                  }}
                                  className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  3. Cảm thấy hài lòng về điều gì:
                                </label>
                                <input
                                  type="text"
                                  placeholder="Đồng nghiệp, cơm ca, môi trường..."
                                  value={row.q3Satisfaction}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setDraftRows((prev) => {
                                      const next = [...prev];
                                      next[idx] = { ...next[idx], q3Satisfaction: val };
                                      return next;
                                    });
                                  }}
                                  className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  4. Đề xuất phát triển công ty:
                                </label>
                                <input
                                  type="text"
                                  placeholder="Đề xuất cải tiến chế độ, quy trình..."
                                  value={row.q4Suggestion}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setDraftRows((prev) => {
                                      const next = [...prev];
                                      next[idx] = { ...next[idx], q4Suggestion: val };
                                      return next;
                                    });
                                  }}
                                  className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  5. Ý kiến khác:
                                </label>
                                <input
                                  type="text"
                                  placeholder="Các phản ánh thêm nếu có..."
                                  value={row.q5Other}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setDraftRows((prev) => {
                                      const next = [...prev];
                                      next[idx] = { ...next[idx], q5Other: val };
                                      return next;
                                    });
                                  }}
                                  className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom 2-step action bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="text-xs text-slate-600">
                Đã điền: <strong className="text-blue-700">{filledDraftCount}</strong> / {draftRows.length} dòng
              </div>

              <div className="flex items-center gap-3">
                {/* Step 1 Button: Lưu danh sách (Chờ phân loại) */}
                <button
                  type="button"
                  onClick={handleSaveDraftBatch}
                  disabled={isLoading || filledDraftCount === 0}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <FileText className="w-4 h-4" />
                  <span>Bước 1: Lưu danh sách (Chờ phân loại)</span>
                </button>

                {/* Step 2 Button: Chạy AI phân loại */}
                <button
                  type="button"
                  onClick={() => handleRunAiClassification(false)}
                  disabled={isClassifying || interviews.length === 0}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Bước 2: Chạy AI phân loại</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: AI PHÂN LOẠI & HỎI LẠI (REVIEW & CLARIFICATION) */}
      {/* ========================================================================= */}
      {activeSubTab === 'review' && (
        <div className="space-y-4 animate-fade-in">
          {/* Top Control Bar: Status filters + Search + Batch AI actions */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Status Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setReviewStatusFilter('ALL');
                    setReviewPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                    reviewStatusFilter === 'ALL'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Tất cả ({interviews.length})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReviewStatusFilter('NEED_CLARIFICATION');
                    setReviewPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    reviewStatusFilter === 'NEED_CLARIFICATION'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Cần làm rõ ({needClarificationCount})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReviewStatusFilter('PENDING');
                    setReviewPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    reviewStatusFilter === 'PENDING'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Chờ phân loại ({pendingCount})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setReviewStatusFilter('CONFIRMED');
                    setReviewPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    reviewStatusFilter === 'CONFIRMED'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Đã phân loại ({interviews.length - incompleteCount})</span>
                </button>
              </div>

              {/* Action Buttons: Classify Page & Classify All */}
              <div className="flex items-center gap-2">
                {pendingOnPageIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleRunAiClassification({ ids: pendingOnPageIds })}
                    disabled={isClassifying}
                    className="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-xs font-bold shadow-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>Chạy AI trang này ({pendingOnPageIds.length} ca)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleRunAiClassification({ forceAll: true })}
                  disabled={isClassifying || interviews.length === 0}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5"
                  title="Phân loại lại toàn bộ danh sách bằng AI"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Phân loại lại toàn bộ</span>
                </button>
              </div>
            </div>

            {/* Sub Bar: Search & Page size & Quick Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
              {/* Quick Search */}
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm theo Mã NV, Họ tên, Phòng, Chức vụ, Lý do, Tiêu chuẩn..."
                  value={reviewSearchText}
                  onChange={(e) => {
                    setReviewSearchText(e.target.value);
                    setReviewPage(1);
                  }}
                  className="w-full pl-9 pr-8 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-slate-50/50"
                />
                {reviewSearchText && (
                  <button
                    type="button"
                    onClick={() => {
                      setReviewSearchText('');
                      setReviewPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Items per page selector & Pagination summary */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-1.5 text-slate-500">
                  <span>Hiển thị</span>
                  <select
                    value={reviewPageSize}
                    onChange={(e) => {
                      setReviewPageSize(Number(e.target.value));
                      setReviewPage(1);
                    }}
                    className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <span>ca / trang</span>
                </div>

                <div className="h-4 w-px bg-slate-200" />

                {/* Page Navigation */}
                <div className="flex items-center gap-1 text-slate-600">
                  <span className="font-semibold text-slate-800">
                    Trang {currentSafeReviewPage} / {totalReviewPages}
                  </span>
                  <span className="text-slate-400">({totalReviewItems} ca)</span>

                  <button
                    type="button"
                    onClick={() => setReviewPage((p) => Math.max(1, p - 1))}
                    disabled={currentSafeReviewPage <= 1}
                    className="p-1 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed ml-1"
                    title="Trang trước"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewPage((p) => Math.min(totalReviewPages, p + 1))}
                    disabled={currentSafeReviewPage >= totalReviewPages}
                    className="p-1 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Trang sau"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Cards List */}
          {reviewFilteredInterviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
              <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
              <p className="font-semibold text-slate-700">Không có ca phỏng vấn nào phù hợp với bộ lọc.</p>
              <p className="text-xs text-slate-400 mt-1">
                Hãy chuyển sang tab khác, xóa từ khóa tìm kiếm hoặc nhập thêm nhân viên tại tab <strong>1. Nhập Liệu &amp; Đồng Bộ</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {paginatedReviewInterviews.map((rec) => (
                <ReviewCardItem
                  key={rec.id}
                  rec={rec}
                  normalizeChamChong={normalizeChamChong}
                  onConfirmClarification={handleConfirmClarification}
                  onDeleteRecord={handleDeleteRecord}
                  onSingleClassify={handleSingleClassify}
                  isClassifying={isClassifying}
                  onStartEdit={handleStartEdit}
                />
              ))}
            </div>
          )}

          {/* Bottom Pagination Bar */}
          {totalReviewPages > 1 && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-slate-500">
                Hiển thị từ <strong className="text-slate-800">{(currentSafeReviewPage - 1) * reviewPageSize + 1}</strong> đến{' '}
                <strong className="text-slate-800">
                  {Math.min(currentSafeReviewPage * reviewPageSize, totalReviewItems)}
                </strong>{' '}
                trong tổng số <strong className="text-slate-800">{totalReviewItems}</strong> ca phỏng vấn
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setReviewPage(1)}
                  disabled={currentSafeReviewPage <= 1}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-slate-700 font-medium"
                >
                  <ChevronsLeft className="w-3.5 h-3.5" />
                  <span>Đầu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReviewPage((p) => Math.max(1, p - 1))}
                  disabled={currentSafeReviewPage <= 1}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-slate-700 font-medium"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Trước</span>
                </button>

                <div className="px-3 py-1 font-bold text-slate-800 bg-slate-100 rounded-lg">
                  {currentSafeReviewPage} / {totalReviewPages}
                </div>

                <button
                  type="button"
                  onClick={() => setReviewPage((p) => Math.min(totalReviewPages, p + 1))}
                  disabled={currentSafeReviewPage >= totalReviewPages}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-slate-700 font-medium"
                >
                  <span>Sau</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setReviewPage(totalReviewPages)}
                  disabled={currentSafeReviewPage >= totalReviewPages}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-slate-700 font-medium"
                >
                  <span>Cuối</span>
                  <ChevronsRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: DASHBOARD BÁO CÁO 3 TRỤ CỘT (ANALYTICS & REPORTING) */}
      {/* ========================================================================= */}
      {activeSubTab === 'dashboard' && dashboardData && (
        <div className="space-y-6 animate-fade-in">
          {/* GLOBAL FILTERS BAR */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Filter className="w-4 h-4 text-blue-600" />
                Bộ lọc toàn cục Dashboard
              </span>
              <button
                type="button"
                onClick={() =>
                  setFilters({
                    fromDate: '',
                    toDate: '',
                    khoi: 'ALL',
                    ban: 'ALL',
                    phong: 'ALL',
                    position: 'ALL',
                    tenureBucket: 'ALL',
                    status: 'ALL',
                    search: ''
                  })
                }
                className="text-xs text-blue-600 hover:underline font-semibold cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 text-xs">
              {/* Date from */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Từ ngày nghỉ:</label>
                <DateInputDDMMYYYY
                  value={filters.fromDate || ''}
                  onChange={(val) => setFilters((p) => ({ ...p, fromDate: val }))}
                  className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>

              {/* Date to */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Đến ngày nghỉ:</label>
                <DateInputDDMMYYYY
                  value={filters.toDate || ''}
                  onChange={(val) => setFilters((p) => ({ ...p, toDate: val }))}
                  className="px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>

              {/* Khối */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Khối:</label>
                <select
                  value={filters.khoi || 'ALL'}
                  onChange={(e) => setFilters((p) => ({ ...p, khoi: e.target.value }))}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  <option value="ALL">Tất cả Khối</option>
                  {dashboardData.filterOptions.khoi.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              {/* Phòng */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Phòng / Bếp:</label>
                <select
                  value={filters.phong || 'ALL'}
                  onChange={(e) => setFilters((p) => ({ ...p, phong: e.target.value }))}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  <option value="ALL">Tất cả Phòng/Bếp</option>
                  {dashboardData.filterOptions.phong.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {/* Chức vụ */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Chức vụ:</label>
                <select
                  value={filters.position || 'ALL'}
                  onChange={(e) => setFilters((p) => ({ ...p, position: e.target.value }))}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  <option value="ALL">Tất cả Chức vụ</option>
                  {dashboardData.filterOptions.position.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </div>

              {/* Phân loại nhân viên */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Phân loại:</label>
                <select
                  value={filters.employeeType || 'ALL'}
                  onChange={(e) => setFilters((p) => ({ ...p, employeeType: e.target.value }))}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  <option value="ALL">Tất cả Phân loại</option>
                  {(dashboardData.filterOptions.employeeType || []).map((et) => (
                    <option key={et} value={et}>
                      {et}
                    </option>
                  ))}
                </select>
              </div>

              {/* Nhóm thâm niên */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-0.5">Nhóm thâm niên:</label>
                <select
                  value={filters.tenureBucket || 'ALL'}
                  onChange={(e) => setFilters((p) => ({ ...p, tenureBucket: e.target.value }))}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  <option value="ALL">Tất cả Thâm niên</option>
                  {dashboardData.filterOptions.tenureBucket.map((tb) => (
                    <option key={tb} value={tb}>
                      {tb}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* KPI CARDS (Summary & Readiness) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Total */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-1">
              <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
                Tổng số ca phỏng vấn
              </div>
              <div className="text-2xl font-black text-slate-900">
                {dashboardData.kpi.total}
              </div>
              <div className="text-[11px] text-slate-400">
                Trong phạm vi bộ lọc đang chọn
              </div>
            </div>

            {/* Confirmed */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-emerald-200 space-y-1">
              <div className="text-emerald-700 text-xs font-semibold uppercase tracking-wider flex items-center justify-between">
                <span>Đã chốt phân loại</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-800">
                {dashboardData.kpi.confirmedCount}
              </div>
              <div className="text-[11px] text-emerald-600 font-semibold">
                Đạt{' '}
                {dashboardData.kpi.total > 0
                  ? Math.round((dashboardData.kpi.confirmedCount / dashboardData.kpi.total) * 100)
                  : 0}
                % tiến độ
              </div>
            </div>

            {/* Need Clarification */}
            <div className={`rounded-2xl p-4 shadow-sm border space-y-1 ${
              dashboardData.kpi.needClarificationCount > 0
                ? 'bg-amber-50/60 border-amber-300'
                : 'bg-white border-slate-200'
            }`}>
              <div className="text-amber-800 text-xs font-semibold uppercase tracking-wider flex items-center justify-between">
                <span>Cần làm rõ</span>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-2xl font-black text-amber-900">
                {dashboardData.kpi.needClarificationCount}
              </div>
              <div className="text-[11px] text-amber-700">
                {dashboardData.kpi.needClarificationCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('review');
                      setReviewStatusFilter('NEED_CLARIFICATION');
                    }}
                    className="underline font-bold hover:text-amber-900 cursor-pointer"
                  >
                    Bấm để làm rõ ngay &rarr;
                  </button>
                ) : (
                  'Không có ca vướng mắc'
                )}
              </div>
            </div>

            {/* Pending */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-1">
              <div className="text-blue-700 text-xs font-semibold uppercase tracking-wider flex items-center justify-between">
                <span>Chờ phân loại</span>
                <Clock className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-black text-blue-800">
                {dashboardData.kpi.pendingCount}
              </div>
              <div className="text-[11px] text-blue-600">
                {dashboardData.kpi.pendingCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleRunAiClassification(false)}
                    className="underline font-bold hover:text-blue-900 cursor-pointer"
                  >
                    Bấm chạy AI ({dashboardData.kpi.pendingCount}) &rarr;
                  </button>
                ) : (
                  'Đã quét toàn bộ'
                )}
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* TRỤ CỘT 1: THEO LÝ DO NGHỈ VIỆC (HẠNG MỤC 1 &rarr; 2 &rarr; 3) */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-600" />
                Trụ cột 1: Phân loại theo Lý do nghỉ việc (Hạng mục 1 &rarr; 2 &rarr; 3)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tỷ trọng 3 nhóm lớn (Vấn đề cá nhân, Vấn đề công ty, Vi phạm nội quy) và chi tiết drill-down xuống 28 nhánh chuẩn.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Donut Chart Hạng mục 1 */}
              <div className="lg:col-span-5 flex flex-col items-center">
                <div className="text-xs font-bold text-slate-700 mb-1">
                  Cơ cấu Hạng mục 1
                </div>
                <div className="w-full h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboardData.byHm1}
                        dataKey="count"
                        nameKey="hm1"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={3}
                        label={({ name, percent }: any) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      >
                        {dashboardData.byHm1.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={HM1_COLORS[entry.hm1] || '#94a3b8'}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: any) => [`${value} ca`, 'Số lượng']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex flex-wrap justify-center gap-3 text-xs mt-2">
                  {dashboardData.byHm1.map((item) => (
                    <div key={item.hm1} className="flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: HM1_COLORS[item.hm1] || '#94a3b8' }}
                      />
                      <span className="font-medium text-slate-700">{item.hm1}:</span>
                      <span className="font-bold text-slate-900">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Hạng mục 3 Drill-down List / Bars */}
              <div className="lg:col-span-7 space-y-3">
                <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Chi tiết các nhánh Hạng mục 3 xuất hiện nhiều nhất:</span>
                  <span className="text-slate-400 font-normal">
                    (Hiển thị {dashboardData.byHm3.filter((x) => x.count > 0).length} / 28 nhánh)
                  </span>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {dashboardData.byHm3.filter((x) => x.count > 0).length === 0 ? (
                    <div className="text-xs text-slate-400 italic py-6 text-center">
                      Chưa có ca nào được phân loại theo Hạng mục 3.
                    </div>
                  ) : (
                    dashboardData.byHm3
                      .filter((x) => x.count > 0)
                      .map((item) => {
                        const barColor = HM1_COLORS[item.hm1] || '#3b82f6';
                        return (
                          <div key={item.id} className="text-xs space-y-1">
                            <div className="flex justify-between items-center text-slate-700 font-medium">
                              <span className="truncate max-w-[280px]">
                                <strong className="text-slate-900">{item.hm3}</strong>{' '}
                                <span className="text-[11px] text-slate-400 font-normal">
                                  ({item.hm2} &bull; {item.hm1})
                                </span>
                              </span>
                              <span className="font-mono font-bold text-slate-900 shrink-0">
                                {item.count} ca ({item.pct}%)
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                              <div
                                className="h-2 rounded-full transition-all duration-500"
                                style={{
                                  width: `${Math.min(100, Math.max(4, item.pct))}%`,
                                  backgroundColor: barColor
                                }}
                              />
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* TRỤ CỘT 2: THEO CHỨC VỤ / CÔNG VIỆC */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-indigo-600" />
                  Trụ cột 2: Phân loại theo Chức vụ &amp; Vị trí công việc
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Biểu đồ cột chồng &amp; Ma trận phân tích lý do nghỉ việc theo nhóm chức vụ hoặc vị trí công việc.
                </p>
              </div>

              {/* Toggle Position vs Job Function */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setPillar2ViewMode('position')}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    pillar2ViewMode === 'position'
                      ? 'bg-white text-indigo-700 shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Theo Chức vụ
                </button>
                <button
                  type="button"
                  onClick={() => setPillar2ViewMode('jobFunction')}
                  className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                    pillar2ViewMode === 'jobFunction'
                      ? 'bg-white text-indigo-700 shadow-xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Theo Công việc
                </button>
              </div>
            </div>

            {/* Stacked Bar Chart */}
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    pillar2ViewMode === 'position'
                      ? dashboardData.byPosition.slice(0, 8)
                      : dashboardData.byJobFunction.slice(0, 8)
                  }
                  margin={{ top: 10, right: 20, left: 0, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey={pillar2ViewMode === 'position' ? 'position' : 'jobFunction'}
                    tick={{ fontSize: 11 }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="hm1Counts.Vấn đề cá nhân" name="Vấn đề cá nhân" stackId="a" fill="#3b82f6" />
                  <Bar dataKey="hm1Counts.Vấn đề công ty" name="Vấn đề công ty" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="hm1Counts.Vi phạm nội quy" name="Vi phạm nội quy" stackId="a" fill="#ef4444" />
                  <Bar dataKey="unclassified" name="Chưa phân loại" stackId="a" fill="#cbd5e1" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">
                      {pillar2ViewMode === 'position' ? 'Chức vụ' : 'Vị trí công việc'}
                    </th>
                    <th className="py-2.5 px-3 text-center text-blue-700">Vấn đề cá nhân</th>
                    <th className="py-2.5 px-3 text-center text-amber-700">Vấn đề công ty</th>
                    <th className="py-2.5 px-3 text-center text-rose-700">Vi phạm nội quy</th>
                    <th className="py-2.5 px-3 text-center text-slate-400">Chưa xong</th>
                    <th className="py-2.5 px-3 text-right font-black">Tổng cộng</th>
                    <th className="py-2.5 px-3 text-right">Tỷ trọng (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {(pillar2ViewMode === 'position'
                    ? dashboardData.byPosition
                    : dashboardData.byJobFunction
                  ).map((row: any, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-semibold text-slate-800">
                        {pillar2ViewMode === 'position' ? row.position : row.jobFunction}
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-blue-700 font-medium">
                        {row.hm1Counts['Vấn đề cá nhân'] || 0}
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-amber-700 font-medium">
                        {row.hm1Counts['Vấn đề công ty'] || 0}
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-rose-700 font-medium">
                        {row.hm1Counts['Vi phạm nội quy'] || 0}
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-slate-400">
                        {row.unclassified || 0}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {row.total}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-slate-600">
                        {row.pct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* TRỤ CỘT 3: THEO THÂM NIÊN LÀM VIỆC (6 MỐC CHUẨN) */}
          {/* ========================================================================= */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-teal-600" />
                Trụ cột 3: Phân loại theo Thâm niên làm việc (6 mốc chuẩn)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tính chuẩn từ <strong>Ngày vào</strong> &rarr; <strong>Ngày nghỉ việc</strong> chia theo 6 mốc: &lt; 1 tháng, 1–3 tháng, 3–6 tháng, 6–12 tháng, 1–3 năm, &gt; 3 năm.
              </p>
            </div>

            {/* Stacked Bar Chart for Tenure */}
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dashboardData.byTenure} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="tenureBucket" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                  <Bar dataKey="hm1Counts.Vấn đề cá nhân" name="Vấn đề cá nhân" stackId="b" fill="#3b82f6" />
                  <Bar dataKey="hm1Counts.Vấn đề công ty" name="Vấn đề công ty" stackId="b" fill="#f59e0b" />
                  <Bar dataKey="hm1Counts.Vi phạm nội quy" name="Vi phạm nội quy" stackId="b" fill="#ef4444" />
                  <Bar dataKey="unclassified" name="Chưa phân loại" stackId="b" fill="#cbd5e1" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Matrix Table for Tenure */}
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Nhóm thâm niên</th>
                    <th className="py-2.5 px-3 text-center text-blue-700">Vấn đề cá nhân</th>
                    <th className="py-2.5 px-3 text-center text-amber-700">Vấn đề công ty</th>
                    <th className="py-2.5 px-3 text-center text-rose-700">Vi phạm nội quy</th>
                    <th className="py-2.5 px-3 text-center text-slate-400">Chưa xong</th>
                    <th className="py-2.5 px-3 text-right font-black">Tổng cộng</th>
                    <th className="py-2.5 px-3 text-right">Tỷ trọng (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {dashboardData.byTenure.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-semibold text-slate-800">
                        {row.tenureBucket}
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-blue-700 font-medium">
                        {row.hm1Counts['Vấn đề cá nhân'] || 0}
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-amber-700 font-medium">
                        {row.hm1Counts['Vấn đề công ty'] || 0}
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-rose-700 font-medium">
                        {row.hm1Counts['Vi phạm nội quy'] || 0}
                      </td>
                      <td className="py-2 px-3 text-center font-mono text-slate-400">
                        {row.unclassified || 0}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        {row.total}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-slate-600">
                        {row.pct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* BOTTOM EXPORT EXCEL SECTION WITH UNLOCK CONDITIONS */}
          <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold text-base text-white">
                  Xuất Báo Cáo Phỏng Vấn Nghỉ Việc Chuẩn (.xlsx)
                </h3>
              </div>
              <p className="text-xs text-slate-300 max-w-xl">
                Bao gồm 3 sheet: <strong>Dashboard_Tong_hop</strong>, <strong>Du_lieu_phan_loai</strong> (đủ 20 cột gốc + Thâm niên + Trạng thái), và <strong>Tieu_chuan_3_cap</strong>.
              </p>
              <div className="flex items-center gap-4 text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-white">
                  <input
                    type="checkbox"
                    checked={hidePii}
                    onChange={(e) => setHidePii(e.target.checked)}
                    className="rounded border-slate-700 text-blue-600"
                  />
                  <span>Ẩn tên cá nhân (bảo vệ PII: ***)</span>
                </label>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleExportXlsx(false)}
                disabled={isExporting}
                className={`px-5 py-3 rounded-xl text-xs font-bold shadow-lg transition flex items-center gap-2 cursor-pointer ${
                  isExportUnlocked
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white ring-2 ring-emerald-400'
                    : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                }`}
              >
                {isExportUnlocked ? (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Tải Báo Cáo Excel (.xlsx)</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 text-amber-400" />
                    <span>Khóa xuất (Còn {incompleteCount} ca chưa xong)</span>
                  </>
                )}
              </button>

              {!isExportUnlocked && (
                <div className="text-[11px] text-amber-400 text-right">
                  Cần phân loại 100% để mở khóa xuất báo cáo
                  {incompleteCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleExportXlsx(true)}
                      className="ml-2 text-slate-400 hover:text-slate-200 underline text-[10px] cursor-pointer"
                    >
                      (Xuất ép buộc)
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ĐỒNG BỘ GOOGLE SHEET / CSV / PASTE */}
      {/* ========================================================================= */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 relative shadow-2xl space-y-4 border border-slate-200 text-xs animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
                  <UploadCloud className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Đồng bộ Phỏng vấn Nghỉ việc từ Google Sheet / CSV
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Hỗ trợ cấu trúc chuẩn 20 cột (tab NhapLieu).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mode selection */}
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-xl">
              <span>Chế độ nạp dữ liệu:</span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                />
                <span>Thay thế toàn bộ (Ghi mới)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'append'}
                  onChange={() => setImportMode('append')}
                />
                <span>Nối tiếp (Thêm vào danh sách hiện có)</span>
              </label>
            </div>

            {/* Section 1: Google Sheet URL */}
            <div className="space-y-2 border border-slate-200 p-3.5 rounded-xl bg-slate-50/50">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5 text-blue-600" />
                Cách 1: Đồng bộ trực tiếp từ đường dẫn Google Sheets
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  value={sheetUrlInput}
                  onChange={(e) => setSheetUrlInput(e.target.value)}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:ring-1 focus:ring-blue-500 font-mono"
                />
                <button
                  type="button"
                  onClick={handleImportGoogleSheet}
                  disabled={isLoading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs shadow transition cursor-pointer disabled:opacity-50 shrink-0"
                >
                  Đồng bộ ngay
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Lưu ý: Sheet cần bật quyền chia sẻ <em>"Bất kỳ ai có đường liên kết đều có thể xem"</em>. Hệ thống tự động dùng <code>/export?format=csv</code> mà không tự ép gid=0.
              </p>
            </div>

            {/* Section 2: CSV File or Direct Paste */}
            <div className="space-y-2 border border-slate-200 p-3.5 rounded-xl bg-slate-50/50">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-emerald-600" />
                Cách 2: Dán trực tiếp từ Excel / File CSV
              </div>
              <textarea
                rows={5}
                placeholder="Dán toàn bộ bảng từ Excel hoặc Google Sheets (gồm cả dòng tiêu đề)..."
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono bg-white focus:ring-1 focus:ring-blue-500"
              />
              <div className="flex justify-between items-center">
                <label className="text-[11px] text-slate-500 cursor-pointer flex items-center gap-1.5 hover:text-slate-800">
                  <UploadCloud className="w-3.5 h-3.5 text-blue-600" />
                  <span>Hoặc chọn file .csv từ máy:</span>
                  <input
                    type="file"
                    accept=".csv,.tsv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        setImportText(String(ev.target?.result || ''));
                      };
                      reader.readAsText(file, 'utf-8');
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={handleImportText}
                  disabled={isLoading || !importText.trim()}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow transition cursor-pointer disabled:opacity-50"
                >
                  Nạp dữ liệu dán
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CÀI ĐẶT & GEMINI API KEY */}
      {/* ========================================================================= */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 relative shadow-2xl space-y-4 border border-slate-200 text-xs animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Cài đặt Module Phỏng vấn Nghỉ việc
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Toggle Chăm trồng vs Chăm chồng */}
            <div className="space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="font-bold text-slate-800">
                    Hiển thị nhánh "Chăm chồng"
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Mặc định theo tiêu chuẩn gốc là "Chăm trồng" (lỗi chính tả lịch sử). Bật tùy chọn này để chuẩn hóa thành "Chăm chồng".
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={normalizeChamChong}
                  onChange={(e) => setNormalizeChamChong(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 w-4 h-4"
                />
              </label>
            </div>

            {/* Gemini API Key */}
            <div className="space-y-1.5">
              <label className="block font-bold text-slate-800">
                Google Gemini API Key:
              </label>
              <input
                type="password"
                placeholder={hasApiKey ? 'Đã có API Key được cấu hình' : 'Dán GEMINI_API_KEY tại đây...'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
              />
              <p className="text-[11px] text-slate-500">
                {hasApiKey ? (
                  <span className="text-emerald-600 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Hệ thống đã nhận diện Gemini API Key hợp lệ.
                  </span>
                ) : (
                  'Nếu để trống, hệ thống sẽ tự động dùng bộ luật ngữ nghĩa tiếng Việt offline (độ chính xác cao, 0 độ trễ).'
                )}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow"
              >
                Lưu cài đặt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
