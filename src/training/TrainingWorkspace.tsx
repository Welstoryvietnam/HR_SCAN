import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Milestone,
  GraduationCap,
  Layers,
  Calendar,
  Users,
  UserCheck,
  CheckSquare,
  Award,
  TrendingUp,
  FileBarChart,
  Bot,
  ShieldCheck,
  Settings,
  Search,
  Bell,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { NhanSuRecord, UserProfile } from '../types';
import { useLanguage } from '../i18n/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { TrainingProvider, useTraining } from './context/TrainingContext';
import type { NavTab } from './types';
import { hasTabAccess, ROLE_CONFIGS } from './utils/rbac';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { AccessDeniedView } from './components/AccessDeniedView';
import { DashboardView } from './components/DashboardView';
import { RoadmapView } from './components/RoadmapView';
import { ProgramsView } from './components/ProgramsView';
import { ModulesView } from './components/ModulesView';
import { TraineesView } from './components/TraineesView';
import { TrainersView } from './components/TrainersView';
import { ScheduleView } from './components/ScheduleView';
import { AttendanceView } from './components/AttendanceView';
import { ResultsView } from './components/ResultsView';
import { ProgressView } from './components/ProgressView';
import { ReportsView } from './components/ReportsView';
import { AiAssistantView } from './components/AiAssistantView';
import { AuditLogsView } from './components/AuditLogsView';
import { SettingsView } from './components/SettingsView';

interface TrainingWorkspaceProps {
  currentUser: UserProfile;
  hrRecords?: NhanSuRecord[];
}

const ALL_NAV_ITEMS: { id: NavTab; labelKey: TranslationKey; icon: React.ComponentType<{ className?: string }>; highlight?: boolean }[] = [
  { id: 'dashboard', labelKey: 'training.tab.dashboard', icon: LayoutDashboard },
  { id: 'roadmap', labelKey: 'training.tab.roadmap', icon: Milestone },
  { id: 'programs', labelKey: 'training.tab.programs', icon: GraduationCap },
  { id: 'modules', labelKey: 'training.tab.modules', icon: Layers },
  { id: 'schedule', labelKey: 'training.tab.schedule', icon: Calendar },
  { id: 'trainees', labelKey: 'training.tab.trainees', icon: Users },
  { id: 'trainers', labelKey: 'training.tab.trainers', icon: UserCheck },
  { id: 'attendance', labelKey: 'training.tab.attendance', icon: CheckSquare },
  { id: 'results', labelKey: 'training.tab.results', icon: Award },
  { id: 'progress', labelKey: 'training.tab.progress', icon: TrendingUp },
  { id: 'reports', labelKey: 'training.tab.reports', icon: FileBarChart },
  { id: 'ai_assistant', labelKey: 'training.tab.ai_assistant', icon: Bot, highlight: true },
  { id: 'audit_logs', labelKey: 'training.tab.audit_logs', icon: ShieldCheck },
  { id: 'settings', labelKey: 'training.tab.settings', icon: Settings },
];

const TrainingWorkspaceInner: React.FC<{ hrRecords?: NhanSuRecord[] }> = ({ hrRecords = [] }) => {
  const { t } = useLanguage();
  const {
    currentUser,
    roleConfigs,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    syncEmployeesFromHrRecords,
  } = useTraining();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null);
  const [selectedTraineeId, setSelectedTraineeId] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  useEffect(() => {
    if (!hasTabAccess(currentUser.role, activeTab, roleConfigs)) {
      setActiveTab('dashboard');
    }
  }, [currentUser.role, activeTab, roleConfigs]);

  // Keyboard shortcut Ctrl/Cmd + K for training global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNavigate = (tab: NavTab, entityId?: string) => {
    if (tab === 'programs' && entityId) setSelectedProgramId(entityId);
    if (tab === 'trainees' && entityId) setSelectedTraineeId(entityId);
    if (tab === 'attendance' && entityId) setSelectedSessionId(entityId);
    setActiveTab(tab);
  };

  const handleSyncFromHr = () => {
    const added = syncEmployeesFromHrRecords(hrRecords);
    setSyncMessage(
      added > 0
        ? `Đã đồng bộ thêm ${added} nhân sự từ Hồ Sơ Nhân Sự OCR vào danh sách học viên.`
        : 'Danh sách học viên đã đồng bộ đầy đủ với Hồ Sơ Nhân Sự OCR.'
    );
    setTimeout(() => setSyncMessage(null), 4000);
  };

  const navItems = ALL_NAV_ITEMS.filter((item) => hasTabAccess(currentUser.role, item.id, roleConfigs));
  const isAuthorized = hasTabAccess(currentUser.role, activeTab, roleConfigs);
  const roleConfig = roleConfigs[currentUser.role] || ROLE_CONFIGS[currentUser.role] || ROLE_CONFIGS.trainee;
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const canSyncHr = roleConfig.permissions.canManageEmployees && hrRecords.length > 0;

  return (
    <div id="training-workspace-root" className="space-y-4">
      {/* Top Integrated Training Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Sub-navigation Tabs */}
        <div className="px-3 py-2 bg-slate-50/70 flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs'
                    : item.highlight
                    ? 'text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t(item.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {syncMessage && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{syncMessage}</span>
        </div>
      )}

      {/* Main Training View Port */}
      <div className="min-w-0">
        {!isAuthorized ? (
          <AccessDeniedView activeTab={activeTab} setActiveTab={setActiveTab} />
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardView
                setActiveTab={setActiveTab}
                onSelectProgram={(id) => handleNavigate('programs', id)}
                onSelectTrainee={(id) => handleNavigate('trainees', id)}
              />
            )}
            {activeTab === 'roadmap' && (
              <RoadmapView
                setActiveTab={setActiveTab}
                onSelectProgram={(id) => handleNavigate('programs', id)}
              />
            )}
            {activeTab === 'programs' && (
              <ProgramsView initialSelectedProgramId={selectedProgramId} setActiveTab={setActiveTab} />
            )}
            {activeTab === 'modules' && <ModulesView />}
            {activeTab === 'trainees' && <TraineesView initialSelectedTraineeId={selectedTraineeId} />}
            {activeTab === 'trainers' && <TrainersView />}
            {activeTab === 'schedule' && (
              <ScheduleView
                setActiveTab={setActiveTab}
                onOpenSessionAttendance={(sessionId) => handleNavigate('attendance', sessionId)}
              />
            )}
            {activeTab === 'attendance' && <AttendanceView initialSessionId={selectedSessionId} />}
            {activeTab === 'results' && <ResultsView />}
            {activeTab === 'progress' && <ProgressView />}
            {activeTab === 'reports' && <ReportsView />}
            {activeTab === 'ai_assistant' && <AiAssistantView />}
            {activeTab === 'audit_logs' && <AuditLogsView />}
            {activeTab === 'settings' && <SettingsView />}
          </>
        )}
      </div>

      <GlobalSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
};

export const TrainingWorkspace: React.FC<TrainingWorkspaceProps> = ({ currentUser, hrRecords }) => {
  return (
    <TrainingProvider hrUser={currentUser}>
      <TrainingWorkspaceInner hrRecords={hrRecords} />
    </TrainingProvider>
  );
};

export default TrainingWorkspace;
