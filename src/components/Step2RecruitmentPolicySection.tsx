import React, { useMemo, useState } from 'react';
import { DateInputDDMMYYYY } from './DateInputDDMMYYYY';
import {
  Award,
  CheckCircle2,
  Edit3,
  Gift,
  Home,
  Info,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  EmployeeRecruitmentPolicies,
  KhoiNode,
  RecruitmentPolicyItem,
  ReferralPolicyInput,
  RehirePolicyInput,
} from '../types';
import {
  evaluateReferralEligibility,
  evaluateRehireEligibility,
  getActivePoliciesByCategory,
  matchBestEffectivePolicy,
} from '../utils/recruitmentPolicyMatcher';

interface Step2RecruitmentPolicySectionProps {
  employeeId: string;
  employeeName: string;
  chucVu?: string;
  congViec?: string;
  phong?: string;
  ban?: string;
  khoi?: string;
  value?: EmployeeRecruitmentPolicies;
  policies: RecruitmentPolicyItem[];
  organizationHierarchy: KhoiNode[];
  onChange: (next: EmployeeRecruitmentPolicies) => void;
}

const EMPTY_POLICIES: EmployeeRecruitmentPolicies = {
  thuongGioiThieu: false,
  nguoiCuQuayLai: false,
  hoTroNhaTro: false,
};

