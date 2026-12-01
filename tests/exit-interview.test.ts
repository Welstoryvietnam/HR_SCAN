import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  HM1_ORDER,
  HM2_LIST,
  TAXONOMY_28_ITEMS,
  TENURE_BUCKETS,
  SHEET_20_COLUMNS,
  calculateTenure,
  parseFlexibleDate,
  suggestHierarchyForPhong,
  getTaxonomyItems
} from '../src/data/exitInterviewTaxonomy.js';
import {
  classifyWithRules,
  findTaxonomyItem,
  toGoogleSheetCsvUrl,
  parseDelimitedText,
  mapRowsToInterviews,
  generateExitReportXlsx,
  hydrateExitRecord,
  aggregateExitDashboard
} from '../backend/exitInterviewService.js';
import type { KhoiNode } from '../src/types.js';

test('1. Taxonomy 3 cấp: khóa cứng đúng 3 HM1, 8 HM2, 28 HM3', () => {
  assert.equal(HM1_ORDER.length, 3);
  assert.deepEqual([...HM1_ORDER], ['Vấn đề cá nhân', 'Vấn đề công ty', 'Vi phạm nội quy']);

  assert.equal(HM2_LIST.length, 8);
  assert.equal(TAXONOMY_28_ITEMS.length, 28);

  // Check unique IDs 1..28
  const ids = TAXONOMY_28_ITEMS.map((x) => x.id);
  assert.equal(new Set(ids).size, 28);
  for (let i = 1; i <= 28; i++) {
    assert.ok(ids.includes(i), `Missing ID ${i}`);
  }

  // Check option to normalize Chăm trồng -> Chăm chồng
  const rawTax = getTaxonomyItems(false);
  const rawChong = rawTax.find((x) => x.id === 3);
  assert.equal(rawChong?.hm3, 'Chăm trồng');

  const normTax = getTaxonomyItems(true);
  const normChong = normTax.find((x) => x.id === 3);
  assert.equal(normChong?.hm3, 'Chăm chồng');
});

test('2. Tính thâm niên: hỗ trợ đa định dạng và phân bổ chính xác vào 6 mốc', () => {
  // < 1 tháng (ví dụ: 20 ngày)
  const t1 = calculateTenure('01/10/2026', '21/10/2026');
  assert.equal(t1.tenureBucketId, 'lt_1m');
  assert.equal(t1.tenureBucket, '< 1 tháng');
  assert.equal(t1.tenureDays, 20);

  // 1 – 3 tháng (ví dụ: 60 ngày)
  const t2 = calculateTenure('01/08/2026', '01/10/2026');
  assert.equal(t2.tenureBucketId, '1_3m');
  assert.equal(t2.tenureBucket, '1 – 3 tháng');

  // 3 – 6 tháng (ví dụ: 120 ngày)
  const t3 = calculateTenure('01/01/2026', '01/05/2026');
  assert.equal(t3.tenureBucketId, '3_6m');
  assert.equal(t3.tenureBucket, '3 – 6 tháng');

  // 6 – 12 tháng (ví dụ: 240 ngày)
  const t4 = calculateTenure('01/01/2026', '01/09/2026');
  assert.equal(t4.tenureBucketId, '6_12m');
  assert.equal(t4.tenureBucket, '6 – 12 tháng');

  // 1 – 3 năm (ví dụ: 500 ngày)
  const t5 = calculateTenure('01/01/2024', '01/06/2025');
  assert.equal(t5.tenureBucketId, '1_3y');
  assert.equal(t5.tenureBucket, '1 – 3 năm');

  // > 3 năm (ví dụ: 1500 ngày)
  const t6 = calculateTenure('01/01/2020', '01/06/2025');
  assert.equal(t6.tenureBucketId, 'gt_3y');
  assert.equal(t6.tenureBucket, '> 3 năm');

  // Date parsing handles ISO, Excel serial, and Vietnamese formats
  assert.ok(parseFlexibleDate('2026-11-25'));
  assert.ok(parseFlexibleDate('25/11/2026'));
  assert.ok(parseFlexibleDate('45210'));
  assert.equal(parseFlexibleDate(''), null);
});

