import {
  Department,
  Employee,
  Trainer,
  TrainingProgram,
  TrainingModule,
  TrainingSession,
  Enrollment,
  AttendanceRecord,
  TrainingResult,
  NotificationAlert,
  AuditLog,
  SystemSettings
} from './types';

export const initialDepartments: Department[] = [
  { id: 'dept-1', name: 'Software Engineering & IT', code: 'ENG', managerName: 'Nguyễn Thanh Tùng', headcount: 15 },
  { id: 'dept-2', name: 'Human Resources & Training', code: 'HRD', managerName: 'Trần Thị Mai', headcount: 8 },
  { id: 'dept-3', name: 'Sales & Business Development', code: 'SBD', managerName: 'Lê Hoàng Nam', headcount: 12 },
  { id: 'dept-4', name: 'Product & UX/UI Design', code: 'PRD', managerName: 'Phạm Minh Đức', headcount: 7 },
  { id: 'dept-5', name: 'Finance & Operations', code: 'FIN', managerName: 'Vũ Thu Trang', headcount: 5 },
  { id: 'dept-6', name: 'Customer Success & Support', code: 'CSS', managerName: 'Đỗ Quốc Bảo', headcount: 6 },
];

export const initialEmployees: Employee[] = [
  // Engineering (15)
  { id: 'emp-01', code: 'EMP001', name: 'Nguyễn Văn An', email: 'an.nguyen@company.com', phone: '0912345601', department: 'Software Engineering & IT', division: 'Backend Team', position: 'Senior Backend Engineer', joinDate: '2022-03-15', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-02', code: 'EMP002', name: 'Trần Thị Bích', email: 'bich.tran@company.com', phone: '0912345602', department: 'Software Engineering & IT', division: 'Frontend Team', position: 'Frontend Developer', joinDate: '2023-01-10', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-03', code: 'EMP003', name: 'Lê Hoàng Cường', email: 'cuong.le@company.com', phone: '0912345603', department: 'Software Engineering & IT', division: 'Cloud DevOps', position: 'DevOps Specialist', joinDate: '2021-08-20', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-04', code: 'EMP004', name: 'Phạm Thị Dung', email: 'dung.pham@company.com', phone: '0912345604', department: 'Software Engineering & IT', division: 'QA & QC', position: 'QA Lead', joinDate: '2022-06-01', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-05', code: 'EMP005', name: 'Hoàng Minh Đức', email: 'duc.hoang@company.com', phone: '0912345605', department: 'Software Engineering & IT', division: 'AI Research', position: 'AI Engineer', joinDate: '2024-02-15', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-06', code: 'EMP006', name: 'Vũ Quốc Hưng', email: 'hung.vu@company.com', phone: '0912345606', department: 'Software Engineering & IT', division: 'Mobile Team', position: 'Flutter Developer', joinDate: '2023-05-12', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-07', code: 'EMP007', name: 'Đặng Ngọc Hải', email: 'hai.dang@company.com', phone: '0912345607', department: 'Software Engineering & IT', division: 'Backend Team', position: 'Java Engineer', joinDate: '2023-09-01', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-08', code: 'EMP008', name: 'Bùi Thu Hà', email: 'ha.bui@company.com', phone: '0912345608', department: 'Software Engineering & IT', division: 'Frontend Team', position: 'React Developer', joinDate: '2024-01-05', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-09', code: 'EMP009', name: 'Dương Văn Khánh', email: 'khanh.duong@company.com', phone: '0912345609', department: 'Software Engineering & IT', division: 'Security', position: 'Security Analyst', joinDate: '2022-11-20', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-10', code: 'EMP010', name: 'Ngô Bảo Long', email: 'long.ngo@company.com', phone: '0912345610', department: 'Software Engineering & IT', division: 'Data Platform', position: 'Data Engineer', joinDate: '2023-04-18', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-11', code: 'EMP011', name: 'Lý Quốc Minh', email: 'minh.ly@company.com', phone: '0912345611', department: 'Software Engineering & IT', division: 'Backend Team', position: 'Golang Engineer', joinDate: '2023-10-10', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-12', code: 'EMP012', name: 'Đinh Thị Nga', email: 'nga.dinh@company.com', phone: '0912345612', department: 'Software Engineering & IT', division: 'QA & QC', position: 'Automation QA', joinDate: '2024-03-01', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-13', code: 'EMP013', name: 'Mai Văn Phúc', email: 'phuc.mai@company.com', phone: '0912345613', department: 'Software Engineering & IT', division: 'Cloud DevOps', position: 'SRE Specialist', joinDate: '2022-07-15', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-14', code: 'EMP014', name: 'Chu Thị Quyên', email: 'quyen.chu@company.com', phone: '0912345614', department: 'Software Engineering & IT', division: 'Data Platform', position: 'BI Analyst', joinDate: '2023-08-01', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },
  { id: 'emp-15', code: 'EMP015', name: 'Lâm Tuấn Sơn', email: 'son.lam@company.com', phone: '0912345615', department: 'Software Engineering & IT', division: 'AI Research', position: 'MLOps Engineer', joinDate: '2024-04-10', managerName: 'Nguyễn Thanh Tùng', status: 'Active' },

  // HR & Training (8)
  { id: 'emp-16', code: 'EMP016', name: 'Trịnh Hương Thảo', email: 'thao.trinh@company.com', phone: '0912345616', department: 'Human Resources & Training', division: 'Training & L&D', position: 'L&D Specialist', joinDate: '2022-02-01', managerName: 'Trần Thị Mai', status: 'Active' },
  { id: 'emp-17', code: 'EMP017', name: 'Phan Minh Uyên', email: 'uyen.phan@company.com', phone: '0912345617', department: 'Human Resources & Training', division: 'Talent Acquisition', position: 'Senior Recruiter', joinDate: '2021-09-15', managerName: 'Trần Thị Mai', status: 'Active' },
  { id: 'emp-18', code: 'EMP018', name: 'Tạ Quang Vinh', email: 'vinh.ta@company.com', phone: '0912345618', department: 'Human Resources & Training', division: 'C&B', position: 'C&B Executive', joinDate: '2023-06-20', managerName: 'Trần Thị Mai', status: 'Active' },
  { id: 'emp-19', code: 'EMP019', name: 'Hồ Như Ý', email: 'y.ho@company.com', phone: '0912345619', department: 'Human Resources & Training', division: 'Employee Relations', position: 'HR Business Partner', joinDate: '2022-10-05', managerName: 'Trần Thị Mai', status: 'Active' },
  { id: 'emp-20', code: 'EMP020', name: 'Đoàn Kim Anh', email: 'anh.doan@company.com', phone: '0912345620', department: 'Human Resources & Training', division: 'Talent Acquisition', position: 'Tech Recruiter', joinDate: '2023-11-01', managerName: 'Trần Thị Mai', status: 'Active' },
  { id: 'emp-21', code: 'EMP021', name: 'Vũ Trọng Bình', email: 'binh.vu@company.com', phone: '0912345621', department: 'Human Resources & Training', division: 'Training & L&D', position: 'Training Coordinator', joinDate: '2024-01-15', managerName: 'Trần Thị Mai', status: 'Active' },
  { id: 'emp-22', code: 'EMP022', name: 'Lê Quỳnh Chi', email: 'chi.le@company.com', phone: '0912345622', department: 'Human Resources & Training', division: 'Admin', position: 'Office Admin', joinDate: '2023-03-01', managerName: 'Trần Thị Mai', status: 'Active' },
  { id: 'emp-23', code: 'EMP023', name: 'Nguyễn Tiến Đạt', email: 'dat.nguyen@company.com', phone: '0912345623', department: 'Human Resources & Training', division: 'Employee Relations', position: 'HR Specialist', joinDate: '2023-07-10', managerName: 'Trần Thị Mai', status: 'Active' },

  // Sales & BD (12)
  { id: 'emp-24', code: 'EMP024', name: 'Lê Hoàng Nam', email: 'nam.le@company.com', phone: '0912345624', department: 'Sales & Business Development', division: 'Enterprise Sales', position: 'Head of Sales', joinDate: '2020-05-10', managerName: 'Ban Giám Đốc', status: 'Active' },
  { id: 'emp-25', code: 'EMP025', name: 'Hoàng Diệu Linh', email: 'linh.hoang@company.com', phone: '0912345625', department: 'Sales & Business Development', division: 'Enterprise Sales', position: 'Account Executive', joinDate: '2022-04-12', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-26', code: 'EMP026', name: 'Nguyễn Bá Phong', email: 'phong.nguyen@company.com', phone: '0912345626', department: 'Sales & Business Development', division: 'SMB Sales', position: 'Sales Specialist', joinDate: '2023-02-18', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-27', code: 'EMP027', name: 'Trần Phương Thảo', email: 'thao.tp@company.com', phone: '0912345627', department: 'Sales & Business Development', division: 'Marketing', position: 'Growth Marketer', joinDate: '2022-08-01', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-28', code: 'EMP028', name: 'Đỗ Hữu Thắng', email: 'thang.do@company.com', phone: '0912345628', department: 'Sales & Business Development', division: 'Partnership', position: 'Partnership Lead', joinDate: '2021-12-01', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-29', code: 'EMP029', name: 'Phạm Diễm My', email: 'my.pham@company.com', phone: '0912345629', department: 'Sales & Business Development', division: 'Marketing', position: 'Content Specialist', joinDate: '2023-05-15', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-30', code: 'EMP030', name: 'Quách Tuấn Kiệt', email: 'kiet.quach@company.com', phone: '0912345630', department: 'Sales & Business Development', division: 'Enterprise Sales', position: 'Senior Sales Exec', joinDate: '2022-09-10', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-31', code: 'EMP031', name: 'Trịnh Khánh Linh', email: 'linh.tk@company.com', phone: '0912345631', department: 'Sales & Business Development', division: 'SMB Sales', position: 'Sales Executive', joinDate: '2024-02-01', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-32', code: 'EMP032', name: 'Nguyễn Việt Long', email: 'long.nv@company.com', phone: '0912345632', department: 'Sales & Business Development', division: 'Pre-sales', position: 'Pre-sales Consultant', joinDate: '2023-01-15', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-33', code: 'EMP033', name: 'Lương Hoài Nam', email: 'nam.luong@company.com', phone: '0912345633', department: 'Sales & Business Development', division: 'SMB Sales', position: 'Business Development', joinDate: '2023-07-20', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-34', code: 'EMP034', name: 'Vũ Thảo Nguyên', email: 'nguyen.vt@company.com', phone: '0912345634', department: 'Sales & Business Development', division: 'Marketing', position: 'Digital Marketing Lead', joinDate: '2021-10-15', managerName: 'Lê Hoàng Nam', status: 'Active' },
  { id: 'emp-35', code: 'EMP035', name: 'Tạ Minh Trí', email: 'tri.ta@company.com', phone: '0912345635', department: 'Sales & Business Development', division: 'Enterprise Sales', position: 'Account Manager', joinDate: '2023-09-12', managerName: 'Lê Hoàng Nam', status: 'Active' },

  // Product & Design (7)
  { id: 'emp-36', code: 'EMP036', name: 'Phạm Minh Đức', email: 'duc.pm@company.com', phone: '0912345636', department: 'Product & UX/UI Design', division: 'Product Management', position: 'Product Lead', joinDate: '2021-04-01', managerName: 'Ban Giám Đốc', status: 'Active' },
  { id: 'emp-37', code: 'EMP037', name: 'Trần Gia Hân', email: 'han.tran@company.com', phone: '0912345637', department: 'Product & UX/UI Design', division: 'Product Design', position: 'Senior UX/UI Designer', joinDate: '2022-05-15', managerName: 'Phạm Minh Đức', status: 'Active' },
  { id: 'emp-38', code: 'EMP038', name: 'Lê Đình Khôi', email: 'khoi.le@company.com', phone: '0912345638', department: 'Product & UX/UI Design', division: 'Product Management', position: 'Product Manager', joinDate: '2022-10-10', managerName: 'Phạm Minh Đức', status: 'Active' },
  { id: 'emp-39', code: 'EMP039', name: 'Nguyễn Bích Loan', email: 'loan.nguyen@company.com', phone: '0912345639', department: 'Product & UX/UI Design', division: 'UX Research', position: 'UX Researcher', joinDate: '2023-03-25', managerName: 'Phạm Minh Đức', status: 'Active' },
  { id: 'emp-40', code: 'EMP040', name: 'Hoàng Nhật Minh', email: 'minh.hn@company.com', phone: '0912345640', department: 'Product & UX/UI Design', division: 'Product Design', position: 'UI Designer', joinDate: '2023-11-15', managerName: 'Phạm Minh Đức', status: 'Active' },
  { id: 'emp-41', code: 'EMP041', name: 'Vũ Thúy Nga', email: 'nga.vt@company.com', phone: '0912345641', department: 'Product & UX/UI Design', division: 'Product Management', position: 'Associate PM', joinDate: '2024-01-10', managerName: 'Phạm Minh Đức', status: 'Active' },
  { id: 'emp-42', code: 'EMP042', name: 'Dương Tuấn Phong', email: 'phong.dt@company.com', phone: '0912345642', department: 'Product & UX/UI Design', division: 'Product Design', position: 'Design System Lead', joinDate: '2022-07-01', managerName: 'Phạm Minh Đức', status: 'Active' },

  // Finance & Ops (5)
  { id: 'emp-43', code: 'EMP043', name: 'Vũ Thu Trang', email: 'trang.vu@company.com', phone: '0912345643', department: 'Finance & Operations', division: 'Finance', position: 'Finance Manager', joinDate: '2020-03-01', managerName: 'Ban Giám Đốc', status: 'Active' },
  { id: 'emp-44', code: 'EMP044', name: 'Lê Thanh Bình', email: 'binh.lt@company.com', phone: '0912345644', department: 'Finance & Operations', division: 'Accounting', position: 'Senior Accountant', joinDate: '2022-01-15', managerName: 'Vũ Thu Trang', status: 'Active' },
  { id: 'emp-45', code: 'EMP045', name: 'Nguyễn Diệu Châu', email: 'chau.nd@company.com', phone: '0912345645', department: 'Finance & Operations', division: 'Operations', position: 'Operations Lead', joinDate: '2022-09-01', managerName: 'Vũ Thu Trang', status: 'Active' },
  { id: 'emp-46', code: 'EMP046', name: 'Trần Văn Dũng', email: 'dung.tv@company.com', phone: '0912345647', department: 'Finance & Operations', division: 'Legal & Compliance', position: 'Legal Specialist', joinDate: '2023-04-10', managerName: 'Vũ Thu Trang', status: 'Active' },
  { id: 'emp-47', code: 'EMP047', name: 'Phạm Mai Hương', email: 'huong.pm@company.com', phone: '0912345648', department: 'Finance & Operations', division: 'Accounting', position: 'General Accountant', joinDate: '2023-08-15', managerName: 'Vũ Thu Trang', status: 'Active' },

  // Customer Success (3)
  { id: 'emp-48', code: 'EMP048', name: 'Đỗ Quốc Bảo', email: 'bao.dq@company.com', phone: '0912345649', department: 'Customer Success & Support', division: 'Support', position: 'Customer Success Lead', joinDate: '2021-06-15', managerName: 'Ban Giám Đốc', status: 'Active' },
  { id: 'emp-49', code: 'EMP049', name: 'Hoàng Kim Chi', email: 'chi.hk@company.com', phone: '0912345650', department: 'Customer Success & Support', division: 'Client Onboarding', position: 'CS Specialist', joinDate: '2023-02-10', managerName: 'Đỗ Quốc Bảo', status: 'Active' },
  { id: 'emp-50', code: 'EMP050', name: 'Ngô Thanh Danh', email: 'danh.nt@company.com', phone: '0912345651', department: 'Customer Success & Support', division: 'Tech Support', position: 'Technical Support Specialist', joinDate: '2023-10-01', managerName: 'Đỗ Quốc Bảo', status: 'Active' },
];

export const initialTrainers: Trainer[] = [
  { id: 'trn-1', code: 'TRN001', name: 'TS. Nguyễn Hữu Dũng', email: 'dung.nh@training-institute.edu.vn', phone: '0903123456', specialty: 'Leadership, Strategic Execution & Management', organization: 'Học Viện Quản Trị & Lãnh Đạo Quốc Tế', isInternal: false, bio: 'Hơn 18 năm kinh nghiệm đào tạo cấp C-level và quản lý tầm trung tại các tập đoàn đa quốc gia.', rating: 4.9 },
  { id: 'trn-2', code: 'TRN002', name: 'ThS. Trần Thị Mai', email: 'mai.tran@company.com', phone: '0912345678', specialty: 'Corporate Culture, Onboarding & HR Compliance', organization: 'Internal Training Dept', isInternal: true, bio: 'Giám đốc Nhân sự & Đào tạo với 12 năm kinh nghiệm xây dựng văn hóa doanh nghiệp và phát triển nhân tài.', rating: 4.8 },
  { id: 'trn-3', code: 'TRN003', name: 'KTS. Vũ Đức Hoàng', email: 'hoang.vd@cloud-architects.io', phone: '0938765432', specialty: 'Cloud Native, GenAI & Full-Stack Systems', organization: 'Google Cloud Certified Trainer Network', isInternal: false, bio: 'Principal Solution Architect, tác giả 2 cuốn sách công nghệ và chuyên gia huấn luyện AI/Cloud cho doanh nghiệp.', rating: 4.95 },
  { id: 'trn-4', code: 'TRN004', name: 'Chuyên gia Lê Hoàng Nam', email: 'nam.le@company.com', phone: '0987654321', specialty: 'Consultative B2B Sales & High-Stakes Negotiation', organization: 'Internal Sales Division', isInternal: true, bio: 'Head of Sales với thành tích dẫn dắt đội ngũ đạt 140% KPI doanh thu liên tiếp 3 năm.', rating: 4.75 },
  { id: 'trn-5', code: 'TRN005', name: 'ThS. Đặng Cẩm Tú', email: 'tu.dc@designthinking.vn', phone: '0945678901', specialty: 'Design Thinking, UX Strategy & Product Discovery', organization: 'Innovation & UX Institute', isInternal: false, bio: 'Chuyên gia chuyển giao phương pháp luận Design Thinking từ Stanford d.school cho các tập đoàn Fintech và SaaS.', rating: 4.85 },
];

const defaultWeights = {
  preTestWeight: 0.20,
  postTestWeight: 0.30,
  assignmentWeight: 0.20,
  practicalWeight: 0.30,
  passingScore: 70
};

export const initialPrograms: TrainingProgram[] = [
  {
    id: 'prg-1',
    code: 'LDP-2026',
    title: 'Leadership Development Program 2026',
    description: 'Chương trình phát triển năng lực lãnh đạo toàn diện cho cán bộ quản lý cấp trung, tập trung vào kỹ năng giao tiếp, kèm cặp, giải quyết vấn đề và quản trị hiệu suất.',
    type: 'Leadership',
    targetAudience: 'Team Leads, Engineering Managers, Product Managers, Division Heads',
    department: 'All',
    responsiblePerson: 'Trần Thị Mai (HR Director)',
    startDate: '2026-06-01',
    endDate: '2026-09-30',
    status: 'In Progress',
    passingScore: 75,
    scoringWeights: { ...defaultWeights, passingScore: 75 },
    budget: 150000000,
    location: 'Hội trường Innovation Hall & Hybrid Zoom',
    documents: [
      { name: 'LDP2026_Curriculum_Syllabus.pdf', size: '2.4 MB', url: '#', uploadedAt: '2026-05-20' },
      { name: 'Leadership_Competency_Matrix.xlsx', size: '1.1 MB', url: '#', uploadedAt: '2026-05-22' }
    ],
    createdAt: '2026-05-15T08:00:00Z',
    updatedAt: '2026-08-10T14:30:00Z'
  },
  {
    id: 'prg-2',
    code: 'AI-CLOUD-2026',
    title: 'Full-Stack AI & Cloud Engineering',
    description: 'Chương trình đào tạo chuyên sâu về kiến trúc Cloud-Native, tích hợp Generative AI vào quy trình sản phẩm, bảo mật DevSecOps và Micro-frontends.',
    type: 'Technical',
    targetAudience: 'Software Engineers, DevOps, AI Engineers, QA Specialists',
    department: 'Software Engineering & IT',
    responsiblePerson: 'Nguyễn Thanh Tùng (Engineering VP)',
    startDate: '2026-07-01',
    endDate: '2026-10-15',
    status: 'In Progress',
    passingScore: 70,
    scoringWeights: { ...defaultWeights, preTestWeight: 0.15, postTestWeight: 0.35, assignmentWeight: 0.20, practicalWeight: 0.30, passingScore: 70 },
    budget: 120000000,
    location: 'Tech Lab Floor 8 & Cloud Sandbox',
    documents: [
      { name: 'Cloud_AI_Architecture_Guide.pdf', size: '4.8 MB', url: '#', uploadedAt: '2026-06-25' }
    ],
    createdAt: '2026-06-10T09:00:00Z',
    updatedAt: '2026-08-12T10:00:00Z'
  },
  {
    id: 'prg-3',
    code: 'SALES-MASTERY-2026',
    title: 'Corporate Sales Mastery & Negotiation',
    description: 'Khóa huấn luyện kỹ năng tư vấn giải pháp B2B, đàm phán hợp đồng giá trị cao, quản lý quan hệ khách hàng chiến lược và tối ưu phễu doanh thu.',
    type: 'Sales & Marketing',
    targetAudience: 'Account Executives, Sales Specialists, Pre-sales, BD',
    department: 'Sales & Business Development',
    responsiblePerson: 'Lê Hoàng Nam (Head of Sales)',
    startDate: '2026-05-10',
    endDate: '2026-08-20',
    status: 'Completed',
    passingScore: 70,
    scoringWeights: { ...defaultWeights, preTestWeight: 0.20, postTestWeight: 0.20, assignmentWeight: 0.30, practicalWeight: 0.30, passingScore: 70 },
    budget: 90000000,
    location: 'Phòng Hội Thảo B2B',
    documents: [
      { name: 'B2B_Negotiation_Playbook.pdf', size: '3.1 MB', url: '#', uploadedAt: '2026-05-05' }
    ],
    createdAt: '2026-04-20T08:00:00Z',
    updatedAt: '2026-08-21T16:00:00Z'
  },
  {
    id: 'prg-4',
    code: 'ONBOARDING-Q3-2026',
    title: 'New Employee Onboarding & Culture Q3',
    description: 'Định hướng hội nhập văn hóa doanh nghiệp, quy chuẩn bảo mật thông tin, quy trình phối hợp liên phòng ban và công cụ làm việc Agile hiện đại.',
    type: 'Onboarding',
    targetAudience: 'Nhân viên mới gia nhập Quý 2 & 3 năm 2026',
    department: 'All',
    responsiblePerson: 'Trịnh Hương Thảo (L&D Lead)',
    startDate: '2026-08-01',
    endDate: '2026-08-30',
    status: 'In Progress',
    passingScore: 70,
    scoringWeights: defaultWeights,
    budget: 45000000,
    location: 'Training Room A1 & E-learning Portal',
    documents: [
      { name: 'Employee_Handbook_2026.pdf', size: '5.2 MB', url: '#', uploadedAt: '2026-07-28' }
    ],
    createdAt: '2026-07-15T11:00:00Z',
    updatedAt: '2026-08-11T09:00:00Z'
  },
  {
    id: 'prg-5',
    code: 'DESIGN-THINKING-2026',
    title: 'Design Thinking & Product Discovery',
    description: 'Phương pháp luận tìm hiểu insight khách hàng, kiểm chứng giải pháp với nguyên mẫu nhanh và xây dựng chỉ số đo lường mức độ thành công sản phẩm.',
    type: 'Soft Skills',
    targetAudience: 'Product Managers, UI/UX Designers, Business Analysts, Engineers',
    department: 'Product & UX/UI Design',
    responsiblePerson: 'Phạm Minh Đức (Product Lead)',
    startDate: '2026-09-01',
    endDate: '2026-11-15',
    status: 'Planned',
    passingScore: 70,
    scoringWeights: defaultWeights,
    budget: 80000000,
    location: 'Design Studio Lab',
    documents: [
      { name: 'Design_Thinking_Toolkit.pdf', size: '3.6 MB', url: '#', uploadedAt: '2026-08-01' }
    ],
    createdAt: '2026-08-01T10:00:00Z',
    updatedAt: '2026-08-05T14:00:00Z'
  },
  {
    id: 'prg-6',
    code: 'ISO-27001-2026',
    title: 'An Toàn Thông Tin & Tuân Thủ Chuẩn ISO 27001',
    description: 'Chương trình đào tạo bắt buộc về nhận thức an toàn thông tin, bảo mật dữ liệu khách hàng, quy trình xử lý sự cố mạng và chính sách tuân thủ chuẩn ISO/IEC 27001.',
    type: 'Compliance',
    targetAudience: 'Toàn bộ nhân viên công ty, đặc biệt là khối Kỹ thuật, IT và Vận hành',
    department: 'All',
    responsiblePerson: 'Trần Thị Mai (HR Director)',
    startDate: '2026-01-05',
    endDate: '2026-02-28',
    status: 'Completed',
    passingScore: 80,
    scoringWeights: defaultWeights,
    budget: 60000000,
    location: 'Hội trường Main Hall & E-learning LMS',
    documents: [
      { name: 'ISO27001_Compliance_Manual_2026.pdf', size: '3.8 MB', url: '#', uploadedAt: '2026-01-02' }
    ],
    createdAt: '2025-12-15T08:00:00Z',
    updatedAt: '2026-02-28T17:00:00Z'
  },
  {
    id: 'prg-7',
    code: 'COMM-PRESENT-2026',
    title: 'Kỹ Năng Giao Tiếp & Thuyết Trình Chuyên Nghiệp',
    description: 'Nâng cao kỹ năng trình bày ý tưởng trước đối tác, thuyết phục khách hàng, xây dựng thông điệp súc tích và kỹ năng giao tiếp liên phòng ban hiệu quả.',
    type: 'Soft Skills',
    targetAudience: 'Nhân viên tư vấn, Team Leads, Chuyên viên phân tích và Quản lý dự án',
    department: 'All',
    responsiblePerson: 'Hoàng Thu Trang (Lead Soft Skills)',
    startDate: '2026-02-15',
    endDate: '2026-04-15',
    status: 'Completed',
    passingScore: 70,
    scoringWeights: defaultWeights,
    budget: 55000000,
    location: 'Training Room B2',
    documents: [
      { name: 'Executive_Presentation_Toolkit.pdf', size: '4.2 MB', url: '#', uploadedAt: '2026-02-10' }
    ],
    createdAt: '2026-01-20T09:00:00Z',
    updatedAt: '2026-04-16T10:00:00Z'
  },
  {
    id: 'prg-8',
    code: 'ONBOARDING-Q1-2026',
    title: 'Hội Nhập Văn Hóa Doanh Nghiệp Quý 1',
    description: 'Khóa hội nhập toàn diện dành cho nhân sự gia nhập công ty đầu năm: Giới thiệu tầm nhìn, giá trị cốt lõi, quy chuẩn tác phong và công cụ phối hợp nội bộ.',
    type: 'Onboarding',
    targetAudience: 'Nhân sự mới tuyển dụng trong Quý 1/2026',
    department: 'All',
    responsiblePerson: 'Trịnh Hương Thảo (L&D Lead)',
    startDate: '2026-01-10',
    endDate: '2026-01-30',
    status: 'Completed',
    passingScore: 70,
    scoringWeights: defaultWeights,
    budget: 35000000,
    location: 'Training Room A1 & E-learning',
    documents: [
      { name: 'Onboarding_Kit_Q1_2026.pdf', size: '2.9 MB', url: '#', uploadedAt: '2026-01-05' }
    ],
    createdAt: '2026-01-05T08:00:00Z',
    updatedAt: '2026-01-30T17:00:00Z'
  },
  {
    id: 'prg-9',
    code: 'AGILE-PMP-2026',
    title: 'Quản Trị Dự Án Agile & Scrum Master Nâng Cao',
    description: 'Trang bị phương pháp luận quản trị dự án hiện đại Scrum, Kanban, kỹ thuật lập kế hoạch Sprint, quản trị rủi ro và tối ưu năng suất đội ngũ phát triển.',
    type: 'Technical',
    targetAudience: 'Project Managers, Scrum Masters, Tech Leads, Engineering Managers',
    department: 'Software Engineering & IT',
    responsiblePerson: 'Đặng Quốc Bảo (Scrum Coach)',
    startDate: '2026-10-05',
    endDate: '2026-12-20',
    status: 'Planned',
    passingScore: 75,
    scoringWeights: defaultWeights,
    budget: 110000000,
    location: 'Innovation Lab & Hybrid Zoom',
    documents: [
      { name: 'Agile_Mastery_Curriculum_2026.pdf', size: '5.1 MB', url: '#', uploadedAt: '2026-09-01' }
    ],
    createdAt: '2026-08-25T14:00:00Z',
    updatedAt: '2026-08-25T14:00:00Z'
  },
  {
    id: 'prg-10',
    code: 'CX-EXCELLENCE-2026',
    title: 'Trải Nghiệm Khách Hàng Xuất Sắc (Customer Experience 4.0)',
    description: 'Chiến lược kiến tạo trải nghiệm khách hàng vượt trội, quy chuẩn giải quyết khiếu nại, đo lường chỉ số NPS/CSAT và xây dựng lòng trung thành thương hiệu.',
    type: 'Sales & Marketing',
    targetAudience: 'Nhân viên Chăm sóc Khách hàng, Bán hàng, Triển khai dịch vụ và Vận hành',
    department: 'Sales & Business Development',
    responsiblePerson: 'Lê Hoàng Nam (Head of Sales)',
    startDate: '2026-10-15',
    endDate: '2026-11-30',
    status: 'Planned',
    passingScore: 70,
    scoringWeights: defaultWeights,
    budget: 75000000,
    location: 'Phòng Hội Thảo B2B',
    documents: [
      { name: 'CX_Framework_2026.pdf', size: '3.4 MB', url: '#', uploadedAt: '2026-09-05' }
    ],
    createdAt: '2026-08-28T09:00:00Z',
    updatedAt: '2026-08-28T09:00:00Z'
  },
  {
    id: 'prg-11',
    code: 'FINANCE-FOR-NON-FINANCE-2026',
    title: 'Quản Trị Tài Chính Doanh Nghiệp Cho Quản Lý',
    description: 'Hiểu và đọc báo cáo tài chính, phân tích chỉ số ROI/EBITDA, lập kế hoạch ngân sách phòng ban và tối ưu chi phí vận hành cho các cấp quản lý.',
    type: 'Leadership',
    targetAudience: 'Trưởng/Phó phòng ban, Giám đốc dự án, Quản lý chi nhánh',
    department: 'All',
    responsiblePerson: 'Phạm Đức Long (CHRO)',
    startDate: '2026-11-01',
    endDate: '2026-12-15',
    status: 'Planned',
    passingScore: 70,
    scoringWeights: defaultWeights,
    budget: 85000000,
    location: 'Executive Boardroom & Zoom',
    documents: [
      { name: 'Finance_For_Managers_Syllabus.pdf', size: '2.7 MB', url: '#', uploadedAt: '2026-09-08' }
    ],
    createdAt: '2026-08-30T10:00:00Z',
    updatedAt: '2026-08-30T10:00:00Z'
  },
  {
    id: 'prg-12',
    code: 'ONBOARDING-Q4-2026',
    title: 'Hội Nhập Nhân Sự Mới & Tổng Kết Đào Tạo Năm Q4',
    description: 'Chương trình hội nhập đợt cuối năm kết hợp chuỗi hội thảo tổng kết thành tựu học tập, vinh danh học viên tiêu biểu và xây dựng kế hoạch nâng cao năng lực năm tiếp theo.',
    type: 'Onboarding',
    targetAudience: 'Nhân sự mới Quý 4 và toàn bộ học viên hoàn thành xuất sắc các khóa học năm 2026',
    department: 'All',
    responsiblePerson: 'Trịnh Hương Thảo (L&D Lead)',
    startDate: '2026-11-15',
    endDate: '2026-12-25',
    status: 'Planned',
    passingScore: 70,
    scoringWeights: defaultWeights,
    budget: 40000000,
    location: 'Hội trường Main Hall & Gala Room',
    documents: [
      { name: 'Annual_L_and_D_Summary_Agenda.pdf', size: '1.9 MB', url: '#', uploadedAt: '2026-09-10' }
    ],
    createdAt: '2026-09-01T08:00:00Z',
    updatedAt: '2026-09-01T08:00:00Z'
  }
];

export const initialModules: TrainingModule[] = [
  // Program 1: Leadership (5 modules)
  {
    id: 'mod-1-1',
    programId: 'prg-1',
    code: 'LDP-M1',
    title: 'Module 1: Leadership Fundamentals & Mindset',
    objective: 'Nắm vững tư duy lãnh đạo hiện đại từ chuyên môn sang dẫn dắt đội ngũ, phong cách lãnh đạo linh hoạt.',
    content: 'Tư duy lãnh đạo theo tình huống, mô hình lãnh đạo phục vụ, chuyển đổi từ chuyên gia sang quản lý.',
    trainerId: 'trn-1',
    durationHours: 8,
    expectedDate: '2026-06-10',
    actualDate: '2026-06-10',
    trainingType: 'Offline',
    location: 'Innovation Hall',
    passingScore: 75,
    status: 'Completed',
    orderIndex: 1
  },
  {
    id: 'mod-1-2',
    programId: 'prg-1',
    code: 'LDP-M2',
    title: 'Module 2: High-Impact Communication & Influence',
    objective: 'Làm chủ nghệ thuật giao tiếp tạo động lực, phản hồi mang tính xây dựng và thuyết phục các bên liên quan.',
    content: 'Giao tiếp 360 độ, kỹ năng lắng nghe thấu cảm, xử lý mâu thuẫn nội bộ, phương pháp truyền cảm hứng.',
    trainerId: 'trn-1',
    durationHours: 8,
    expectedDate: '2026-06-25',
    actualDate: '2026-06-25',
    trainingType: 'Hybrid',
    location: 'Innovation Hall & Zoom',
    passingScore: 75,
    status: 'Completed',
    orderIndex: 2
  },
  {
    id: 'mod-1-3',
    programId: 'prg-1',
    code: 'LDP-M3',
    title: 'Module 3: Coaching & Mentoring for Excellence',
    objective: 'Ứng dụng mô hình GROW và kỹ thuật đặt câu hỏi quyền năng để phát triển tiềm năng nhân viên.',
    content: 'Kèm cặp nhân viên mới, cố vấn nhân sự kế thừa, lắng nghe đa tầng, thực hành đóng vai coaching 1-on-1.',
    trainerId: 'trn-1',
    durationHours: 12,
    expectedDate: '2026-07-20',
    actualDate: '2026-07-22',
    trainingType: 'Offline',
    location: 'Innovation Hall',
    passingScore: 75,
    status: 'Completed',
    orderIndex: 3
  },
  {
    id: 'mod-1-4',
    programId: 'prg-1',
    code: 'LDP-M4',
    title: 'Module 4: Strategic Problem Solving & Decision Making',
    objective: 'Phương pháp phân tích nguyên nhân gốc rễ (5 Whys, Ishikawa) và ra quyết định trong bối cảnh mơ hồ.',
    content: 'Khung phân tích dữ liệu kinh doanh, tư duy hệ thống, quản trị rủi ro và ra quyết định dưới áp lực thời gian.',
    trainerId: 'trn-1',
    durationHours: 8,
    expectedDate: '2026-08-15',
    trainingType: 'Offline',
    location: 'Innovation Hall',
    passingScore: 75,
    status: 'In Progress',
    orderIndex: 4
  },
  {
    id: 'mod-1-5',
    programId: 'prg-1',
    code: 'LDP-M5',
    title: 'Module 5: Performance Management & OKR Execution',
    objective: 'Thiết lập mục tiêu thách thức OKR, đánh giá hiệu suất minh bạch và đãi ngộ công bằng.',
    content: 'Quy trình đánh giá hiệu suất liên tục, xử lý nhân viên dưới chuẩn, xây dựng kế hoạch cải thiện cá nhân (PIP).',
    trainerId: 'trn-1',
    durationHours: 8,
    expectedDate: '2026-09-15',
    trainingType: 'Offline',
    location: 'Innovation Hall',
    passingScore: 75,
    status: 'Scheduled',
    orderIndex: 5
  },

  // Program 2: AI & Cloud (4 modules)
  {
    id: 'mod-2-1',
    programId: 'prg-2',
    code: 'AIC-M1',
    title: 'Module 1: Cloud-Native Microservices Architecture',
    objective: 'Thiết kế hệ thống phân tán chịu lỗi, containerization với Kubernetes và API Gateway patterns.',
    content: 'Docker & K8s patterns, Service Mesh, gRPC, Distributed Caching & Database Sharding.',
    trainerId: 'trn-3',
    durationHours: 12,
    expectedDate: '2026-07-15',
    actualDate: '2026-07-16',
    trainingType: 'Online',
    location: 'Virtual Classroom 1',
    passingScore: 70,
    status: 'Completed',
    orderIndex: 1
  },
  {
    id: 'mod-2-2',
    programId: 'prg-2',
    code: 'AIC-M2',
    title: 'Module 2: Generative AI & LLM Systems Integration',
    objective: 'Tích hợp Gemini API, xây dựng RAG pipeline, function calling và tối ưu context window.',
    content: 'Gemini SDK best practices, Embeddings & Vector DBs, Prompt Engineering, Guardrails & Token Cost.',
    trainerId: 'trn-3',
    durationHours: 16,
    expectedDate: '2026-08-10',
    actualDate: '2026-08-12',
    trainingType: 'Hybrid',
    location: 'Tech Lab Floor 8',
    passingScore: 70,
    status: 'In Progress',
    orderIndex: 2
  },
  {
    id: 'mod-2-3',
    programId: 'prg-2',
    code: 'AIC-M3',
    title: 'Module 3: Modern React Architecture & Performance',
    objective: 'Xây dựng frontend quy mô lớn, state management, SSR và web performance optimization.',
    content: 'React 19 Server Actions, Micro-frontends, Render tree profiling, Web Vitals optimization.',
    trainerId: 'trn-3',
    durationHours: 12,
    expectedDate: '2026-09-05',
    trainingType: 'Online',
    location: 'Virtual Lab',
    passingScore: 70,
    status: 'Scheduled',
    orderIndex: 3
  },
  {
    id: 'mod-2-4',
    programId: 'prg-2',
    code: 'AIC-M4',
    title: 'Module 4: DevSecOps & Cloud Security Hardening',
    objective: 'Triển khai CI/CD pipeline tự động, quét mã bảo mật SAST/DAST và zero-trust IAM.',
    content: 'GitHub Actions pipelines, Terraform IAC, Vault Secrets, Cloud Security Posture Management.',
    trainerId: 'trn-3',
    durationHours: 10,
    expectedDate: '2026-10-02',
    trainingType: 'Online',
    location: 'Virtual Lab',
    passingScore: 70,
    status: 'Scheduled',
    orderIndex: 4
  },

  // Program 3: Sales Mastery (4 modules - Completed)
  {
    id: 'mod-3-1',
    programId: 'prg-3',
    code: 'SLM-M1',
    title: 'Module 1: Consultative B2B Selling Methodology',
    objective: 'Quy trình xác định chân dung khách hàng ICP và đặt câu hỏi khai thác nhu cầu theo mô hình SPIN.',
    content: 'SPIN selling framework, Persona mapping, Whitepaper leverage, Qualification criteria BANT.',
    trainerId: 'trn-4',
    durationHours: 8,
    expectedDate: '2026-05-18',
    actualDate: '2026-05-18',
    trainingType: 'Offline',
    location: 'Phòng Hội Thảo B2B',
    passingScore: 70,
    status: 'Completed',
    orderIndex: 1
  },
  {
    id: 'mod-3-2',
    programId: 'prg-3',
    code: 'SLM-M2',
    title: 'Module 2: High-Stakes Commercial Negotiation',
    objective: 'Kỹ thuật đàm phán hợp đồng lớn, giải quyết mâu thuẫn về giá và giữ vững biên lợi nhuận.',
    content: 'BATNA, ZOPA, Trade-off matrix, Xử lý phản đối về giá, Chốt deal win-win.',
    trainerId: 'trn-4',
    durationHours: 8,
    expectedDate: '2026-06-12',
    actualDate: '2026-06-12',
    trainingType: 'Offline',
    location: 'Phòng Hội Thảo B2B',
    passingScore: 70,
    status: 'Completed',
    orderIndex: 2
  },
  {
    id: 'mod-3-3',
    programId: 'prg-3',
    code: 'SLM-M3',
    title: 'Module 3: Strategic Key Account Management (KAM)',
    objective: 'Xây dựng lộ trình phát triển tài khoản chiến lược, up-sell và cross-sell bền vững.',
    content: 'Account planning, Stakeholder mapping, Quarterly Business Review (QBR), Churn prevention.',
    trainerId: 'trn-4',
    durationHours: 8,
    expectedDate: '2026-07-10',
    actualDate: '2026-07-10',
    trainingType: 'Offline',
    location: 'Phòng Hội Thảo B2B',
    passingScore: 70,
    status: 'Completed',
    orderIndex: 3
  },
  {
    id: 'mod-3-4',
    programId: 'prg-3',
    code: 'SLM-M4',
    title: 'Module 4: Sales Analytics & CRM Funnel Optimization',
    objective: 'Phân tích dữ liệu phễu bán hàng, dự báo doanh thu và tự động hóa quy trình CRM.',
    content: 'Sales velocity, Conversion rate optimization, Pipeline forecasting, CRM dashboards.',
    trainerId: 'trn-4',
    durationHours: 8,
    expectedDate: '2026-08-15',
    actualDate: '2026-08-15',
    trainingType: 'Offline',
    location: 'Phòng Hội Thảo B2B',
    passingScore: 70,
    status: 'Completed',
    orderIndex: 4
  },

  // Program 4: Onboarding (4 modules)
  {
    id: 'mod-4-1',
    programId: 'prg-4',
    code: 'ONB-M1',
    title: 'Module 1: Corporate Mission, Vision & Core Values',
    objective: 'Hiểu rõ lịch sử, định hướng chiến lược và 5 giá trị cốt lõi của công ty.',
    content: 'Sứ mệnh, tầm nhìn 2030, văn hóa chia sẻ và quy tắc ứng xử chuẩn mực.',
    trainerId: 'trn-2',
    durationHours: 4,
    expectedDate: '2026-08-05',
    actualDate: '2026-08-05',
    trainingType: 'Offline',
    location: 'Training Room A1',
    passingScore: 70,
    status: 'Completed',
    orderIndex: 1
  },
  {
    id: 'mod-4-2',
    programId: 'prg-4',
    code: 'ONB-M2',
    title: 'Module 2: Information Security & Data Compliance',
    objective: 'Nắm vững quy định bảo mật dữ liệu khách hàng (GDPR/ISO 27001), chống lừa đảo mạng.',
    content: 'Chính sách bảo mật mật khẩu, xử lý dữ liệu nhạy cảm, phòng chống Phishing và xử lý sự cố.',
    trainerId: 'trn-2',
    durationHours: 4,
    expectedDate: '2026-08-12',
    actualDate: '2026-08-12',
    trainingType: 'E-learning',
    location: 'E-learning Portal',
    passingScore: 80,
    status: 'Completed',
    orderIndex: 2
  },
  {
    id: 'mod-4-3',
    programId: 'prg-4',
    code: 'ONB-M3',
    title: 'Module 3: Agile Collaboration & Modern Workplace Tools',
    objective: 'Sử dụng thành thạo bộ công cụ giao tiếp Slack, Jira, Notion và quy trình Scrum nội bộ.',
    content: 'Sprint planning, Stand-up etiquette, Documentation standard, Quản lý tác vụ hiệu quả.',
    trainerId: 'trn-2',
    durationHours: 4,
    expectedDate: '2026-08-20',
    trainingType: 'Online',
    location: 'Zoom Room Onboarding',
    passingScore: 70,
    status: 'Scheduled',
    orderIndex: 3
  },
  {
    id: 'mod-4-4',
    programId: 'prg-4',
    code: 'ONB-M4',
    title: 'Module 4: Cross-Functional Teamwork & Project Delivery',
    objective: 'Phương pháp phối hợp hiệu quả giữa các bộ phận Kỹ thuật - Sản phẩm - Kinh doanh - Vận hành.',
    content: 'SLA giữa các phòng ban, giải quyết xung đột mục tiêu, case study bài học thực tế.',
    trainerId: 'trn-2',
    durationHours: 4,
    expectedDate: '2026-08-28',
    trainingType: 'Offline',
    location: 'Training Room A1',
    passingScore: 70,
    status: 'Scheduled',
    orderIndex: 4
  },

  // Program 5: Design Thinking (3 modules - Planned)
  {
    id: 'mod-5-1',
    programId: 'prg-5',
    code: 'DT-M1',
    title: 'Module 1: User Research & Empathy Mapping',
    objective: 'Thực hành phỏng vấn sâu người dùng và xây dựng Empathy Map để tìm insights ẩn giấu.',
    content: 'Nghiên cứu định tính, xây dựng Customer Journey Map, xác định Problem Statement (HMW).',
    trainerId: 'trn-5',
    durationHours: 8,
    expectedDate: '2026-09-08',
    trainingType: 'Offline',
    location: 'Design Studio Lab',
    passingScore: 70,
    status: 'Draft',
    orderIndex: 1
  },
  {
    id: 'mod-5-2',
    programId: 'prg-5',
    code: 'DT-M2',
    title: 'Module 2: Ideation & Rapid Interactive Prototyping',
    objective: 'Kỹ thuật bão não ý tưởng đột phá (Crazy 8s, SCAMPER) và chế tạo nguyên mẫu giấy/Figma.',
    content: 'Kỹ thuật tạo ý tưởng không phán xét, nguyên mẫu độ phân giải thấp, thử nghiệm nhanh.',
    trainerId: 'trn-5',
    durationHours: 12,
    expectedDate: '2026-09-25',
    trainingType: 'Offline',
    location: 'Design Studio Lab',
    passingScore: 70,
    status: 'Draft',
    orderIndex: 2
  },
  {
    id: 'mod-5-3',
    programId: 'prg-5',
    code: 'DT-M3',
    title: 'Module 3: Usability Testing & Product Validation Metrics',
    objective: 'Thiết kế kịch bản kiểm thử trải nghiệm người dùng và đo lường chỉ số SUS/NPS.',
    content: 'Kịch bản Usability Test, đo lường Task Success Rate, Time on Task, tổng hợp feedback vòng lặp.',
    trainerId: 'trn-5',
    durationHours: 8,
    expectedDate: '2026-10-15',
    trainingType: 'Hybrid',
    location: 'Design Studio & Remote Testing',
    passingScore: 70,
    status: 'Draft',
    orderIndex: 3
  }
];

export const initialSessions: TrainingSession[] = [
  // LDP Sessions
  {
    id: 'ses-1',
    programId: 'prg-1',
    moduleId: 'mod-1-1',
    trainerId: 'trn-1',
    title: 'Buổi 1: Khám phá Phong cách Lãnh đạo Bản thân',
    date: '2026-06-10',
    startTime: '08:30',
    endTime: '12:30',
    durationHours: 4,
    location: 'Innovation Hall',
    trainingType: 'Offline',
    status: 'Completed',
    notes: 'Học viên làm bài trắc nghiệm phong cách lãnh đạo DISC và chia sẻ kết quả.'
  },
  {
    id: 'ses-2',
    programId: 'prg-1',
    moduleId: 'mod-1-1',
    trainerId: 'trn-1',
    title: 'Buổi 2: Quản trị Bản thân & Lãnh đạo theo Tình huống',
    date: '2026-06-10',
    startTime: '13:30',
    endTime: '17:30',
    durationHours: 4,
    location: 'Innovation Hall',
    trainingType: 'Offline',
    status: 'Completed',
    notes: 'Bài tập nhóm áp dụng mô hình Hersey-Blanchard vào tình huống thực tế.'
  },
  {
    id: 'ses-3',
    programId: 'prg-1',
    moduleId: 'mod-1-2',
    trainerId: 'trn-1',
    title: 'Buổi 3: Giao tiếp Thuyết phục & Lắng nghe Thấu cảm',
    date: '2026-06-25',
    startTime: '08:30',
    endTime: '12:30',
    durationHours: 4,
    location: 'Innovation Hall & Zoom',
    trainingType: 'Hybrid',
    status: 'Completed',
    notes: 'Thực hành các kỹ thuật lắng nghe 3 cấp độ.'
  },
  {
    id: 'ses-4',
    programId: 'prg-1',
    moduleId: 'mod-1-2',
    trainerId: 'trn-1',
    title: 'Buổi 4: Phản hồi Xây dựng & Hóa giải Bất đồng',
    date: '2026-06-25',
    startTime: '13:30',
    endTime: '17:30',
    durationHours: 4,
    location: 'Innovation Hall & Zoom',
    trainingType: 'Hybrid',
    status: 'Completed',
    notes: 'Đóng vai thực tế tình huống phản hồi nhân viên khó tính.'
  },
  {
    id: 'ses-5',
    programId: 'prg-1',
    moduleId: 'mod-1-3',
    trainerId: 'trn-1',
    title: 'Buổi 5: Mô hình GROW & Kỹ thuật Đặt câu hỏi',
    date: '2026-07-22',
    startTime: '08:30',
    endTime: '17:30',
    durationHours: 8,
    location: 'Innovation Hall',
    trainingType: 'Offline',
    status: 'Completed',
    notes: 'Thực hành mô phỏng 1-on-1 coaching trực tiếp có ghi âm phân tích.'
  },
  {
    id: 'ses-6',
    programId: 'prg-1',
    moduleId: 'mod-1-3',
    trainerId: 'trn-1',
    title: 'Buổi 6: Thực hành Kèm cặp & Đánh giá Ca thực tế',
    date: '2026-07-23',
    startTime: '08:30',
    endTime: '12:30',
    durationHours: 4,
    location: 'Innovation Hall',
    trainingType: 'Offline',
    status: 'Completed',
    notes: 'Chuyên gia phản hồi chi tiết cho từng cặp học viên.'
  },
  {
    id: 'ses-7',
    programId: 'prg-1',
    moduleId: 'mod-1-4',
    trainerId: 'trn-1',
    title: 'Buổi 7: Phương pháp Phân tích Nguyên nhân Gốc rễ',
    date: '2026-08-18',
    startTime: '09:00',
    endTime: '13:00',
    durationHours: 4,
    location: 'Innovation Hall',
    trainingType: 'Offline',
    status: 'Scheduled',
    notes: 'Chuẩn bị case study thực tế từ từng phòng ban.'
  },
  {
    id: 'ses-8',
    programId: 'prg-1',
    moduleId: 'mod-1-4',
    trainerId: 'trn-1',
    title: 'Buổi 8: Ra Quyết định Chiến lược & Quản trị Rủi ro',
    date: '2026-08-19',
    startTime: '13:30',
    endTime: '17:30',
    durationHours: 4,
    location: 'Innovation Hall',
    trainingType: 'Offline',
    status: 'Scheduled',
    notes: 'Thực hành ma trận quyết định Eisenhower và Pugh matrix.'
  },

  // AI Cloud Sessions
  {
    id: 'ses-9',
    programId: 'prg-2',
    moduleId: 'mod-2-1',
    trainerId: 'trn-3',
    title: 'Buổi 1: Kubernetes Microservices Design Patterns',
    date: '2026-07-16',
    startTime: '09:00',
    endTime: '15:00',
    durationHours: 6,
    location: 'Virtual Classroom 1',
    trainingType: 'Online',
    status: 'Completed',
    notes: 'Hands-on lab triển khai cluster K8s và config ingress.'
  },
  {
    id: 'ses-10',
    programId: 'prg-2',
    moduleId: 'mod-2-1',
    trainerId: 'trn-3',
    title: 'Buổi 2: Distributed Data & Event-Driven Architecture',
    date: '2026-07-17',
    startTime: '09:00',
    endTime: '15:00',
    durationHours: 6,
    location: 'Virtual Classroom 1',
    trainingType: 'Online',
    status: 'Completed',
    notes: 'Thực hành Kafka event sourcing và CQRS pattern.'
  },
  {
    id: 'ses-11',
    programId: 'prg-2',
    moduleId: 'mod-2-2',
    trainerId: 'trn-3',
    title: 'Buổi 3: Gemini SDK & Vector Embeddings Deep Dive',
    date: '2026-08-12',
    startTime: '08:30',
    endTime: '16:30',
    durationHours: 8,
    location: 'Tech Lab Floor 8',
    trainingType: 'Hybrid',
    status: 'Completed',
    notes: 'Tích hợp Gemini 3.7 Flash và xây dựng server-side RAG.'
  },
  {
    id: 'ses-12',
    programId: 'prg-2',
    moduleId: 'mod-2-2',
    trainerId: 'trn-3',
    title: 'Buổi 4: AI Agents, Tool Calling & Context Caching',
    date: '2026-08-14',
    startTime: '08:30',
    endTime: '16:30',
    durationHours: 8,
    location: 'Tech Lab Floor 8',
    trainingType: 'Hybrid',
    status: 'Scheduled',
    notes: 'Xây dựng multi-agent workflow với Google GenAI SDK.'
  },

  // Sales Mastery Sessions (All Completed)
  {
    id: 'ses-13',
    programId: 'prg-3',
    moduleId: 'mod-3-1',
    trainerId: 'trn-4',
    title: 'Buổi 1: SPIN Selling Framework & Khai thác Nhu cầu',
    date: '2026-05-18',
    startTime: '08:30',
    endTime: '16:30',
    durationHours: 8,
    location: 'Phòng Hội Thảo B2B',
    trainingType: 'Offline',
    status: 'Completed',
    notes: 'Huấn luyện kỹ năng đặt câu hỏi Situation - Problem - Implication - Need-payoff.'
  },
  {
    id: 'ses-14',
    programId: 'prg-3',
    moduleId: 'mod-3-2',
    trainerId: 'trn-4',
    title: 'Buổi 2: Đàm phán Hợp đồng Chiến lược & Xử lý Giá',
    date: '2026-06-12',
    startTime: '08:30',
    endTime: '16:30',
    durationHours: 8,
    location: 'Phòng Hội Thảo B2B',
    trainingType: 'Offline',
    status: 'Completed',
    notes: 'Đóng vai đàm phán hợp đồng 2 tỷ VNĐ với ban giám khảo khó tính.'
  },
  {
    id: 'ses-15',
    programId: 'prg-3',
    moduleId: 'mod-3-3',
    trainerId: 'trn-4',
    title: 'Buổi 3: Quản lý Khách hàng Trọng điểm (KAM)',
    date: '2026-07-10',
    startTime: '08:30',
    endTime: '16:30',
    durationHours: 8,
    location: 'Phòng Hội Thảo B2B',
    trainingType: 'Offline',
    status: 'Completed',
    notes: 'Xây dựng kế hoạch tài khoản chiến lược cho top 10 khách hàng lớn nhất.'
  },
  {
    id: 'ses-16',
    programId: 'prg-3',
    moduleId: 'mod-3-4',
    trainerId: 'trn-4',
    title: 'Buổi 4: Tối ưu Phễu Doanh thu & Quản trị CRM',
    date: '2026-08-15',
    startTime: '08:30',
    endTime: '16:30',
    durationHours: 8,
    location: 'Phòng Hội Thảo B2B',
    trainingType: 'Offline',
    status: 'Completed',
    notes: 'Tổng kết kết quả, trao chứng chỉ cho học viên hoàn thành xuất sắc.'
  },

  // Onboarding Sessions
  {
    id: 'ses-17',
    programId: 'prg-4',
    moduleId: 'mod-4-1',
    trainerId: 'trn-2',
    title: 'Buổi 1: Định hướng Hội nhập & Giá trị Cốt lõi',
    date: '2026-08-05',
    startTime: '08:30',
    endTime: '12:30',
    durationHours: 4,
    location: 'Training Room A1',
    trainingType: 'Offline',
    status: 'Completed',
    notes: 'Giới thiệu ban lãnh đạo và các giá trị văn hóa tổ chức.'
  },
  {
    id: 'ses-18',
    programId: 'prg-4',
    moduleId: 'mod-4-2',
    trainerId: 'trn-2',
    title: 'Buổi 2: Bảo mật Thông tin & Tuân thủ Dữ liệu',
    date: '2026-08-12',
    startTime: '13:30',
    endTime: '17:30',
    durationHours: 4,
    location: 'E-learning Portal',
    trainingType: 'E-learning',
    status: 'Completed',
    notes: '100% học viên hoàn thành bài kiểm tra an ninh thông tin.'
  },
  {
    id: 'ses-19',
    programId: 'prg-4',
    moduleId: 'mod-4-3',
    trainerId: 'trn-2',
    title: 'Buổi 3: Công cụ Làm việc Agile & Quy chuẩn Giao tiếp',
    date: '2026-08-20',
    startTime: '09:00',
    endTime: '13:00',
    durationHours: 4,
    location: 'Zoom Room Onboarding',
    trainingType: 'Online',
    status: 'Scheduled',
    notes: 'Thực hành tạo Jira task và viết PRD trên Notion.'
  },
  {
    id: 'ses-20',
    programId: 'prg-4',
    moduleId: 'mod-4-4',
    trainerId: 'trn-2',
    title: 'Buổi 4: Tinh thần Đồng đội & Phối hợp Liên chức năng',
    date: '2026-08-28',
    startTime: '08:30',
    endTime: '12:30',
    durationHours: 4,
    location: 'Training Room A1',
    trainingType: 'Offline',
    status: 'Scheduled',
    notes: 'Mini hackathon giao thoa giữa Tech - Biz - Design.'
  }
];

// Generate 100+ enrollments across the 5 programs
export const initialEnrollments: Enrollment[] = [
  // LDP: 18 trainees (Leads from Eng, Sales, Product, HR, Finance)
  ...['emp-01', 'emp-03', 'emp-04', 'emp-16', 'emp-17', 'emp-24', 'emp-25', 'emp-28', 'emp-34', 'emp-36', 'emp-37', 'emp-38', 'emp-42', 'emp-43', 'emp-45', 'emp-48', 'emp-09', 'emp-10'].map((traineeId, idx) => ({
    id: `enr-ldp-${idx + 1}`,
    programId: 'prg-1',
    traineeId,
    enrolledAt: '2026-05-20',
    status: 'In Progress' as const,
    certificateIssued: false
  })),

  // AI & Cloud: 15 trainees (Engineers & QA)
  ...['emp-01', 'emp-02', 'emp-03', 'emp-04', 'emp-05', 'emp-06', 'emp-07', 'emp-08', 'emp-09', 'emp-10', 'emp-11', 'emp-12', 'emp-13', 'emp-14', 'emp-15'].map((traineeId, idx) => ({
    id: `enr-aic-${idx + 1}`,
    programId: 'prg-2',
    traineeId,
    enrolledAt: '2026-06-20',
    status: 'In Progress' as const,
    certificateIssued: false
  })),

  // Sales Mastery: 12 trainees (Sales & Marketing team)
  ...['emp-24', 'emp-25', 'emp-26', 'emp-27', 'emp-28', 'emp-29', 'emp-30', 'emp-31', 'emp-32', 'emp-33', 'emp-34', 'emp-35'].map((traineeId, idx) => ({
    id: `enr-slm-${idx + 1}`,
    programId: 'prg-3',
    traineeId,
    enrolledAt: '2026-05-01',
    status: 'Completed' as const,
    certificateIssued: true
  })),

  // Onboarding Q3: 16 new trainees
  ...['emp-05', 'emp-08', 'emp-12', 'emp-15', 'emp-20', 'emp-21', 'emp-31', 'emp-40', 'emp-41', 'emp-46', 'emp-47', 'emp-49', 'emp-50', 'emp-22', 'emp-23', 'emp-11'].map((traineeId, idx) => ({
    id: `enr-onb-${idx + 1}`,
    programId: 'prg-4',
    traineeId,
    enrolledAt: '2026-07-28',
    status: 'In Progress' as const,
    certificateIssued: false
  })),

  // Design Thinking: 10 trainees
  ...['emp-36', 'emp-37', 'emp-38', 'emp-39', 'emp-40', 'emp-41', 'emp-42', 'emp-02', 'emp-08', 'emp-27'].map((traineeId, idx) => ({
    id: `enr-dt-${idx + 1}`,
    programId: 'prg-5',
    traineeId,
    enrolledAt: '2026-08-05',
    status: 'Enrolled' as const,
    certificateIssued: false
  }))
];

// Attendance Records for completed sessions
export const initialAttendance: AttendanceRecord[] = [
  // Ses-1 (LDP Buổi 1)
  { id: 'att-1-1', sessionId: 'ses-1', traineeId: 'emp-01', status: 'Present', checkInTime: '08:25', updatedAt: '2026-06-10' },
  { id: 'att-1-2', sessionId: 'ses-1', traineeId: 'emp-03', status: 'Present', checkInTime: '08:28', updatedAt: '2026-06-10' },
  { id: 'att-1-3', sessionId: 'ses-1', traineeId: 'emp-04', status: 'Present', checkInTime: '08:20', updatedAt: '2026-06-10' },
  { id: 'att-1-4', sessionId: 'ses-1', traineeId: 'emp-16', status: 'Present', checkInTime: '08:15', updatedAt: '2026-06-10' },
  { id: 'att-1-5', sessionId: 'ses-1', traineeId: 'emp-17', status: 'Present', checkInTime: '08:22', updatedAt: '2026-06-10' },
  { id: 'att-1-6', sessionId: 'ses-1', traineeId: 'emp-24', status: 'Present', checkInTime: '08:30', updatedAt: '2026-06-10' },
  { id: 'att-1-7', sessionId: 'ses-1', traineeId: 'emp-25', status: 'Present', checkInTime: '08:25', updatedAt: '2026-06-10' },
  { id: 'att-1-8', sessionId: 'ses-1', traineeId: 'emp-28', status: 'Late', checkInTime: '08:45', notes: 'Kẹt xe tuyến đường Giải Phóng', updatedAt: '2026-06-10' },
  { id: 'att-1-9', sessionId: 'ses-1', traineeId: 'emp-34', status: 'Present', checkInTime: '08:20', updatedAt: '2026-06-10' },
  { id: 'att-1-10', sessionId: 'ses-1', traineeId: 'emp-36', status: 'Present', checkInTime: '08:25', updatedAt: '2026-06-10' },
  { id: 'att-1-11', sessionId: 'ses-1', traineeId: 'emp-37', status: 'Present', checkInTime: '08:24', updatedAt: '2026-06-10' },
  { id: 'att-1-12', sessionId: 'ses-1', traineeId: 'emp-38', status: 'Present', checkInTime: '08:27', updatedAt: '2026-06-10' },
  { id: 'att-1-13', sessionId: 'ses-1', traineeId: 'emp-42', status: 'Excused', notes: 'Bận release phiên bản app', updatedAt: '2026-06-10' },
  { id: 'att-1-14', sessionId: 'ses-1', traineeId: 'emp-43', status: 'Present', checkInTime: '08:20', updatedAt: '2026-06-10' },
  { id: 'att-1-15', sessionId: 'ses-1', traineeId: 'emp-45', status: 'Present', checkInTime: '08:29', updatedAt: '2026-06-10' },
  { id: 'att-1-16', sessionId: 'ses-1', traineeId: 'emp-48', status: 'Present', checkInTime: '08:18', updatedAt: '2026-06-10' },
  { id: 'att-1-17', sessionId: 'ses-1', traineeId: 'emp-09', status: 'Present', checkInTime: '08:22', updatedAt: '2026-06-10' },
  { id: 'att-1-18', sessionId: 'ses-1', traineeId: 'emp-10', status: 'Absent', notes: 'Không có lý do', updatedAt: '2026-06-10' },

  // Ses-2 (LDP Buổi 2)
  { id: 'att-2-1', sessionId: 'ses-2', traineeId: 'emp-01', status: 'Present', checkInTime: '13:25', updatedAt: '2026-06-10' },
  { id: 'att-2-2', sessionId: 'ses-2', traineeId: 'emp-03', status: 'Present', checkInTime: '13:28', updatedAt: '2026-06-10' },
  { id: 'att-2-3', sessionId: 'ses-2', traineeId: 'emp-04', status: 'Present', checkInTime: '13:20', updatedAt: '2026-06-10' },
  { id: 'att-2-4', sessionId: 'ses-2', traineeId: 'emp-16', status: 'Present', checkInTime: '13:15', updatedAt: '2026-06-10' },
  { id: 'att-2-5', sessionId: 'ses-2', traineeId: 'emp-17', status: 'Present', checkInTime: '13:22', updatedAt: '2026-06-10' },
  { id: 'att-2-6', sessionId: 'ses-2', traineeId: 'emp-24', status: 'Present', checkInTime: '13:30', updatedAt: '2026-06-10' },
  { id: 'att-2-7', sessionId: 'ses-2', traineeId: 'emp-25', status: 'Present', checkInTime: '13:25', updatedAt: '2026-06-10' },
  { id: 'att-2-8', sessionId: 'ses-2', traineeId: 'emp-28', status: 'Present', checkInTime: '13:20', updatedAt: '2026-06-10' },
  { id: 'att-2-9', sessionId: 'ses-2', traineeId: 'emp-34', status: 'Present', checkInTime: '13:20', updatedAt: '2026-06-10' },
  { id: 'att-2-10', sessionId: 'ses-2', traineeId: 'emp-36', status: 'Present', checkInTime: '13:25', updatedAt: '2026-06-10' },
  { id: 'att-2-11', sessionId: 'ses-2', traineeId: 'emp-37', status: 'Present', checkInTime: '13:24', updatedAt: '2026-06-10' },
  { id: 'att-2-12', sessionId: 'ses-2', traineeId: 'emp-38', status: 'Present', checkInTime: '13:27', updatedAt: '2026-06-10' },
  { id: 'att-2-13', sessionId: 'ses-2', traineeId: 'emp-42', status: 'Present', checkInTime: '13:25', updatedAt: '2026-06-10' },
  { id: 'att-2-14', sessionId: 'ses-2', traineeId: 'emp-43', status: 'Present', checkInTime: '13:20', updatedAt: '2026-06-10' },
  { id: 'att-2-15', sessionId: 'ses-2', traineeId: 'emp-45', status: 'Present', checkInTime: '13:29', updatedAt: '2026-06-10' },
  { id: 'att-2-16', sessionId: 'ses-2', traineeId: 'emp-48', status: 'Present', checkInTime: '13:18', updatedAt: '2026-06-10' },
  { id: 'att-2-17', sessionId: 'ses-2', traineeId: 'emp-09', status: 'Present', checkInTime: '13:22', updatedAt: '2026-06-10' },
  { id: 'att-2-18', sessionId: 'ses-2', traineeId: 'emp-10', status: 'Present', checkInTime: '13:30', updatedAt: '2026-06-10' },

  // Ses-9 (AI Cloud Buổi 1)
  { id: 'att-9-1', sessionId: 'ses-9', traineeId: 'emp-01', status: 'Present', checkInTime: '08:55', updatedAt: '2026-07-16' },
  { id: 'att-9-2', sessionId: 'ses-9', traineeId: 'emp-02', status: 'Present', checkInTime: '08:58', updatedAt: '2026-07-16' },
  { id: 'att-9-3', sessionId: 'ses-9', traineeId: 'emp-03', status: 'Present', checkInTime: '08:50', updatedAt: '2026-07-16' },
  { id: 'att-9-4', sessionId: 'ses-9', traineeId: 'emp-04', status: 'Present', checkInTime: '08:52', updatedAt: '2026-07-16' },
  { id: 'att-9-5', sessionId: 'ses-9', traineeId: 'emp-05', status: 'Present', checkInTime: '08:45', updatedAt: '2026-07-16' },
  { id: 'att-9-6', sessionId: 'ses-9', traineeId: 'emp-06', status: 'Present', checkInTime: '08:59', updatedAt: '2026-07-16' },
  { id: 'att-9-7', sessionId: 'ses-9', traineeId: 'emp-07', status: 'Late', checkInTime: '09:20', notes: 'Sự cố kết nối VPN', updatedAt: '2026-07-16' },
  { id: 'att-9-8', sessionId: 'ses-9', traineeId: 'emp-08', status: 'Present', checkInTime: '08:50', updatedAt: '2026-07-16' },
  { id: 'att-9-9', sessionId: 'ses-9', traineeId: 'emp-09', status: 'Present', checkInTime: '08:55', updatedAt: '2026-07-16' },
  { id: 'att-9-10', sessionId: 'ses-9', traineeId: 'emp-10', status: 'Present', checkInTime: '08:56', updatedAt: '2026-07-16' },
  { id: 'att-9-11', sessionId: 'ses-9', traineeId: 'emp-11', status: 'Present', checkInTime: '08:51', updatedAt: '2026-07-16' },
  { id: 'att-9-12', sessionId: 'ses-9', traineeId: 'emp-12', status: 'Excused', notes: 'Nghỉ ốm có đơn xác nhận', updatedAt: '2026-07-16' },
  { id: 'att-9-13', sessionId: 'ses-9', traineeId: 'emp-13', status: 'Present', checkInTime: '08:48', updatedAt: '2026-07-16' },
  { id: 'att-9-14', sessionId: 'ses-9', traineeId: 'emp-14', status: 'Present', checkInTime: '08:54', updatedAt: '2026-07-16' },
  { id: 'att-9-15', sessionId: 'ses-9', traineeId: 'emp-15', status: 'Present', checkInTime: '08:49', updatedAt: '2026-07-16' }
];

// Helper to calculate score
export const calculateFinalScore = (
  pre: number, 
  post: number, 
  assignment: number, 
  practical: number, 
  weights: { preTestWeight: number; postTestWeight: number; assignmentWeight: number; practicalWeight: number }
): number => {
  const sum = (pre * weights.preTestWeight) + 
              (post * weights.postTestWeight) + 
              (assignment * weights.assignmentWeight) + 
              (practical * weights.practicalWeight);
  return Math.round(sum * 10) / 10;
};

// Initial training results across modules
export const initialResults: TrainingResult[] = [
  // LDP Module 1 (18 results)
  {
    id: 'res-ldp-1-1',
    programId: 'prg-1',
    moduleId: 'mod-1-1',
    traineeId: 'emp-01',
    preTestScore: 65,
    postTestScore: 92,
    assignmentScore: 88,
    practicalScore: 90,
    finalScore: 85.2,
    passingScore: 75,
    status: 'Pass',
    trainerEvaluation: 'Nắm vững tư duy lãnh đạo tình huống, đóng vai xuất sắc.',
    gradedAt: '2026-06-15',
    gradedBy: 'TS. Nguyễn Hữu Dũng'
  },
  {
    id: 'res-ldp-1-2',
    programId: 'prg-1',
    moduleId: 'mod-1-1',
    traineeId: 'emp-03',
    preTestScore: 55,
    postTestScore: 85,
    assignmentScore: 80,
    practicalScore: 85,
    finalScore: 79.0,
    passingScore: 75,
    status: 'Pass',
    trainerEvaluation: 'Chuyển biến tốt từ tư duy kỹ thuật sang quản lý con người.',
    gradedAt: '2026-06-15',
    gradedBy: 'TS. Nguyễn Hữu Dũng'
  },
  {
    id: 'res-ldp-1-3',
    programId: 'prg-1',
    moduleId: 'mod-1-1',
    traineeId: 'emp-04',
    preTestScore: 70,
    postTestScore: 95,
    assignmentScore: 90,
    practicalScore: 92,
    finalScore: 88.6,
    passingScore: 75,
    status: 'Pass',
    trainerEvaluation: 'Khả năng quan sát tinh tế, tư duy phản biện vững vàng.',
    gradedAt: '2026-06-15',
    gradedBy: 'TS. Nguyễn Hữu Dũng'
  },
  {
    id: 'res-ldp-1-4',
    programId: 'prg-1',
    moduleId: 'mod-1-1',
    traineeId: 'emp-16',
    preTestScore: 80,
    postTestScore: 96,
    assignmentScore: 95,
    practicalScore: 95,
    finalScore: 92.3,
    passingScore: 75,
    status: 'Pass',
    trainerEvaluation: 'Học viên tiêu biểu, đóng góp tích cực vào thảo luận nhóm.',
    gradedAt: '2026-06-15',
    gradedBy: 'TS. Nguyễn Hữu Dũng'
  },
  {
    id: 'res-ldp-1-5',
    programId: 'prg-1',
    moduleId: 'mod-1-1',
    traineeId: 'emp-24',
    preTestScore: 75,
    postTestScore: 90,
    assignmentScore: 85,
    practicalScore: 95,
    finalScore: 87.5,
    passingScore: 75,
    status: 'Pass',
    trainerEvaluation: 'Kỹ năng truyền lửa và tạo động lực xuất sắc.',
    gradedAt: '2026-06-15',
    gradedBy: 'TS. Nguyễn Hữu Dũng'
  },
  {
    id: 'res-ldp-1-6',
    programId: 'prg-1',
    moduleId: 'mod-1-1',
    traineeId: 'emp-10',
    preTestScore: 45,
    postTestScore: 65,
    assignmentScore: 60,
    practicalScore: 68,
    finalScore: 60.9,
    passingScore: 75,
    status: 'Fail',
    trainerEvaluation: 'Vắng 1 buổi học quan trọng, cần bổ sung bài tập kèm cặp thêm.',
    gradedAt: '2026-06-15',
    gradedBy: 'TS. Nguyễn Hữu Dũng'
  },
  {
    id: 'res-ldp-1-7',
    programId: 'prg-1',
    moduleId: 'mod-1-1',
    traineeId: 'emp-42',
    preTestScore: 60,
    postTestScore: 78,
    assignmentScore: 75,
    practicalScore: 76,
    finalScore: 73.2,
    passingScore: 75,
    status: 'Fail',
    trainerEvaluation: 'Điểm tổng hợp 73.2/100, sát ngưỡng đạt (75). Đề xuất làm thêm bài tập tình huống.',
    gradedAt: '2026-06-15',
    gradedBy: 'TS. Nguyễn Hữu Dũng'
  },

  // Sales Mastery Module 1 (12 results - High pass)
  ...['emp-24', 'emp-25', 'emp-26', 'emp-27', 'emp-28', 'emp-29', 'emp-30', 'emp-31', 'emp-32', 'emp-33', 'emp-34', 'emp-35'].map((traineeId, idx) => {
    const scores = [
      { pre: 70, post: 95, asg: 90, prac: 95, eval: 'Rất xuất sắc.' },
      { pre: 65, post: 90, asg: 85, prac: 88, eval: 'Áp dụng tốt phương pháp SPIN.' },
      { pre: 60, post: 85, asg: 80, prac: 85, eval: 'Tiến bộ vượt bậc.' },
      { pre: 75, post: 92, asg: 88, prac: 90, eval: 'Sáng tạo trong lập kế hoạch tiếp cận khách hàng.' },
      { pre: 70, post: 88, asg: 82, prac: 86, eval: 'Xử lý phản đối nhanh nhạy.' },
      { pre: 55, post: 80, asg: 85, prac: 82, eval: 'Hiểu rõ chân dung khách hàng B2B.' },
      { pre: 80, post: 98, asg: 95, prac: 96, eval: 'Khả năng chốt thương vụ lớn tuyệt vời.' },
      { pre: 50, post: 75, asg: 78, prac: 75, eval: 'Đạt chuẩn yêu cầu cơ bản.' },
      { pre: 65, post: 85, asg: 80, prac: 85, eval: 'Tư vấn kỹ thuật giải pháp tốt.' },
      { pre: 60, post: 82, asg: 80, prac: 80, eval: 'Nắm chắc phễu bán hàng.' },
      { pre: 75, post: 90, asg: 90, prac: 92, eval: 'Định vị thương hiệu vững chắc.' },
      { pre: 70, post: 88, asg: 85, prac: 87, eval: 'Quản lý tài khoản khách hàng chuẩn mực.' }
    ][idx];
    const finalScore = calculateFinalScore(scores.pre, scores.post, scores.asg, scores.prac, defaultWeights);
    return {
      id: `res-slm-1-${idx + 1}`,
      programId: 'prg-3',
      moduleId: 'mod-3-1',
      traineeId,
      preTestScore: scores.pre,
      postTestScore: scores.post,
      assignmentScore: scores.asg,
      practicalScore: scores.prac,
      finalScore,
      passingScore: 70,
      status: finalScore >= 70 ? ('Pass' as const) : ('Fail' as const),
      trainerEvaluation: scores.eval,
      gradedAt: '2026-05-25',
      gradedBy: 'Lê Hoàng Nam (Head of Sales)'
    };
  }),

  // AI & Cloud Module 1 (15 results)
  ...['emp-01', 'emp-02', 'emp-03', 'emp-04', 'emp-05', 'emp-06', 'emp-07', 'emp-08', 'emp-09', 'emp-10', 'emp-11', 'emp-12', 'emp-13', 'emp-14', 'emp-15'].map((traineeId, idx) => {
    const isSpecial = idx === 4 || idx === 12; // top engineers
    const isStruggling = idx === 11; // emp-12 missed class
    const pre = isSpecial ? 85 : (isStruggling ? 40 : 60 + (idx % 4) * 5);
    const post = isSpecial ? 98 : (isStruggling ? 58 : 80 + (idx % 4) * 4);
    const asg = isSpecial ? 95 : (isStruggling ? 65 : 75 + (idx % 5) * 3);
    const prac = isSpecial ? 100 : (isStruggling ? 60 : 80 + (idx % 3) * 5);
    const finalScore = calculateFinalScore(pre, post, asg, prac, defaultWeights);
    return {
      id: `res-aic-1-${idx + 1}`,
      programId: 'prg-2',
      moduleId: 'mod-2-1',
      traineeId,
      preTestScore: pre,
      postTestScore: post,
      assignmentScore: asg,
      practicalScore: prac,
      finalScore,
      passingScore: 70,
      status: finalScore >= 70 ? ('Pass' as const) : ('Fail' as const),
      trainerEvaluation: isSpecial ? 'Kiến trúc K8s cực kỳ tối ưu, xử lý high-availability chuẩn mực.' : (isStruggling ? 'Cần hỗ trợ học bù buổi triển khai Service Mesh.' : 'Đạt yêu cầu kiến trúc Cloud Native.'),
      gradedAt: '2026-07-25',
      gradedBy: 'KTS. Vũ Đức Hoàng'
    };
  })
];

export const initialNotifications: NotificationAlert[] = [
  {
    id: 'ntf-1',
    type: 'program_delay',
    title: 'Cảnh báo tiến độ Chương trình LDP 2026',
    description: 'Chương trình "Leadership Development Program 2026" có Module 4 cần hoàn thành trong tuần này nhưng chưa chốt lịch học viên.',
    severity: 'high',
    targetId: 'prg-1',
    targetType: 'program',
    isRead: false,
    createdAt: '2026-08-12T10:00:00Z'
  },
  {
    id: 'ntf-2',
    type: 'trainee_at_risk',
    title: 'Học viên có nguy cơ không đạt: Ngô Bảo Long',
    description: 'Học viên Ngô Bảo Long (EMP010) có điểm Module 1 là 60.9 (dưới chuẩn 75) và vắng 1 buổi đào tạo.',
    severity: 'high',
    targetId: 'emp-10',
    targetType: 'trainee',
    isRead: false,
    createdAt: '2026-08-11T15:30:00Z'
  },
  {
    id: 'ntf-3',
    type: 'upcoming_session',
    title: 'Buổi đào tạo sắp diễn ra: AI Agents & Tool Calling',
    description: 'Buổi đào tạo thực hành Module 2 chương trình Full-Stack AI sẽ diễn ra vào ngày 14/08/2026 tại Tech Lab Tầng 8.',
    severity: 'medium',
    targetId: 'ses-12',
    targetType: 'session',
    isRead: false,
    createdAt: '2026-08-13T08:00:00Z'
  },
  {
    id: 'ntf-4',
    type: 'missing_result',
    title: 'Chưa nhập kết quả Module 2 LDP',
    description: 'Đã hoàn thành buổi học Module 2 LDP ngày 25/06 nhưng còn 3 học viên chưa được cập nhật điểm thực hành.',
    severity: 'medium',
    targetId: 'mod-1-2',
    targetType: 'module',
    isRead: false,
    createdAt: '2026-08-10T09:15:00Z'
  },
  {
    id: 'ntf-5',
    type: 'low_attendance',
    title: 'Tỷ lệ tham gia thấp tại phòng Kỹ thuật',
    description: 'Phòng Software Engineering có tỷ lệ tham gia khóa Onboarding Module 2 chỉ đạt 78% (ngưỡng cảnh báo: 80%).',
    severity: 'low',
    targetId: 'dept-1',
    targetType: 'trainee',
    isRead: true,
    createdAt: '2026-08-08T14:00:00Z'
  }
];

export const initialAuditLogs: AuditLog[] = [
  {
    id: 'aud-1',
    timestamp: '2026-08-12 14:30:22',
    action: 'CẬP NHẬT ĐIỂM SỐ',
    entityType: 'TrainingResult',
    entityId: 'res-aic-1-5',
    details: 'Chấm điểm thực hành Module 1 AI & Cloud cho học viên Hoàng Minh Đức (Điểm: 100/100, Đạt)',
    performedBy: 'KTS. Vũ Đức Hoàng',
    role: 'Trainer'
  },
  {
    id: 'aud-2',
    timestamp: '2026-08-12 09:15:00',
    action: 'ĐIỂM DANH BUỔI HỌC',
    entityType: 'Attendance',
    entityId: 'ses-11',
    details: 'Điểm danh 15 học viên buổi Gemini SDK & Vector Embeddings Deep Dive',
    performedBy: 'Trần Thị Mai',
    role: 'Training Admin'
  },
  {
    id: 'aud-3',
    timestamp: '2026-08-10 11:00:15',
    action: 'TẠO LỊCH ĐÀO TẠO MỚI',
    entityType: 'TrainingSession',
    entityId: 'ses-12',
    details: 'Lên lịch Buổi 4: AI Agents & Context Caching vào ngày 14/08/2026',
    performedBy: 'Trịnh Hương Thảo',
    role: 'Training Admin'
  },
  {
    id: 'aud-4',
    timestamp: '2026-08-05 16:45:00',
    action: 'PHÊ DUYỆT CHƯƠNG TRÌNH',
    entityType: 'TrainingProgram',
    entityId: 'prg-5',
    details: 'Phê duyệt đề xuất chương trình Design Thinking & Product Discovery 2026',
    performedBy: 'Admin Hệ Thống',
    role: 'Admin'
  },
  {
    id: 'aud-5',
    timestamp: '2026-08-01 08:30:00',
    action: 'ĐĂNG KÝ HỌC VIÊN',
    entityType: 'Enrollment',
    entityId: 'enr-onb-group',
    details: 'Ghi danh 16 nhân viên mới vào chương trình Onboarding Q3-2026',
    performedBy: 'Trịnh Hương Thảo',
    role: 'Training Admin'
  }
];

export const initialSettings: SystemSettings = {
  companyName: 'Samsung Welstory Vietnam — Hệ thống Quản lý Đào tạo',
  defaultPassingScore: 70,
  defaultScoringWeights: defaultWeights,
  lowAttendanceThreshold: 80,
  atRiskProgressThreshold: 60,
  emailNotifications: true,
  aiAutoSummary: true,
};

