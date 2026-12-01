import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapHrUserToTrainingUser,
  resolveTrainingRoleFromHrUser,
  mapHrRecordsToTrainingEmployees,
} from '../src/training/utils/userAdapter.ts';
import { generateDeterministicAnalysis } from '../backend/trainingRouter.ts';
import type { NhanSuRecord, UserProfile } from '../src/types.ts';

test('resolveTrainingRoleFromHrUser maps HR_SCAN roles and honors explicit trainingRole override', () => {
  const adminUser: UserProfile = {
    id: 'usr_admin_01',
    username: 'admin',
    email: 'admin@welstory.vn',
    name: 'Admin',
    role: 'admin',
    hrmRole: 'admin',
  };
  assert.equal(resolveTrainingRoleFromHrUser(adminUser), 'admin');

  const cnbLead: UserProfile = {
    id: 'usr_2',
    username: 'cnb01',
    email: 'cnb@welstory.vn',
    name: 'Trưởng nhóm C&B',
    role: 'employee',
    hrmRole: 'truong_nhom_cnb',
  };
  assert.equal(resolveTrainingRoleFromHrUser(cnbLead), 'training_admin');

  const medStaff: UserProfile = {
    id: 'usr_3',
    username: 'yte01',
    email: 'yte@welstory.vn',
    name: 'Nhân viên Y tế',
    role: 'employee',
    hrmRole: 'nhan_vien_y_te',
  };
  assert.equal(resolveTrainingRoleFromHrUser(medStaff), 'trainee');

  const overridden: UserProfile = {
    ...medStaff,
    trainingRole: 'management',
  };
  assert.equal(resolveTrainingRoleFromHrUser(overridden), 'management');
});

test('mapHrUserToTrainingUser produces a clean CurrentUser from HR_SCAN UserProfile', () => {
  const hrUser: UserProfile = {
    id: 'usr_hr_10',
    username: 'hr.recruiter',
    employeeCode: 'NV010',
    email: 'hr10@welstory.vn',
    contactEmail: 'contact10@welstory.vn',
    name: 'Nguyễn Văn A',
    role: 'employee',
    hrmRole: 'nhan_vien_tuyen_dung',
    department: 'Phòng Tuyển dụng',
    displayName: 'Nhân viên tuyển dụng',
  };

  const mapped = mapHrUserToTrainingUser(hrUser);
  assert.equal(mapped.id, 'usr_hr_10');
  assert.equal(mapped.employeeCode, 'NV010');
  assert.equal(mapped.username, 'hr.recruiter');
  assert.equal(mapped.email, 'contact10@welstory.vn');
  assert.equal(mapped.role, 'trainer');
  assert.equal(mapped.department, 'Phòng Tuyển dụng');
});

test('mapHrRecordsToTrainingEmployees converts NhanSuRecord entries safely', () => {
  const records = [
    {
      hoVaTen: 'Trần Thị B',
      maNhanVien: 'WS1001',
      soCCCD: '012345678901',
      emailCaNhan: 'b.tran@welstory.vn',
      soDienThoai: '0901234567',
      khoi: 'FS MANAGEMENT',
      ban: 'PRODUCT PLANNING',
      phong: 'Bếp Yên Phong',
      chucVu: 'Bếp trưởng',
      ngayVaoLam: '2026-01-15',
    } as unknown as NhanSuRecord,
  ];
  const employees = mapHrRecordsToTrainingEmployees(records);
  assert.equal(employees.length, 1);
  assert.equal(employees[0].code, 'WS1001');
  assert.equal(employees[0].name, 'Trần Thị B');
  assert.equal(employees[0].department, 'Bếp Yên Phong');
  assert.equal(employees[0].position, 'Bếp trưởng');
});

test('generateDeterministicAnalysis produces grounded Vietnamese response without API key', () => {
  const reply = generateDeterministicAnalysis('Báo cáo rủi ro học viên', {
    organization: { totalPrograms: 3, totalEmployees: 20, overallAttendanceRate: 92 },
    atRiskTrainees: [
      {
        name: 'Ngô Bảo Long',
        code: 'EMP010',
        department: 'IT',
        averageScore: 62,
        attendanceRate: 70,
        riskReasons: ['Điểm TB dưới 70'],
      },
    ],
  });
  assert.match(reply, /Ngô Bảo Long/);
  assert.match(reply, /EMP010/);
});