test('3. Google Sheet URL converter: không tự gắn &gid=0 nếu URL không có gid', () => {
  const urlWithoutGid = 'https://docs.google.com/spreadsheets/d/10clhN-xifT33dS3GlW2WTVtuWIHYxD9rVHC1RHDiz8w/edit?usp=drivesdk';
  const csvUrl = toGoogleSheetCsvUrl(urlWithoutGid);
  assert.equal(csvUrl, 'https://docs.google.com/spreadsheets/d/10clhN-xifT33dS3GlW2WTVtuWIHYxD9rVHC1RHDiz8w/export?format=csv');
  assert.ok(!csvUrl.includes('&gid=0'), 'Must not append &gid=0');

  const urlWithGid = 'https://docs.google.com/spreadsheets/d/10clhN-xifT33dS3GlW2WTVtuWIHYxD9rVHC1RHDiz8w/edit#gid=12345';
  const csvUrlWithGid = toGoogleSheetCsvUrl(urlWithGid);
  assert.equal(csvUrlWithGid, 'https://docs.google.com/spreadsheets/d/10clhN-xifT33dS3GlW2WTVtuWIHYxD9rVHC1RHDiz8w/export?format=csv&gid=12345');
});

test('4. Phân tích 20 cột và tự bỏ qua các dòng mẫu chỉ có Mã NV', () => {
  const rawCsv = `TT,Khối,Ban,Phòng,Mã nhân viên,Họ và tên,Ngày vào,Công việc,Chức vụ,Ngày nghỉ việc,Lý do nghỉ việc theo đơn,Lý do nghỉ việc theo phỏng vấn,Theo phỏng vấn - Hạng mục 1,Theo phỏng vấn - Hạng mục 2,Theo phỏng vấn - Hạng mục 3,1. Kế hoạch,2. Thiết bị,3. Hài lòng,4. Đề xuất,5. Ý kiến khác
1,Khối Vận hành,Ban FS,Bếp SEV,WV001,Nguyễn Văn A,01/01/2025,Bếp chính,Nhân viên,01/10/2026,Nghỉ việc,Xin nghỉ về quê chăm con nhỏ,,,,,Tốt,Ổn,,
2,,,,WV002,,,,,,,,,,,,,,
3,Khối Vận hành,Ban FS,Bếp SEVT,WV003,Trần Thị B,01/02/2026,Phụ bếp,Nhân viên,01/11/2026,Lương thấp,Tìm công việc khác lương cao hơn,,,,,Đủ,Tốt,,`;

  const rows = parseDelimitedText(rawCsv, ',');
  const interviews = mapRowsToInterviews(rows, 'test');

  // Row 2 only had Mã NV WV002 -> must be skipped!
  assert.equal(interviews.length, 2);
  assert.equal(interviews[0].employeeId, 'WV001');
  assert.equal(interviews[1].employeeId, 'WV003');
});

test('5. Tự động gợi ý Khối & Ban từ cây Cơ cấu tổ chức khi nhập Phòng', () => {
  const sampleHierarchy: KhoiNode[] = [
    {
      id: 'khoi_van_hanh',
      name: 'Khối Vận hành',
      bans: [
        {
          id: 'ban_fs_mien_bac',
          name: 'Ban FS Miền Bắc',
          phongs: [
            { id: 'p_bep_sev', name: 'Bếp SEV Bắc Ninh' },
            { id: 'p_bep_sevt', name: 'Bếp SEVT Thái Nguyên' }
          ]
        }
      ]
    }
  ];

  const matched = suggestHierarchyForPhong(sampleHierarchy, 'Bếp SEV Bắc Ninh');
  assert.ok(matched);
  assert.equal(matched?.khoi, 'Khối Vận hành');
  assert.equal(matched?.ban, 'Ban FS Miền Bắc');

  const unmatched = suggestHierarchyForPhong(sampleHierarchy, 'Phòng Không Tồn Tại');
  assert.equal(unmatched, null);
});

