import React, { useState, useMemo, useEffect } from 'react';
import { UserProfile, KhoiNode, BanNode, PhongNode } from '../types';
import {
  Building2,
  Plus,
  Edit2,
  Trash2,
  Search,
  FolderTree,
  FileSpreadsheet,
  RotateCcw,
  Save,
  X,
  ChevronRight,
  Layers,
  MapPin,
  Download,
} from 'lucide-react';
import ExcelJS from 'exceljs';
import { DEFAULT_ORGANIZATION_HIERARCHY } from '../data/organizationHierarchy';
import { OrgGoogleSheetSyncModal } from './OrgGoogleSheetSyncModal';

interface OrganizationHierarchyManagerProps {
  currentUser: UserProfile;
  organizationHierarchy?: KhoiNode[];
  onSaveOrganizationHierarchy?: (newHierarchy: KhoiNode[]) => Promise<void>;
}

export const OrganizationHierarchyManager: React.FC<OrganizationHierarchyManagerProps> = ({
  currentUser,
  organizationHierarchy = DEFAULT_ORGANIZATION_HIERARCHY,
  onSaveOrganizationHierarchy,
}) => {
  const [isOrgGoogleSheetModalOpen, setIsOrgGoogleSheetModalOpen] = useState(false);
  const isAdmin = currentUser.role === 'admin';

  const [localHierarchy, setLocalHierarchy] = useState<KhoiNode[]>(organizationHierarchy);
  const [orgSearch, setOrgSearch] = useState('');

  // Miller Columns active selections
  const [selectedTeamId, setSelectedTeamId] = useState<string>(
    organizationHierarchy?.[0]?.id || ''
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    organizationHierarchy?.[0]?.bans?.[0]?.id || ''
  );

  // Inline quick-add for Part (Bộ phận / Phòng) in Column 3
  const [quickPartName, setQuickPartName] = useState('');

  useEffect(() => {
    if (organizationHierarchy && organizationHierarchy.length > 0) {
      setLocalHierarchy(organizationHierarchy);
    }
  }, [organizationHierarchy]);

  const [modalType, setModalType] = useState<
    'add_team' | 'edit_team' | 'add_group' | 'edit_group' | 'add_part' | 'edit_part' | null
  >(null);
  const [targetTeamId, setTargetTeamId] = useState<string>('');
  const [targetGroupId, setTargetGroupId] = useState<string>('');
  const [targetPartId, setTargetPartId] = useState<string>('');
  const [destTeamId, setDestTeamId] = useState<string>('');
  const [destGroupId, setDestGroupId] = useState<string>('');
  const [inputNodeName, setInputNodeName] = useState<string>('');
  const [isSavingOrg, setIsSavingOrg] = useState(false);
  const [isExportingOrg, setIsExportingOrg] = useState(false);

  const orgStats = useMemo(() => {
    const totalTeams = localHierarchy.length;
    let totalGroups = 0;
    let totalParts = 0;
    localHierarchy.forEach((k) => {
      totalGroups += k.bans.length;
      k.bans.forEach((b) => {
        totalParts += b.phongs.length;
      });
    });
    return { totalTeams, totalGroups, totalParts };
  }, [localHierarchy]);

  const filteredHierarchy = useMemo(() => {
    if (!orgSearch.trim()) return localHierarchy;
    const q = orgSearch.toLowerCase().trim();

    return localHierarchy
      .map((k) => {
        const teamMatch = k.name.toLowerCase().includes(q);
        const filteredBans = k.bans
          .map((b) => {
            const banMatch = b.name.toLowerCase().includes(q);
            const filteredPhongs = b.phongs.filter((p) => p.name.toLowerCase().includes(q));
            if (banMatch || filteredPhongs.length > 0) {
              return {
                ...b,
                phongs: banMatch ? b.phongs : filteredPhongs,
              };
            }
            return null;
          })
          .filter(Boolean) as BanNode[];

        if (teamMatch || filteredBans.length > 0) {
          return {
            ...k,
            bans: teamMatch ? k.bans : filteredBans,
          };
        }
        return null;
      })
      .filter(Boolean) as KhoiNode[];
  }, [localHierarchy, orgSearch]);

  // Keep active Team & Group valid when filtering or updating hierarchy
  const activeTeam = useMemo(() => {
    if (filteredHierarchy.length === 0) return null;
    return filteredHierarchy.find((k) => k.id === selectedTeamId) || filteredHierarchy[0];
  }, [filteredHierarchy, selectedTeamId]);

  const activeGroup = useMemo(() => {
    if (!activeTeam || activeTeam.bans.length === 0) return null;
    return activeTeam.bans.find((b) => b.id === selectedGroupId) || activeTeam.bans[0];
  }, [activeTeam, selectedGroupId]);

  useEffect(() => {
    if (activeTeam && activeTeam.id !== selectedTeamId) {
      setSelectedTeamId(activeTeam.id);
    }
  }, [activeTeam, selectedTeamId]);

  useEffect(() => {
    if (activeGroup && activeGroup.id !== selectedGroupId) {
      setSelectedGroupId(activeGroup.id);
    } else if (!activeGroup && selectedGroupId) {
      setSelectedGroupId('');
    }
  }, [activeGroup, selectedGroupId]);

  const saveNewHierarchy = async (newHierarchy: KhoiNode[]) => {
    setLocalHierarchy(newHierarchy);
    if (onSaveOrganizationHierarchy) {
      setIsSavingOrg(true);
      try {
        await onSaveOrganizationHierarchy(newHierarchy);
      } finally {
        setIsSavingOrg(false);
      }
    }
  };

  const openAddTeam = () => {
    setInputNodeName('');
    setModalType('add_team');
  };

  const openEditTeam = (k: KhoiNode) => {
    setTargetTeamId(k.id);
    setInputNodeName(k.name);
    setModalType('edit_team');
  };

  const handleDeleteTeam = (teamId: string, teamName: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa Khối "${teamName}" cùng toàn bộ Ban và Bộ phận bên trong?`)) {
      return;
    }
    const updated = localHierarchy.filter((k) => k.id !== teamId);
    void saveNewHierarchy(updated);
  };

  const openAddGroup = (teamId: string) => {
    setTargetTeamId(teamId);
    setInputNodeName('');
    setModalType('add_group');
  };

  const openEditGroup = (teamId: string, b: BanNode) => {
    setTargetTeamId(teamId);
    setTargetGroupId(b.id);
    setDestTeamId(teamId);
    setDestGroupId(b.id);
    setInputNodeName(b.name);
    setModalType('edit_group');
  };

  const handleDeleteGroup = (teamId: string, groupId: string, groupName: string) => {
    if (!confirm(`Bạn có chắc chắn muốn xóa Ban "${groupName}" cùng các Bộ phận bên trong?`)) return;
    const updated = localHierarchy.map((k) => {
      if (k.id === teamId) {
        return {
          ...k,
          bans: k.bans.filter((b) => b.id !== groupId),
        };
      }
      return k;
    });
    void saveNewHierarchy(updated);
  };

  const openAddPart = (teamId: string, groupId: string) => {
    setTargetTeamId(teamId);
    setTargetGroupId(groupId);
    setInputNodeName('');
    setModalType('add_part');
  };

  const openEditPart = (teamId: string, groupId: string, p: PhongNode) => {
    setTargetTeamId(teamId);
    setTargetGroupId(groupId);
    setTargetPartId(p.id);
    setDestTeamId(teamId);
    setDestGroupId(groupId);
    setInputNodeName(p.name);
    setModalType('edit_part');
  };

  const handleDeletePart = (teamId: string, groupId: string, partId: string, partName: string) => {
    if (!confirm(`Bạn có chắc muốn xóa Bộ phận "${partName}"?`)) return;
    try {
      const updated = localHierarchy.map((k) => {
        if (k.id === teamId) {
          return {
            ...k,
            bans: k.bans.map((b) => {
              if (b.id === groupId) {
                return {
                  ...b,
                  phongs: b.phongs.filter((p) => p.id !== partId),
                };
              }
              return b;
            }),
          };
        }
        return k;
      });
      void saveNewHierarchy(updated);
    } catch (err) {
      alert('Không thể xóa bộ phận: ' + (err as Error).message);
    }
  };

  // Inline quick add Part (Column 3)
  const handleQuickAddPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !activeTeam || !activeGroup) return;
    const trimmed = quickPartName.trim().toUpperCase();
    if (!trimmed) return;

    const exists = activeGroup.phongs.some(
      (p) => p.name.trim().toUpperCase() === trimmed
    );
    if (exists) {
      alert(`Bộ phận "${trimmed}" đã tồn tại trong Ban "${activeGroup.name}".`);
      return;
    }

    const updated = localHierarchy.map((k) => {
      if (k.id === activeTeam.id) {
        return {
          ...k,
          bans: k.bans.map((b) => {
            if (b.id === activeGroup.id) {
              return {
                ...b,
                phongs: [...b.phongs, { id: `part_${Date.now()}`, name: trimmed }],
              };
            }
            return b;
          }),
        };
      }
      return k;
    });

    setQuickPartName('');
    void saveNewHierarchy(updated);
  };

  const handleModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputNodeName.trim().toUpperCase();
    if (!trimmed) {
      alert('Vui lòng nhập tên!');
      return;
    }

    let updated: KhoiNode[] = [...localHierarchy];

    if (modalType === 'add_team') {
      const newTeamId = `team_${Date.now()}`;
      const newTeam: KhoiNode = {
        id: newTeamId,
        name: trimmed,
        bans: [],
      };
      updated.push(newTeam);
      setSelectedTeamId(newTeamId);
      setSelectedGroupId('');
    } else if (modalType === 'edit_team') {
      updated = updated.map((k) => (k.id === targetTeamId ? { ...k, name: trimmed } : k));
    } else if (modalType === 'add_group') {
      const newGroupId = `group_${Date.now()}`;
      updated = updated.map((k) => {
        if (k.id === targetTeamId) {
          const newBan: BanNode = {
            id: newGroupId,
            name: trimmed,
            phongs: [{ id: `part_${Date.now()}_default`, name: trimmed }],
          };
          return {
            ...k,
            bans: [...k.bans, newBan],
          };
        }
        return k;
      });
      setSelectedTeamId(targetTeamId);
      setSelectedGroupId(newGroupId);
    } else if (modalType === 'edit_group') {
      const effectiveDestTeamId = destTeamId || targetTeamId;
      if (effectiveDestTeamId === targetTeamId) {
        // Rename in place
        updated = updated.map((k) => {
          if (k.id === targetTeamId) {
            return {
              ...k,
              bans: k.bans.map((b) => (b.id === targetGroupId ? { ...b, name: trimmed } : b)),
            };
          }
          return k;
        });
      } else {
        // Move Ban (along with all its Phongs) to another Khối
        const sourceTeam = updated.find((k) => k.id === targetTeamId);
        const movingBan = sourceTeam?.bans.find((b) => b.id === targetGroupId);
        const destTeam = updated.find((k) => k.id === effectiveDestTeamId);
        if (!movingBan || !destTeam) return;

        const dupInDest = destTeam.bans.some(
          (b) => b.name.trim().toUpperCase() === trimmed
        );
        if (dupInDest) {
          alert(`Khối "${destTeam.name}" đã có Ban tên "${trimmed}". Vui lòng đổi tên khác hoặc chọn Khối khác.`);
          return;
        }

        const movedBan: BanNode = { ...movingBan, name: trimmed };
        updated = updated.map((k) => {
          if (k.id === targetTeamId) {
            return { ...k, bans: k.bans.filter((b) => b.id !== targetGroupId) };
          }
          if (k.id === effectiveDestTeamId) {
            return { ...k, bans: [...k.bans, movedBan] };
          }
          return k;
        });
        setSelectedTeamId(effectiveDestTeamId);
        setSelectedGroupId(targetGroupId);
      }
    } else if (modalType === 'add_part') {
      updated = updated.map((k) => {
        if (k.id === targetTeamId) {
          return {
            ...k,
            bans: k.bans.map((b) => {
              if (b.id === targetGroupId) {
                return {
                  ...b,
                  phongs: [...b.phongs, { id: `part_${Date.now()}`, name: trimmed }],
                };
              }
              return b;
            }),
          };
        }
        return k;
      });
    } else if (modalType === 'edit_part') {
      const effectiveDestTeamId = destTeamId || targetTeamId;
      const effectiveDestGroupId = destGroupId || targetGroupId;

      if (effectiveDestTeamId === targetTeamId && effectiveDestGroupId === targetGroupId) {
        // Rename in place
        updated = updated.map((k) => {
          if (k.id === targetTeamId) {
            return {
              ...k,
              bans: k.bans.map((b) => {
                if (b.id === targetGroupId) {
                  return {
                    ...b,
                    phongs: b.phongs.map((p) => (p.id === targetPartId ? { ...p, name: trimmed } : p)),
                  };
                }
                return b;
              }),
            };
          }
          return k;
        });
      } else {
        // Move Part to another Khối / Ban
        const destTeam = updated.find((k) => k.id === effectiveDestTeamId);
        const destBan = destTeam?.bans.find((b) => b.id === effectiveDestGroupId);
        if (!destTeam || !destBan) {
          alert('Vui lòng chọn Ban đích hợp lệ.');
          return;
        }

        const dupInDest = destBan.phongs.some(
          (p) => p.name.trim().toUpperCase() === trimmed
        );
        if (dupInDest) {
          alert(`Ban "${destBan.name}" (${destTeam.name}) đã có Bộ phận "${trimmed}". Vui lòng chọn tên hoặc Ban đích khác.`);
          return;
        }

        updated = updated.map((k) => {
          let nextBans = k.bans;
          if (k.id === targetTeamId) {
            nextBans = nextBans.map((b) =>
              b.id === targetGroupId
                ? { ...b, phongs: b.phongs.filter((p) => p.id !== targetPartId) }
                : b
            );
          }
          if (k.id === effectiveDestTeamId) {
            nextBans = nextBans.map((b) =>
              b.id === effectiveDestGroupId
                ? { ...b, phongs: [...b.phongs, { id: targetPartId, name: trimmed }] }
                : b
            );
          }
          return { ...k, bans: nextBans };
        });
        setSelectedTeamId(effectiveDestTeamId);
        setSelectedGroupId(effectiveDestGroupId);
      }
    }

    void saveNewHierarchy(updated);
    setModalType(null);
  };

  const handleExportOrganizationExcel = async () => {
    setIsExportingOrg(true);
    try {
      const source = orgSearch.trim() ? filteredHierarchy : localHierarchy;
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'WELV HR Workspace';
      workbook.created = new Date();

      // Sheet 1: Danh sách chi tiết Khối -> Ban -> Phòng
      const sheet = workbook.addWorksheet('Cơ Cấu Tổ Chức', {
        views: [{ state: 'frozen', ySplit: 3 }],
      });

      const rows: {
        stt: number;
        khoi: string;
        ban: string;
        phong: string;
        khoiId: string;
        banId: string;
        phongId: string;
      }[] = [];

      let stt = 1;
      for (const k of source) {
        if (!k.bans || k.bans.length === 0) {
          rows.push({ stt: stt++, khoi: k.name, ban: '', phong: '', khoiId: k.id, banId: '', phongId: '' });
          continue;
        }
        for (const b of k.bans) {
          if (!b.phongs || b.phongs.length === 0) {
            rows.push({ stt: stt++, khoi: k.name, ban: b.name, phong: '', khoiId: k.id, banId: b.id, phongId: '' });
            continue;
          }
          for (const p of b.phongs) {
            rows.push({
              stt: stt++,
              khoi: k.name,
              ban: b.name,
              phong: p.name,
              khoiId: k.id,
              banId: b.id,
              phongId: p.id,
            });
          }
        }
      }

      sheet.mergeCells('A1:G1');
      const titleCell = sheet.getCell('A1');
      titleCell.value = 'DANH SÁCH CƠ CẤU TỔ CHỨC (KHỐI → BAN → PHÒNG / BỘ PHẬN)';
      titleCell.font = { name: 'Times New Roman', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3C72' } };
      titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
      sheet.getRow(1).height = 28;

      sheet.mergeCells('A2:G2');
      const metaCell = sheet.getCell('A2');
      metaCell.value = `Ngày xuất: ${new Date().toLocaleString('vi-VN')} | Tổng: ${orgStats.totalTeams} Khối · ${orgStats.totalGroups} Ban · ${orgStats.totalParts} Phòng${orgSearch.trim() ? ` (Đang lọc theo "${orgSearch.trim()}")` : ''}`;
      metaCell.font = { name: 'Times New Roman', size: 10, italic: true, color: { argb: 'FF334155' } };
      metaCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
      metaCell.alignment = { vertical: 'middle', horizontal: 'left' };
      sheet.getRow(2).height = 20;

      const headers = ['STT', 'Khối (Team)', 'Ban (Group)', 'Phòng / Bộ phận (Part)', 'Mã Khối', 'Mã Ban', 'Mã Phòng'];
      const headerRow = sheet.getRow(3);
      headerRow.values = headers;
      headerRow.height = 24;
      headerRow.eachCell((cell) => {
        cell.font = { name: 'Times New Roman', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        };
      });

      rows.forEach((r, idx) => {
        const row = sheet.addRow([r.stt, r.khoi, r.ban, r.phong, r.khoiId, r.banId, r.phongId]);
        row.height = 20;
        const bg = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';
        row.eachCell((cell, colNum) => {
          cell.font = { name: 'Times New Roman', size: 10, bold: colNum === 2 };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
          cell.alignment = {
            vertical: 'middle',
            horizontal: colNum === 1 ? 'center' : 'left',
          };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          };
        });
      });

      sheet.columns = [
        { width: 8 },
        { width: 26 },
        { width: 28 },
        { width: 34 },
        { width: 18 },
        { width: 20 },
        { width: 22 },
      ];
      sheet.autoFilter = { from: 'A3', to: 'G3' };

      // Sheet 2: Tổng hợp theo Khối
      const summarySheet = workbook.addWorksheet('Tổng Hợp Theo Khối');
      summarySheet.addRow(['STT', 'Khối (Team)', 'Số lượng Ban (Group)', 'Số lượng Phòng / Bộ phận (Part)']);
      const sHead = summarySheet.getRow(1);
      sHead.height = 24;
      sHead.eachCell((cell) => {
        cell.font = { name: 'Times New Roman', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3C72' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      });

      let sumGroups = 0;
      let sumParts = 0;
      source.forEach((k, i) => {
        const gCount = k.bans.length;
        const pCount = k.bans.reduce((acc, b) => acc + b.phongs.length, 0);
        sumGroups += gCount;
        sumParts += pCount;
        const row = summarySheet.addRow([i + 1, k.name, gCount, pCount]);
        row.eachCell((cell, colNum) => {
          cell.font = { name: 'Times New Roman', size: 10 };
          cell.alignment = { vertical: 'middle', horizontal: colNum === 2 ? 'left' : 'center' };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          };
        });
      });

      const totalRow = summarySheet.addRow(['', 'TỔNG CỘNG', sumGroups, sumParts]);
      totalRow.eachCell((cell, colNum) => {
        cell.font = { name: 'Times New Roman', size: 10, bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } };
        cell.alignment = { vertical: 'middle', horizontal: colNum === 2 ? 'left' : 'center' };
      });
      summarySheet.columns = [{ width: 8 }, { width: 30 }, { width: 22 }, { width: 28 }];

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      a.href = url;
      a.download = `Co_Cau_To_Chuc_WELV_${dateStamp}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsExportingOrg(false);
    }
  };

  const handleResetDefaultHierarchy = () => {
    if (confirm('Khôi phục toàn bộ cơ cấu tổ chức về cấu hình chuẩn ban đầu?')) {
      void saveNewHierarchy(DEFAULT_ORGANIZATION_HIERARCHY);
    }
  };

  return (
    <div className="space-y-3">
      {/* Compact Single-Row Top Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left: Title + Compact Stat Badges */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
            <FolderTree className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight truncate">
              Quản Lý Cơ Cấu Tổ Chức
            </h1>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-bold text-slate-700 shrink-0">
            <span className="text-emerald-700">{orgStats.totalTeams} Khối</span>
            <span className="text-slate-300">·</span>
            <span className="text-blue-700">{orgStats.totalGroups} Ban</span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-800">{orgStats.totalParts} Bộ phận</span>
          </div>
        </div>

        {/* Center: Quick Global Search */}
        <div className="relative flex-1 max-w-md w-full">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={orgSearch}
            onChange={(e) => setOrgSearch(e.target.value)}
            placeholder="Tìm nhanh Khối, Ban, Bộ phận / Điểm bếp..."
            className="w-full text-xs pl-9 pr-8 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50/70 font-medium text-slate-800 outline-none transition"
          />
          {orgSearch && (
            <button
              type="button"
              onClick={() => setOrgSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Xóa tìm kiếm"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right: Export & Admin Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleExportOrganizationExcel()}
            disabled={isExportingOrg}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-blue-700 hover:bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold transition cursor-pointer disabled:opacity-60"
            title="Xuất danh sách Cơ cấu tổ chức (Khối → Ban → Phòng) ra file Excel (.xlsx)"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>{isExportingOrg ? 'Đang xuất...' : 'Xuất Excel'}</span>
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setIsOrgGoogleSheetModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-emerald-800 hover:bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Đồng Bộ Sheets</span>
              </button>

              <button
                type="button"
                onClick={openAddTeam}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-2xs transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm Khối</span>
              </button>

              <button
                type="button"
                onClick={handleResetDefaultHierarchy}
                className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 rounded-xl text-xs font-semibold transition cursor-pointer"
                title="Khôi phục danh mục cơ cấu chuẩn ban đầu"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Unified Miller Columns Container (3 Linked Columns) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
        {/* Breadcrumb & Status Bar */}
        <div className="px-4 py-2 bg-slate-50/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 text-slate-600 min-w-0">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Đang chọn:
            </span>
            {activeTeam ? (
              <>
                <span className="font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md truncate max-w-[200px]">
                  {activeTeam.name}
                </span>
                {activeGroup && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md truncate max-w-[240px]">
                      {activeGroup.name}
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      ({activeGroup.phongs.length} bộ phận)
                    </span>
                  </>
                )}
              </>
            ) : (
              <span className="italic text-slate-400">Không tìm thấy đơn vị phù hợp</span>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            {orgSearch.trim() && (
              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                Đang lọc: {filteredHierarchy.length} Khối khớp
              </span>
            )}
            {isSavingOrg && (
              <span className="text-emerald-700 font-semibold animate-pulse">
                Đang lưu thay đổi...
              </span>
            )}
          </div>
        </div>

        {/* 3 Linked Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 lg:h-[calc(100vh-14rem)] lg:min-h-[460px] lg:max-h-[760px]">
          {/* COLUMN 1: KHỐI (TEAM) */}
          <div className="lg:col-span-3 flex flex-col min-h-[220px] lg:min-h-0 bg-slate-50/40">
            <div className="px-3.5 py-2.5 border-b border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  1. Khối (Team)
                </span>
                <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                  {filteredHierarchy.length}
                </span>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={openAddTeam}
                  className="p-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition cursor-pointer"
                  title="Thêm Khối mới"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredHierarchy.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 italic">
                  Không có Khối nào khớp từ khóa.
                </div>
              ) : (
                filteredHierarchy.map((team) => {
                  const isSelected = activeTeam?.id === team.id;
                  const partCount = team.bans.reduce((acc, b) => acc + b.phongs.length, 0);
                  return (
                    <div
                      key={team.id}
                      onClick={() => {
                        setSelectedTeamId(team.id);
                        setSelectedGroupId(team.bans[0]?.id || '');
                      }}
                      className={`group relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950 shadow-2xs'
                          : 'bg-white border-transparent hover:border-slate-200 hover:bg-white text-slate-700'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-emerald-600" />
                      )}
                      <div className="min-w-0 flex-1 pl-1">
                        <div className={`text-xs truncate ${isSelected ? 'font-bold text-emerald-950' : 'font-semibold text-slate-800'}`}>
                          {team.name}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {team.bans.length} Ban · {partCount} BP
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {isAdmin && (
                          <div className={`flex items-center gap-0.5 transition ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditTeam(team);
                              }}
                              className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-100/70 rounded cursor-pointer"
                              title="Đổi tên Khối"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteTeam(team.id, team.name);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              title="Xóa Khối"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <ChevronRight
                          className={`w-3.5 h-3.5 shrink-0 transition ${
                            isSelected ? 'text-emerald-600 translate-x-0.5' : 'text-slate-300'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* COLUMN 2: BAN (GROUP) */}
          <div className="lg:col-span-3 flex flex-col min-h-[220px] lg:min-h-0 bg-slate-50/20">
            <div className="px-3.5 py-2.5 border-b border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider truncate">
                  2. Ban (Group)
                </span>
                <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0">
                  {activeTeam?.bans.length || 0}
                </span>
              </div>
              {isAdmin && activeTeam && (
                <button
                  type="button"
                  onClick={() => openAddGroup(activeTeam.id)}
                  className="p-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 transition cursor-pointer shrink-0"
                  title={`Thêm Ban mới vào Khối ${activeTeam.name}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {!activeTeam ? (
                <div className="py-10 text-center text-xs text-slate-400 italic">
                  Chọn một Khối bên trái để xem danh sách Ban.
                </div>
              ) : activeTeam.bans.length === 0 ? (
                <div className="py-10 px-4 text-center space-y-2">
                  <p className="text-xs text-slate-400 italic">
                    Khối <strong>{activeTeam.name}</strong> chưa có Ban nào.
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openAddGroup(activeTeam.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm Ban đầu tiên</span>
                    </button>
                  )}
                </div>
              ) : (
                activeTeam.bans.map((group) => {
                  const isSelected = activeGroup?.id === group.id;
                  return (
                    <div
                      key={group.id}
                      onClick={() => setSelectedGroupId(group.id)}
                      className={`group relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-blue-50/90 border-blue-300 text-blue-950 shadow-2xs'
                          : 'bg-white border-transparent hover:border-slate-200 text-slate-700'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-600" />
                      )}
                      <div className="min-w-0 flex-1 pl-1">
                        <div className={`text-xs truncate ${isSelected ? 'font-bold text-blue-950' : 'font-semibold text-slate-800'}`}>
                          {group.name}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {group.phongs.length} Bộ phận / Phòng
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {isAdmin && (
                          <div className={`flex items-center gap-0.5 transition ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditGroup(activeTeam.id, group);
                              }}
                              className="p-1 text-slate-400 hover:text-blue-700 hover:bg-blue-100/70 rounded cursor-pointer"
                              title="Đổi tên Ban"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteGroup(activeTeam.id, group.id, group.name);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                              title="Xóa Ban"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <ChevronRight
                          className={`w-3.5 h-3.5 shrink-0 transition ${
                            isSelected ? 'text-blue-600 translate-x-0.5' : 'text-slate-300'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* COLUMN 3: BỘ PHẬN / PHÒNG (PART) */}
          <div className="lg:col-span-6 flex flex-col min-h-[280px] lg:min-h-0 bg-white">
            <div className="px-4 py-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider truncate">
                  3. Bộ Phận / Phòng (Part)
                </span>
                <span className="px-1.5 py-0.2 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold shrink-0">
                  {activeGroup?.phongs.length || 0}
                </span>
              </div>

              {isAdmin && activeTeam && activeGroup && (
                <form onSubmit={handleQuickAddPart} className="flex items-center gap-1.5 flex-1 max-w-xs justify-end">
                  <input
                    type="text"
                    value={quickPartName}
                    onChange={(e) => setQuickPartName(e.target.value)}
                    placeholder="+ Thêm nhanh bộ phận (Enter)..."
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50/80 text-slate-800 outline-none font-medium"
                  />
                  <button
                    type="submit"
                    disabled={!quickPartName.trim() || isSavingOrg}
                    className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-40 shrink-0"
                    title="Thêm nhanh vào Ban đang chọn"
                  >
                    Thêm
                  </button>
                </form>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3.5">
              {!activeTeam || !activeGroup ? (
                <div className="h-full min-h-[200px] flex items-center justify-center text-xs text-slate-400 italic">
                  Chọn một Ban ở cột giữa để xem và quản lý danh sách Bộ phận / Phòng.
                </div>
              ) : activeGroup.phongs.length === 0 ? (
                <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center space-y-2">
                  <p className="text-xs text-slate-400 italic">
                    Ban <strong>{activeGroup.name}</strong> chưa có Bộ phận / Phòng nào.
                  </p>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => openAddPart(activeTeam.id, activeGroup.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm Bộ phận mới</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeGroup.phongs.map((part, idx) => (
                    <div
                      key={part.id}
                      className="group flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50/70 hover:bg-emerald-50/70 border border-slate-200/80 hover:border-emerald-300 transition"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] font-mono font-bold text-slate-400 w-5 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="text-xs font-semibold text-slate-800 group-hover:text-emerald-950 break-words leading-snug"
                          title={part.name}
                        >
                          {part.name}
                        </span>
                      </div>

                      {isAdmin && (
                        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition">
                          <button
                            type="button"
                            onClick={() => openEditPart(activeTeam.id, activeGroup.id, part)}
                            className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-white rounded cursor-pointer"
                            title="Sửa tên bộ phận"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePart(activeTeam.id, activeGroup.id, part.id, part.name)}
                            className="p-1 text-slate-400 hover:text-rose-600 hover:bg-white rounded cursor-pointer"
                            title="Xóa bộ phận"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Thêm / Sửa Team, Group, Part */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <FolderTree className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-base text-slate-900">
                  {modalType === 'add_team' && 'Thêm Khối (Team) Mới'}
                  {modalType === 'edit_team' && 'Đổi Tên Khối (Team)'}
                  {modalType === 'add_group' && 'Thêm Ban (Group) Mới'}
                  {modalType === 'edit_group' && 'Chỉnh Sửa / Chuyển Khối Cho Ban'}
                  {modalType === 'add_part' && 'Thêm Bộ Phận / Phòng Mới'}
                  {modalType === 'edit_part' && 'Chỉnh Sửa / Điều Chuyển Bộ Phận'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-4">
              {/* Chọn Khối đích khi Sửa / Chuyển Ban hoặc Bộ phận */}
              {(modalType === 'edit_group' || modalType === 'edit_part') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Thuộc Khối (Team) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={destTeamId}
                    onChange={(e) => {
                      const nextTeamId = e.target.value;
                      setDestTeamId(nextTeamId);
                      if (modalType === 'edit_part') {
                        const t = localHierarchy.find((k) => k.id === nextTeamId);
                        setDestGroupId(t?.bans?.[0]?.id || '');
                      }
                    }}
                    className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-emerald-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none font-bold text-emerald-950 bg-emerald-50/40"
                  >
                    {localHierarchy.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name} ({k.bans.length} Ban)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Chọn Ban đích khi Sửa / Chuyển Bộ phận */}
              {modalType === 'edit_part' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Thuộc Ban (Group) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={destGroupId}
                    onChange={(e) => setDestGroupId(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-blue-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none font-bold text-blue-950 bg-blue-50/40"
                    required
                  >
                    {(localHierarchy.find((k) => k.id === destTeamId)?.bans || []).length === 0 ? (
                      <option value="">Khối này chưa có Ban nào</option>
                    ) : (
                      (localHierarchy.find((k) => k.id === destTeamId)?.bans || []).map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.phongs.length} Bộ phận)
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tên Đơn Vị Tổ Chức <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={inputNodeName}
                  onChange={(e) => setInputNodeName(e.target.value)}
                  placeholder="Ví dụ: FS INNOVATION, TRADING, CULINARY..."
                  className="w-full text-xs sm:text-sm px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none font-bold uppercase text-slate-900 bg-slate-50/50"
                  autoFocus={modalType !== 'edit_group' && modalType !== 'edit_part'}
                  required
                />
              </div>

              {/* Banner xem trước điều chuyển */}
              {modalType === 'edit_group' && destTeamId && destTeamId !== targetTeamId && (() => {
                const srcTeam = localHierarchy.find((k) => k.id === targetTeamId);
                const dstTeam = localHierarchy.find((k) => k.id === destTeamId);
                const movingBan = srcTeam?.bans.find((b) => b.id === targetGroupId);
                return (
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 leading-relaxed">
                    Sẽ chuyển Ban <strong>{inputNodeName.trim().toUpperCase() || movingBan?.name}</strong>{' '}
                    (cùng <strong>{movingBan?.phongs.length || 0} bộ phận</strong> bên trong) từ{' '}
                    <strong>{srcTeam?.name}</strong> → <strong className="text-emerald-700">{dstTeam?.name}</strong>.
                  </div>
                );
              })()}

              {modalType === 'edit_part' && (destTeamId !== targetTeamId || destGroupId !== targetGroupId) && (() => {
                const srcTeam = localHierarchy.find((k) => k.id === targetTeamId);
                const srcBan = srcTeam?.bans.find((b) => b.id === targetGroupId);
                const dstTeam = localHierarchy.find((k) => k.id === destTeamId);
                const dstBan = dstTeam?.bans.find((b) => b.id === destGroupId);
                return (
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 leading-relaxed">
                    Sẽ chuyển Bộ phận <strong>{inputNodeName.trim().toUpperCase()}</strong> từ{' '}
                    <strong>{srcTeam?.name} › {srcBan?.name}</strong> →{' '}
                    <strong className="text-emerald-700">{dstTeam?.name} › {dstBan?.name || '—'}</strong>.
                  </div>
                );
              })()}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="px-4 py-2 border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSavingOrg}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSavingOrg ? 'Đang Lưu...' : 'Xác Nhận & Lưu'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kết nối Google Sheets đồng bộ Cơ Cấu Tổ Chức */}
      <OrgGoogleSheetSyncModal
        isOpen={isOrgGoogleSheetModalOpen}
        onClose={() => setIsOrgGoogleSheetModalOpen(false)}
        currentUser={currentUser}
        currentHierarchy={localHierarchy}
        onHierarchyUpdated={async (updatedHierarchy) => {
          await saveNewHierarchy(updatedHierarchy);
        }}
      />
    </div>
  );
};
