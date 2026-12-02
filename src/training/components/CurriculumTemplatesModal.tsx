import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  MapPin,
  Plus,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import {
  WELSTORY_CURRICULUM_TEMPLATES,
  WELSTORY_TRAINING_CATEGORIES,
  getTemplateOjtCount,
  getTemplateTotalHours,
} from '../curriculumTemplates';
import type { TrainingCategory } from '../types';

interface CurriculumTemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessToast: (message: string) => void;
}

export const CurriculumTemplatesModal: React.FC<CurriculumTemplatesModalProps> = ({
  isOpen,
  onClose,
  onSuccessToast,
}) => {
  const { createProgramFromTemplate, seedAllCurriculumTemplates, programs } = useTraining();

  const [selectedCategory, setSelectedCategory] = useState<'ALL' | TrainingCategory>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(WELSTORY_CURRICULUM_TEMPLATES[0].id);

  const today = new Date().toISOString().split('T')[0];
  const defaultEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [cohortLabel, setCohortLabel] = useState('');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(defaultEnd);

  const filteredTemplates = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return WELSTORY_CURRICULUM_TEMPLATES.filter((t) => {
      const matchCat = selectedCategory === 'ALL' || t.category === selectedCategory;
      const matchSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.modules.some(
          (m) => m.title.toLowerCase().includes(q) || m.owner.toLowerCase().includes(q)
        );
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchTerm]);

  const activeTemplate =
    filteredTemplates.find((t) => t.id === selectedTemplateId) ||
    filteredTemplates[0] ||
    WELSTORY_CURRICULUM_TEMPLATES[0];

  const categoryBadgeMap = useMemo(() => {
    const map: Record<string, string> = {};
    WELSTORY_TRAINING_CATEGORIES.forEach((c) => {
      map[c.id] = c.badgeClass;
    });
    return map;
  }, []);

  if (!isOpen) return null;

  const totalAllModules = WELSTORY_CURRICULUM_TEMPLATES.reduce((s, t) => s + t.modules.length, 0);

  const handleCreateSingle = () => {
    const created = createProgramFromTemplate(activeTemplate.id, {
      cohortLabel: cohortLabel.trim() || undefined,
      startDate,
      endDate,
      status: 'Planned',
    });
    if (created) {
      onSuccessToast(
        `Đã khởi tạo "${created.title}" (${created.code}) kèm ${activeTemplate.modules.length} nội dung đào tạo.`
      );
      setCohortLabel('');
      onClose();
    }
  };

  const handleSeedAll = () => {
    const res = seedAllCurriculumTemplates();
    if (res.programsAdded === 0) {
      onSuccessToast('Toàn bộ 9 khung chương trình chuẩn Welstory đã có trong hệ thống.');
    } else {
      onSuccessToast(
        `Đã nạp ${res.programsAdded} chương trình, ${res.modulesAdded} nội dung và ${res.trainersAdded} đơn vị phụ trách từ khung chuẩn Welstory.`
      );
    }
    onClose();
  };

  const existingCodes = new Set(programs.map((p) => p.code.toUpperCase()));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-5">
      <div className="bg-white w-full max-w-6xl max-h-[92vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Thư viện Khung Chương Trình Chuẩn — Samsung Welstory Vietnam
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                4 hạng mục · {WELSTORY_CURRICULUM_TEMPLATES.length} chương trình chuẩn · {totalAllModules} nội dung đào tạo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSeedAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Nạp toàn bộ 9 khung chuẩn</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Category filter bar + search */}
        <div className="px-5 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                selectedCategory === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Tất cả ({WELSTORY_CURRICULUM_TEMPLATES.length})
            </button>
            {WELSTORY_TRAINING_CATEGORIES.map((cat) => {
              const count = WELSTORY_CURRICULUM_TEMPLATES.filter((t) => t.category === cat.id).length;
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm chương trình, nội dung, bộ phận..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Main 2-pane content */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left list: 9 templates */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 overflow-y-auto p-3 space-y-2 bg-slate-50/50">
            {filteredTemplates.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-500">
                Không tìm thấy khung chương trình phù hợp.
              </div>
            ) : (
              filteredTemplates.map((tpl) => {
                const isSelected = activeTemplate.id === tpl.id;
                const totalHours = getTemplateTotalHours(tpl);
                const ojtCount = getTemplateOjtCount(tpl);
                const alreadyExists = existingCodes.has(tpl.code.toUpperCase());
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(tpl.id)}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                      isSelected
                        ? 'bg-white border-blue-500 ring-2 ring-blue-500/15 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                          categoryBadgeMap[tpl.category] || 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {tpl.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {alreadyExists && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3 h-3" />
                            Đã nạp
                          </span>
                        )}
                        <span className="text-[11px] font-mono font-semibold text-slate-500">{tpl.code}</span>
                      </div>
                    </div>
                    <div className="text-xs font-bold text-slate-900 leading-snug">{tpl.title}</div>
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3 h-3 text-slate-400" />
                        {tpl.modules.length} nội dung
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {totalHours} giờ{ojtCount > 0 ? ' + OJT' : ''}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right detail pane */}
          <div className="lg:col-span-8 flex flex-col min-h-0 overflow-hidden bg-white">
            {/* Selected Template Summary */}
            <div className="p-4 border-b border-slate-200 bg-slate-50/40">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                        categoryBadgeMap[activeTemplate.category] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {activeTemplate.category}
                    </span>
                    <span className="text-xs font-mono font-bold text-slate-600">{activeTemplate.code}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1">{activeTemplate.title}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{activeTemplate.description}</p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-center">
                    <div className="text-[10px] text-slate-500">Nội dung</div>
                    <div className="font-bold text-slate-900">{activeTemplate.modules.length}</div>
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-center">
                    <div className="text-[10px] text-slate-500">Tổng giờ</div>
                    <div className="font-bold text-blue-700">{getTemplateTotalHours(activeTemplate)}h</div>
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                  Đối tượng: <strong className="text-slate-800">{activeTemplate.targetAudience}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  Địa điểm: <strong className="text-slate-800">{activeTemplate.location}</strong>
                </span>
              </div>
            </div>

            {/* Modules Table */}
            <div className="flex-1 overflow-y-auto p-4">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase bg-slate-50">
                    <th className="py-2 px-2.5 w-10">#</th>
                    <th className="py-2 px-2.5">Nội dung đào tạo</th>
                    <th className="py-2 px-2.5 w-28 text-center">Thời lượng</th>
                    <th className="py-2 px-2.5 w-40">Phụ trách đào tạo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {activeTemplate.modules.map((mod) => (
                    <tr key={mod.code} className="hover:bg-slate-50/70 align-top">
                      <td className="py-2 px-2.5 font-mono text-[11px] text-slate-400">{mod.orderIndex}</td>
                      <td className="py-2 px-2.5">
                        <div className="font-semibold text-slate-800 flex items-center gap-1.5 flex-wrap">
                          <span>{mod.title}</span>
                          {mod.trainingType === 'OJT' && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                              OJT
                            </span>
                          )}
                        </div>
                        {mod.content && (
                          <div className="text-[11px] text-slate-500 whitespace-pre-line mt-1 leading-relaxed">
                            {mod.content}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-2.5 text-center whitespace-nowrap">
                        {mod.durationHours !== null ? (
                          <span className="font-semibold text-slate-800">{mod.durationHours} giờ</span>
                        ) : (
                          <span className="text-[11px] italic text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                            {mod.trainingType === 'OJT' ? 'Theo địa điểm' : 'Linh hoạt'}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                          {mod.owner}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer: Instantiate cohort */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/70">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Tên đợt đào tạo (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={cohortLabel}
                    onChange={(e) => setCohortLabel(e.target.value)}
                    placeholder="VD: Đợt 1/2026 (để trống giữ tên chuẩn)"
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    <Calendar className="w-3 h-3 inline mr-1" />
                    Ngày bắt đầu
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Ngày kết thúc
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleCreateSingle}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Khởi tạo</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