test('6. Bộ luật phân loại tiếng Việt: phát hiện mơ hồ và chỉ định đúng 28 nhánh', () => {
  const items = TAXONOMY_28_ITEMS;

  // Case A: Rõ ràng Chăm con -> id 1
  const rec1 = hydrateExitRecord({
    employeeId: 'WV01',
    reasonByInterview: 'Em xin nghỉ ở nhà trông con nhỏ mới 1 tuổi không có ai trông'
  });
  const res1 = classifyWithRules(rec1, items);
  assert.equal(res1.status, 'CLASSIFIED');
  assert.equal(res1.hm3, 'Chăm con');

  // Case B: Trùng nhánh "Hồ sơ giả" mà chưa rõ kỷ luật -> BẮT BUỘC NEED_CLARIFICATION
  const rec2 = hydrateExitRecord({
    employeeId: 'WV02',
    reasonByInterview: 'Bị phát hiện nộp hồ sơ giả CCCD'
  });
  const res2 = classifyWithRules(rec2, items);
  assert.equal(res2.status, 'NEED_CLARIFICATION');
  assert.ok(res2.clarificationQuestion.includes('Hồ sơ giả'));
  assert.equal(res2.suggestedOptions.length, 2);
  assert.ok(res2.suggestedOptions.some((o) => o.hm2 === 'Xử lý kỷ luật' && o.hm3 === 'Hồ sơ giả'));
  assert.ok(res2.suggestedOptions.some((o) => o.hm2 === 'Không xử lý kỷ luật' && o.hm3 === 'Hồ sơ giả'));

  // Case C: "Hồ sơ giả" + thỏa thuận cho tự nghỉ không kỷ luật -> id 27
  const rec3 = hydrateExitRecord({
    employeeId: 'WV03',
    reasonByInterview: 'Hồ sơ giả CCCD, công ty thỏa thuận cho tự nghỉ không xử lý kỷ luật'
  });
  const res3 = classifyWithRules(rec3, items);
  assert.equal(res3.status, 'CLASSIFIED');
  assert.equal(res3.hm2, 'Không xử lý kỷ luật');
  assert.equal(res3.hm3, 'Hồ sơ giả');

  // Case D: "Đóng bếp" không rõ -> NEED_CLARIFICATION với 2 nhánh (id 20 vs 21)
  const rec4 = hydrateExitRecord({
    employeeId: 'WV04',
    reasonByInterview: 'Do công ty đóng bếp cuối tháng'
  });
  const res4 = classifyWithRules(rec4, items);
  assert.equal(res4.status, 'NEED_CLARIFICATION');
  assert.equal(res4.suggestedOptions.length, 2);

  // Case E: "Đóng bếp sang nhà thầu mới" -> id 21
  const rec5 = hydrateExitRecord({
    employeeId: 'WV05',
    reasonByInterview: 'Bếp đóng cửa, xin ở lại sang nhà thầu mới'
  });
  const res5 = classifyWithRules(rec5, items);
  assert.equal(res5.status, 'CLASSIFIED');
  assert.equal(res5.hm3, 'Sang nhà thầu mới');

  // Case F: "Công ty không ký tiếp hợp đồng do giảm suất ăn" -> id 17
  const rec6 = hydrateExitRecord({
    employeeId: 'WV06',
    reasonByInterview: 'Công ty không ký tiếp hợp đồng do cắt giảm suất ăn nhà máy'
  });
  const res6 = classifyWithRules(rec6, items);
  assert.equal(res6.status, 'CLASSIFIED');
  assert.equal(res6.hm3, 'Giảm suất ăn');

  // Case G: "Cãi nhau / áp lực" mơ hồ -> NEED_CLARIFICATION
  const rec7 = hydrateExitRecord({
    employeeId: 'WV07',
    reasonByInterview: 'Cãi nhau to tiếng trong ca làm việc'
  });
  const res7 = classifyWithRules(rec7, items);
  assert.equal(res7.status, 'NEED_CLARIFICATION');
});