export const Step2RecruitmentPolicySection: React.FC<Step2RecruitmentPolicySectionProps> = ({
  employeeId,
  employeeName,
  chucVu,
  congViec,
  phong,
  ban,
  khoi,
  value,
  policies,
  organizationHierarchy,
  onChange,
}) => {
  const current: EmployeeRecruitmentPolicies = value || EMPTY_POLICIES;

  const [referralModalOpen, setReferralModalOpen] = useState(false);
  const [rehireModalOpen, setRehireModalOpen] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];

  const activeReferralPolicies = useMemo(
    () => getActivePoliciesByCategory(policies, 'thuong_gioi_thieu'),
    [policies]
  );
  const activeRehirePolicies = useMemo(
    () => getActivePoliciesByCategory(policies, 'nguoi_cu_quay_lai'),
    [policies]
  );
  const activeHousingPolicies = useMemo(
    () => getActivePoliciesByCategory(policies, 'ho_tro_nha_tro'),
    [policies]
  );

  const matchCtx = useMemo(
    () => ({ chucVu, congViec, phong, ban, khoi }),
    [chucVu, congViec, phong, ban, khoi]
  );

  const suggestedReferralPolicy = useMemo(
    () =>
      matchBestEffectivePolicy(
        policies,
        'thuong_gioi_thieu',
        matchCtx,
        current.referralInfo?.chinhSachId
      ),
    [policies, matchCtx, current.referralInfo?.chinhSachId]
  );

  const suggestedRehirePolicy = useMemo(
    () =>
      matchBestEffectivePolicy(
        policies,
        'nguoi_cu_quay_lai',
        matchCtx,
        current.rehireInfo?.chinhSachId
      ),
    [policies, matchCtx, current.rehireInfo?.chinhSachId]
  );

  const suggestedHousingPolicy = useMemo(
    () =>
      matchBestEffectivePolicy(
        policies,
        'ho_tro_nha_tro',
        matchCtx,
        current.housingPolicyId
      ),
    [policies, matchCtx, current.housingPolicyId]
  );

  const allPhongs = useMemo(() => {
    const set = new Set<string>();
    for (const k of organizationHierarchy || []) {
      for (const b of k.bans || []) {
        for (const p of b.phongs || []) {
          if (p.name) set.add(p.name);
        }
      }
    }
    return Array.from(set);
  }, [organizationHierarchy]);

  // Draft state for Referral Modal
  const [referralDraft, setReferralDraft] = useState<ReferralPolicyInput>({
    maNVNguoiGioiThieu: '',
    tenNguoiGioiThieu: '',
    phongNguoiGioiThieu: '',
    ngayGioiThieu: today,
    chinhSachId: undefined,
  });

  // Draft state for Rehire Modal
  const [rehireDraft, setRehireDraft] = useState<RehirePolicyInput>({
    maNVCu: '',
    bepDaLamViec: '',
    ngayNghiViec: '',
    chinhSachId: undefined,
  });

  const openReferralModal = () => {
    setModalError(null);
    setReferralDraft({
      maNVNguoiGioiThieu: current.referralInfo?.maNVNguoiGioiThieu || '',
      tenNguoiGioiThieu: current.referralInfo?.tenNguoiGioiThieu || '',
      phongNguoiGioiThieu: current.referralInfo?.phongNguoiGioiThieu || phong || '',
      ngayGioiThieu: current.referralInfo?.ngayGioiThieu || today,
      chinhSachId: current.referralInfo?.chinhSachId || suggestedReferralPolicy?.id,
    });
    setReferralModalOpen(true);
  };

  const openRehireModal = () => {
    setModalError(null);
    setRehireDraft({
      maNVCu: current.rehireInfo?.maNVCu || '',
      bepDaLamViec: current.rehireInfo?.bepDaLamViec || '',
      ngayNghiViec: current.rehireInfo?.ngayNghiViec || '',
      chinhSachId: current.rehireInfo?.chinhSachId || suggestedRehirePolicy?.id,
    });
    setRehireModalOpen(true);
  };

  const handleToggleReferral = (checked: boolean) => {
    if (checked) {
      openReferralModal();
    } else {
      onChange({
        ...current,
        thuongGioiThieu: false,
        referralInfo: undefined,
      });
    }
  };

  const handleToggleRehire = (checked: boolean) => {
    if (checked) {
      openRehireModal();
    } else {
      onChange({
        ...current,
        nguoiCuQuayLai: false,
        rehireInfo: undefined,
      });
    }
  };

  const handleToggleHousing = (checked: boolean) => {
    onChange({
      ...current,
      hoTroNhaTro: checked,
      housingPolicyId: checked ? current.housingPolicyId || suggestedHousingPolicy?.id : undefined,
    });
  };

  const handleSaveReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!referralDraft.maNVNguoiGioiThieu.trim()) {
      setModalError('Vui lòng nhập Mã nhân sự người giới thiệu.');
      return;
    }
    if (!referralDraft.tenNguoiGioiThieu.trim()) {
      setModalError('Vui lòng nhập Họ tên người giới thiệu.');
      return;
    }
    if (!referralDraft.phongNguoiGioiThieu.trim()) {
      setModalError('Vui lòng nhập Phòng của người giới thiệu.');
      return;
    }
    if (!referralDraft.ngayGioiThieu) {
      setModalError('Vui lòng chọn Ngày giới thiệu.');
      return;
    }

    onChange({
      ...current,
      thuongGioiThieu: true,
      referralInfo: {
        maNVNguoiGioiThieu: referralDraft.maNVNguoiGioiThieu.trim(),
        tenNguoiGioiThieu: referralDraft.tenNguoiGioiThieu.trim(),
        phongNguoiGioiThieu: referralDraft.phongNguoiGioiThieu.trim(),
        ngayGioiThieu: referralDraft.ngayGioiThieu,
        chinhSachId: referralDraft.chinhSachId || suggestedReferralPolicy?.id,
      },
      // Ràng buộc loại trừ: đã hưởng thưởng giới thiệu thì không được hưởng thưởng người cũ quay lại
      nguoiCuQuayLai: false,
      rehireInfo: undefined,
    });
    setReferralModalOpen(false);
  };

  const handleSaveRehire = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rehireDraft.maNVCu.trim()) {
      setModalError('Vui lòng nhập Mã ID nhân viên cũ.');
      return;
    }
    if (!rehireDraft.bepDaLamViec.trim()) {
      setModalError('Vui lòng nhập Bếp đã làm việc trước đây.');
      return;
    }
    if (!rehireDraft.ngayNghiViec) {
      setModalError('Vui lòng chọn Ngày nghỉ việc trước đây.');
      return;
    }

    onChange({
      ...current,
      nguoiCuQuayLai: true,
      rehireInfo: {
        maNVCu: rehireDraft.maNVCu.trim(),
        bepDaLamViec: rehireDraft.bepDaLamViec.trim(),
        ngayNghiViec: rehireDraft.ngayNghiViec,
        chinhSachId: rehireDraft.chinhSachId || suggestedRehirePolicy?.id,
      },
      // Ràng buộc loại trừ: đã hưởng thưởng người cũ quay lại thì không hưởng thưởng giới thiệu
      thuongGioiThieu: false,
      referralInfo: undefined,
    });
    setRehireModalOpen(false);
  };

  const phongListId = `policy-phong-list-${employeeId}`;

  return (
    <div className="lg:col-span-12 bg-amber-50/40 p-3.5 rounded-xl border border-amber-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/70 pb-1.5">
        <div className="flex items-center gap-1.5 text-amber-950 font-bold">
          <Gift className="w-3.5 h-3.5 text-amber-700" />
          <span className="uppercase text-[11px] tracking-wider">
            4. Nhân Viên Thuộc Đối Tượng Chính Sách Tuyển Dụng
          </span>
        </div>
        <span className="text-[10px] text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-full font-semibold">
          Tự động chuyển sang Chính sách &amp; Phúc lợi khi lưu hồ sơ
        </span>
      </div>

      {/* 3 Checkboxes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
        {/* 1. Thưởng người được giới thiệu */}
        <div
          className={`rounded-xl border p-3 transition ${
            current.thuongGioiThieu
              ? 'bg-amber-50 border-amber-400 shadow-2xs'
              : current.nguoiCuQuayLai
              ? 'bg-slate-100/80 border-slate-200 opacity-60'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <label
            className={`flex items-start gap-2.5 ${
              current.nguoiCuQuayLai ? 'cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <input
              type="checkbox"
              checked={current.thuongGioiThieu}
              disabled={current.nguoiCuQuayLai}
              onChange={(e) => handleToggleReferral(e.target.checked)}
              className="mt-0.5 rounded text-amber-600 focus:ring-amber-500"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Thưởng người được giới thiệu</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {current.nguoiCuQuayLai
                  ? 'Không áp dụng cùng lúc với Người cũ quay lại'
                  : '1 NV mới chỉ có 1 người giới thiệu (1 NGT được giới thiệu nhiều NV)'}
              </p>
            </div>
          </label>

          {current.thuongGioiThieu && current.referralInfo && (
            <div className="mt-2.5 pt-2 border-t border-amber-200/80 text-[11px] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-amber-900 truncate">
                  NGT: {current.referralInfo.tenNguoiGioiThieu} ({current.referralInfo.maNVNguoiGioiThieu})
                </span>
                <button
                  type="button"
                  onClick={openReferralModal}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:underline cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3 h-3" /> Sửa
                </button>
              </div>
              <div className="text-slate-600">
                Phòng: <strong>{current.referralInfo.phongNguoiGioiThieu}</strong> • Ngày GT:{' '}
                <strong>{current.referralInfo.ngayGioiThieu}</strong>
              </div>
              {suggestedReferralPolicy && (
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-amber-700 shrink-0" />
                  <span className="truncate">
                    {suggestedReferralPolicy.maChinhSach}: {suggestedReferralPolicy.tenChinhSach}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 2. Thưởng người cũ quay lại */}
        <div
          className={`rounded-xl border p-3 transition ${
            current.nguoiCuQuayLai
              ? 'bg-indigo-50 border-indigo-400 shadow-2xs'
              : current.thuongGioiThieu
              ? 'bg-slate-100/80 border-slate-200 opacity-60'
              : 'bg-white border-slate-200 hover:border-indigo-300'
          }`}
        >
          <label
            className={`flex items-start gap-2.5 ${
              current.thuongGioiThieu ? 'cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <input
              type="checkbox"
              checked={current.nguoiCuQuayLai}
              disabled={current.thuongGioiThieu}
              onChange={(e) => handleToggleRehire(e.target.checked)}
              className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <RotateCcw className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Thưởng người cũ quay lại</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {current.thuongGioiThieu
                  ? 'Không áp dụng cùng lúc với Thưởng giới thiệu'
                  : 'Nhập Mã ID cũ, Bếp đã làm việc và Ngày nghỉ việc'}
              </p>
            </div>
          </label>

          {current.nguoiCuQuayLai && current.rehireInfo && (
            <div className="mt-2.5 pt-2 border-t border-indigo-200/80 text-[11px] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-indigo-900 truncate">
                  Mã ID cũ: {current.rehireInfo.maNVCu}
                </span>
                <button
                  type="button"
                  onClick={openRehireModal}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 hover:underline cursor-pointer shrink-0"
                >
                  <Edit3 className="w-3 h-3" /> Sửa
                </button>
              </div>
              <div className="text-slate-600">
                Bếp cũ: <strong>{current.rehireInfo.bepDaLamViec}</strong> • Nghỉ việc:{' '}
                <strong>{current.rehireInfo.ngayNghiViec}</strong>
              </div>
              {suggestedRehirePolicy && (
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 text-[10px] font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-indigo-700 shrink-0" />
                  <span className="truncate">
                    {suggestedRehirePolicy.maChinhSach}: {suggestedRehirePolicy.tenChinhSach}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Hỗ trợ nhà trọ */}
        <div
          className={`rounded-xl border p-3 transition ${
            current.hoTroNhaTro
              ? 'bg-teal-50 border-teal-400 shadow-2xs'
              : 'bg-white border-slate-200 hover:border-teal-300'
          }`}
        >
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={current.hoTroNhaTro}
              onChange={(e) => handleToggleHousing(e.target.checked)}
              className="mt-0.5 rounded text-teal-600 focus:ring-teal-500"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <Home className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span>Hỗ trợ nhà trọ</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Có thể chọn độc lập hoặc kết hợp với chính sách khác
              </p>
            </div>
          </label>

          {current.hoTroNhaTro && (
            <div className="mt-2.5 pt-2 border-t border-teal-200/80 text-[11px] space-y-1.5">
              {activeHousingPolicies.length > 1 ? (
                <select
                  value={current.housingPolicyId || suggestedHousingPolicy?.id || ''}
                  onChange={(e) =>
                    onChange({ ...current, housingPolicyId: e.target.value || undefined })
                  }
                  className="w-full text-[11px] px-2 py-1 border border-teal-300 rounded-lg bg-white font-semibold text-teal-900"
                >
                  {activeHousingPolicies.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.maChinhSach} — {p.tenChinhSach}
                    </option>
                  ))}
                </select>
              ) : suggestedHousingPolicy ? (
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-teal-100 text-teal-900 text-[10px] font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-teal-700 shrink-0" />
                  <span className="truncate">
                    {suggestedHousingPolicy.maChinhSach}: {suggestedHousingPolicy.tenChinhSach}
                  </span>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <datalist id={phongListId}>
        {allPhongs.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>

      {/* MODAL 1: THÔNG TIN NGƯỜI GIỚI THIỆU */}
      {referralModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="px-5 py-3.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                <div>
                  <h4 className="text-sm font-bold">Thông Tin Người Giới Thiệu</h4>
                  <p className="text-[11px] text-amber-100">
                    Ứng viên mới: <strong>{employeeName || 'Chưa nhập tên'}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReferralModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReferral} className="p-5 space-y-3.5 text-xs">
              {modalError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {modalError}
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Mỗi nhân viên mới chỉ có <strong>01 người giới thiệu</strong> (không hưởng đồng thời Thưởng người cũ quay lại). Một người có thể giới thiệu nhiều nhân viên mới.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Mã nhân sự người giới thiệu <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={referralDraft.maNVNguoiGioiThieu}
                    onChange={(e) =>
                      setReferralDraft({ ...referralDraft, maNVNguoiGioiThieu: e.target.value })
                    }
                    placeholder="VD: 2006013886"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Họ tên người giới thiệu <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={referralDraft.tenNguoiGioiThieu}
                    onChange={(e) =>
                      setReferralDraft({ ...referralDraft, tenNguoiGioiThieu: e.target.value })
                    }
                    placeholder="Nhập họ và tên..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Phòng <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    list={phongListId}
                    value={referralDraft.phongNguoiGioiThieu}
                    onChange={(e) =>
                      setReferralDraft({ ...referralDraft, phongNguoiGioiThieu: e.target.value })
                    }
                    placeholder="Chọn hoặc nhập tên Phòng / Bếp..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Ngày giới thiệu <span className="text-rose-500">*</span>
                  </label>
                  <DateInputDDMMYYYY
                    value={referralDraft.ngayGioiThieu}
                    onChange={(val) =>
                      setReferralDraft({ ...referralDraft, ngayGioiThieu: val })
                    }
                    className="px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 font-medium font-mono"
                  />
                </div>
              </div>

              {activeReferralPolicies.length > 0 && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Chính sách đang hiệu lực áp dụng (tự gợi ý theo Phòng / Công việc / Chức vụ)
                  </label>
                  <select
                    value={referralDraft.chinhSachId || suggestedReferralPolicy?.id || ''}
                    onChange={(e) =>
                      setReferralDraft({ ...referralDraft, chinhSachId: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-amber-300 rounded-xl bg-amber-50/50 font-semibold text-amber-950"
                  >
                    {activeReferralPolicies.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.maChinhSach}] {p.tenChinhSach} — {p.chinhSachHoTro}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(() => {
                const selectedPol = activeReferralPolicies.find(
                  (p) => p.id === (referralDraft.chinhSachId || suggestedReferralPolicy?.id)
                );
                const elig = evaluateReferralEligibility({
                  phongNguoiGioiThieu: referralDraft.phongNguoiGioiThieu,
                  congViec,
                  chucVu,
                  policy: selectedPol,
                });
                return (
                  <div className="space-y-2">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-[11px] text-emerald-900">
                      <strong>Quyền lợi chuẩn 2026:</strong> Mỗi bên (Người giới thiệu &amp; NVM) nhận{' '}
                      <strong>500,000đ</strong> sau 30 ngày + <strong>500,000đ</strong> sau 60 ngày (Tổng{' '}
                      <strong>1,000,000đ/người</strong> • <strong>2,000,000đ/cặp</strong>), chuyển khoản kỳ lương hàng tháng.
                    </div>
                    {!elig.eligible && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-800 space-y-0.5">
                        {elig.warnings.map((w, i) => (
                          <div key={i}>⚠ {w}</div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setReferralModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  Xác nhận Người giới thiệu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: THÔNG TIN NGƯỜI CŨ QUAY LẠI */}
      {rehireModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="px-5 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RotateCcw className="w-5 h-5" />
                <div>
                  <h4 className="text-sm font-bold">Thông Tin Người Cũ Quay Lại</h4>
                  <p className="text-[11px] text-indigo-100">
                    Nhân viên: <strong>{employeeName || 'Chưa nhập tên'}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRehireModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRehire} className="p-5 space-y-3.5 text-xs">
              {modalError && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {modalError}
                </div>
              )}

              <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] text-indigo-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
                <span>
                  Nhân viên thuộc diện <strong>Thưởng người cũ quay lại</strong> sẽ không áp dụng đồng thời chính sách Thưởng giới thiệu.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Mã ID nhân viên cũ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={rehireDraft.maNVCu}
                    onChange={(e) => setRehireDraft({ ...rehireDraft, maNVCu: e.target.value })}
                    placeholder="VD: 1905082730"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Ngày nghỉ việc <span className="text-rose-500">*</span>
                  </label>
                  <DateInputDDMMYYYY
                    value={rehireDraft.ngayNghiViec}
                    onChange={(val) =>
                      setRehireDraft({ ...rehireDraft, ngayNghiViec: val })
                    }
                    className="px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 font-medium font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Bếp đã làm việc <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    list={phongListId}
                    value={rehireDraft.bepDaLamViec}
                    onChange={(e) =>
                      setRehireDraft({ ...rehireDraft, bepDaLamViec: e.target.value })
                    }
                    placeholder="Chọn hoặc nhập tên Bếp / Địa điểm đã làm việc..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 font-medium"
                  />
                </div>
              </div>

              {(() => {
                const selectedPol = activeRehirePolicies.find(
                  (p) => p.id === (rehireDraft.chinhSachId || suggestedRehirePolicy?.id)
                );
                const elig = evaluateRehireEligibility({
                  congViec,
                  chucVu,
                  policy: selectedPol,
                });
                return (
                  <div className="space-y-2">
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-[11px] text-indigo-950">
                      <strong>Quyền lợi chuẩn 2026 (Khối trực tiếp — Coffee Shop / Mini mart / Canteen):</strong>{' '}
                      Tổng <strong>2,000,000đ</strong> chia 4 giai đoạn: <strong>30 ngày (500k)</strong> •{' '}
                      <strong>60 ngày (500k)</strong> • <strong>90 ngày (500k)</strong> •{' '}
                      <strong>120 ngày (500k)</strong>. Không áp dụng kèm Thưởng giới thiệu.
                    </div>
                    {!elig.eligible && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-800 space-y-0.5">
                        {elig.warnings.map((w, i) => (
                          <div key={i}>⚠ {w}</div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {activeRehirePolicies.length > 0 && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Chính sách đang hiệu lực áp dụng
                  </label>
                  <select
                    value={rehireDraft.chinhSachId || suggestedRehirePolicy?.id || ''}
                    onChange={(e) =>
                      setRehireDraft({ ...rehireDraft, chinhSachId: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-indigo-300 rounded-xl bg-indigo-50/50 font-semibold text-indigo-950"
                  >
                    {activeRehirePolicies.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.maChinhSach}] {p.tenChinhSach} — {p.chinhSachHoTro}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRehireModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  Xác nhận Người cũ quay lại
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
