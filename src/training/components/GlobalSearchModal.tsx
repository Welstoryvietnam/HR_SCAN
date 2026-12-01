import React, { useState, useEffect } from 'react';
import {
  Search,
  X,
  GraduationCap,
  Layers,
  Users,
  UserCheck,
  Calendar,
  Award,
  ArrowRight
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { NavTab } from '../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  setActiveTab?: (tab: NavTab) => void;
  onNavigate?: (tab: NavTab, entityId?: string) => void;
  onSelectEntity?: (type: string, id: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  setActiveTab,
  onNavigate,
  onSelectEntity
}) => {
  const { programs, modules, employees, trainers, sessions } = useTraining();
  const [searchTerm, setSearchTerm] = useState('');

  const navigateTo = (tab: NavTab, entityId?: string) => {
    if (onNavigate) {
      onNavigate(tab, entityId);
    } else if (setActiveTab) {
      setActiveTab(tab);
      if (onSelectEntity && entityId) {
        onSelectEntity(tab, entityId);
      }
    }
    onClose();
  };

  // Handle ESC key and Ctrl+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        // toggle will be handled by parent if closed
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const query = searchTerm.trim().toLowerCase();

  const matchedPrograms = programs.filter(
    p => p.title.toLowerCase().includes(query) || p.code.toLowerCase().includes(query) || p.type.toLowerCase().includes(query)
  );

  const matchedModules = modules.filter(
    m => m.title.toLowerCase().includes(query) || m.code.toLowerCase().includes(query) || m.objective.toLowerCase().includes(query)
  );

  const matchedEmployees = employees.filter(
    e => e.name.toLowerCase().includes(query) || e.code.toLowerCase().includes(query) || e.department.toLowerCase().includes(query) || e.position.toLowerCase().includes(query)
  );

  const matchedTrainers = trainers.filter(
    t => t.name.toLowerCase().includes(query) || t.specialty.toLowerCase().includes(query) || t.organization.toLowerCase().includes(query)
  );

  const matchedSessions = sessions.filter(
    s => s.title.toLowerCase().includes(query) || s.location.toLowerCase().includes(query) || s.date.includes(query)
  );

  const hasResults =
    matchedPrograms.length > 0 ||
    matchedModules.length > 0 ||
    matchedEmployees.length > 0 ||
    matchedTrainers.length > 0 ||
    matchedSessions.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div
        id="global-search-dialog"
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[80vh]"
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-100 bg-white">
          <Search className="h-5 w-5 text-slate-400 mr-3" />
          <input
            id="global-search-input"
            type="text"
            placeholder="Tìm kiếm chương trình, module, nhân sự, giảng viên, lịch học..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            autoFocus
            className="flex-1 bg-transparent text-slate-800 placeholder-slate-400 focus:outline-hidden text-base"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 mr-2"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="px-2 py-1 text-xs font-semibold text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-md"
          >
            ESC
          </button>
        </div>

        {/* Results Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {!searchTerm && (
            <div className="text-center py-10">
              <Search className="h-10 w-10 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-medium text-slate-600">Nhập từ khóa để tra cứu toàn hệ thống</p>
              <p className="text-xs text-slate-400 mt-1">Hỗ trợ tìm kiếm theo tên, mã số, phòng ban, chuyên môn...</p>
            </div>
          )}

          {searchTerm && !hasResults && (
            <div className="text-center py-10">
              <p className="text-sm font-medium text-slate-600">Không tìm thấy kết quả phù hợp với "{searchTerm}"</p>
              <p className="text-xs text-slate-400 mt-1">Vui lòng thử lại với từ khóa khác</p>
            </div>
          )}

          {/* Programs */}
          {matchedPrograms.length > 0 && (
            <div>
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <GraduationCap className="h-3.5 w-3.5 text-blue-600" />
                <span>Chương trình đào tạo ({matchedPrograms.length})</span>
              </div>
              <div className="space-y-1">
                {matchedPrograms.slice(0, 4).map(p => (
                  <button
                    key={p.id}
                    onClick={() => navigateTo('programs', p.id)}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-blue-50/70 border border-transparent hover:border-blue-100 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                          {p.code}
                        </span>
                        <span className="text-sm font-semibold text-slate-800 group-hover:text-blue-700">
                          {p.title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{p.description}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-blue-600 transition-transform group-hover:translate-x-1" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Modules */}
          {matchedModules.length > 0 && (
            <div>
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                <span>Module Đào Tạo ({matchedModules.length})</span>
              </div>
              <div className="space-y-1">
                {matchedModules.slice(0, 4).map(m => (
                  <button
                    key={m.id}
                    onClick={() => navigateTo('modules', m.id)}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-indigo-50/70 border border-transparent hover:border-indigo-100 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                          {m.code}
                        </span>
                        <span className="text-sm font-semibold text-slate-800 group-hover:text-indigo-700">
                          {m.title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{m.objective}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-600 transition-transform group-hover:translate-x-1" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Employees / Trainees */}
          {matchedEmployees.length > 0 && (
            <div>
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <Users className="h-3.5 w-3.5 text-amber-600" />
                <span>Học viên & Nhân sự ({matchedEmployees.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchedEmployees.slice(0, 6).map(e => (
                  <button
                    key={e.id}
                    onClick={() => navigateTo('trainees', e.id)}
                    className="text-left p-2.5 rounded-xl hover:bg-amber-50/70 border border-slate-100 hover:border-amber-200 transition-all flex items-center space-x-3 group"
                  >
                    <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 font-bold flex items-center justify-center text-xs shrink-0">
                      {e.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate group-hover:text-amber-700">{e.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{e.position} • {e.department}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Trainers */}
          {matchedTrainers.length > 0 && (
            <div>
              <div className="flex items-center space-x-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>Giảng viên ({matchedTrainers.length})</span>
              </div>
              <div className="space-y-1">
                {matchedTrainers.map(t => (
                  <button
                    key={t.id}
                    onClick={() => navigateTo('trainers', t.id)}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-emerald-50/70 border border-slate-100 hover:border-emerald-200 transition-all flex items-center justify-between group"
                  >
                    <div>
                      <span className="text-sm font-bold text-slate-800 group-hover:text-emerald-700">{t.name}</span>
                      <p className="text-xs text-slate-500 mt-0.5">{t.specialty} • {t.organization}</p>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      ★ {t.rating}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