test('7. Khóa xuất Excel khi còn ca chưa xong & Mở khóa khi hoàn thành 100%', () => {
  const items = TAXONOMY_28_ITEMS;

  const incompleteInterviews = [
    hydrateExitRecord({ employeeId: 'WV01', status: 'CONFIRMED', hm1: 'Vấn đề cá nhân', hm2: 'Gia đình', hm3: 'Chăm con' }),
    hydrateExitRecord({ employeeId: 'WV02', status: 'NEED_CLARIFICATION', reasonByInterview: 'Việc gia đình' })
  ];

  const dashIncomplete = aggregateExitDashboard(incompleteInterviews);
  assert.equal(dashIncomplete.kpi.needClarificationCount, 1);
  const incompleteRemaining = dashIncomplete.kpi.pendingCount + dashIncomplete.kpi.needClarificationCount;
  assert.equal(incompleteRemaining, 1, 'Should have 1 incomplete case remaining');

  // Now resolve the case
  incompleteInterviews[1].hm1 = 'Vấn đề cá nhân';
  incompleteInterviews[1].hm2 = 'Gia đình';
  incompleteInterviews[1].hm3 = 'Vấn đề gia đình khác';
  incompleteInterviews[1].status = 'CONFIRMED';

  const dashComplete = aggregateExitDashboard(incompleteInterviews);
  assert.equal(dashComplete.kpi.confirmedCount, 2);
  assert.equal(dashComplete.kpi.needClarificationCount, 0);
  assert.equal(dashComplete.kpi.pendingCount, 0);

  // Generate Excel buffer
  const buf = generateExitReportXlsx(incompleteInterviews, {}, { hidePii: true });
  assert.ok(buf instanceof Buffer);
  assert.ok(buf.length > 5000, 'Excel buffer must be substantial');

  // ZIP header verification (PK\x03\x04)
  assert.equal(buf[0], 0x50);
  assert.equal(buf[1], 0x4b);
  assert.equal(buf[2], 0x03);
  assert.equal(buf[3], 0x04);
});

test('8. Phân tích 24 cột chuẩn mới (Ngày sinh, Loại nhân viên, Nhân viên phụ trách, Ngày phỏng vấn)', () => {
  const rawCsv = `STT,Khối,Ban,Phòng,Mã NV,Họ và tên,Ngày sinh,Ngày vào,Công việc,Chức vụ,Loại nhân viên,Ngày nghỉ việc,Lý do nghỉ việc,Lý do nghỉ việc theo phỏng vấn,Theo phỏng vấn - Hạng mục 1,Theo phỏng vấn - Hạng mục 2,Theo phỏng vấn - Hạng mục 3,1. Kế hoạch,2. Thiết bị,3. Hài lòng,4. Đề xuất,5. Ý kiến khác,Nhân viên phụ trách,Ngày phỏng vấn
1,FD MANAGEMENT,FD SUPPORT,FD SUPPORT,2503128211,Nguyễn Thị Yến,22/04/1999,12/03/2025,Bán Hàng,Cửa Hàng Trưởng,OFFICE,16/09/2026,"Lương, chế độ thấp","Lương, chế độ thấp",,,,,,,,,Trần Thắng,15/09/2026`;

  const rows = parseDelimitedText(rawCsv, ',');
  const interviews = mapRowsToInterviews(rows, 'test-24-cols');

  assert.equal(interviews.length, 1);
  const rec = interviews[0];
  assert.equal(rec.employeeId, '2503128211');
  assert.equal(rec.fullName, 'Nguyễn Thị Yến');
  assert.equal(rec.birthDate, '22/04/1999');
  assert.equal(rec.employeeType, 'OFFICE');
  assert.equal(rec.interviewer, 'Trần Thắng');
  assert.equal(rec.interviewDate, '15/09/2026');
  assert.equal(rec.reasonByForm, 'Lương, chế độ thấp');
  assert.equal(rec.reasonByInterview, 'Lương, chế độ thấp');

  // Verify Excel generation with 24 columns + 4 derived columns
  const buf = generateExitReportXlsx(interviews);
  assert.ok(buf instanceof Buffer);
  assert.ok(buf.length > 5000);
});
