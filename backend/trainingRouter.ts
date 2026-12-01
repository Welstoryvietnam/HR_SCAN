import express, { Router, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

/**
 * Deterministic Real-Data Analytics Engine
 * Executed when GEMINI_API_KEY is not configured or as fallback.
 * Strictly calculates and queries from real contextData without fabricating anything.
 */
export function generateDeterministicAnalysis(prompt: string, contextData: any): string {
  const pLower = (prompt || '').toLowerCase().trim();
  const org = contextData?.organization || {};
  const programs: any[] = contextData?.programs || [];
  const trainees: any[] = contextData?.trainees || [];
  const atRisk: any[] = contextData?.atRiskTrainees || [];
  const departments: any[] = contextData?.departments || [];

  // Check 1: Trainee Specific Lookup
  const matchedTrainee = trainees.find((t) => {
    const nameMatch = t.name && pLower.includes(String(t.name).toLowerCase());
    const codeMatch = t.code && pLower.includes(String(t.code).toLowerCase());
    return nameMatch || codeMatch;
  });

  if (matchedTrainee) {
    const progListStr =
      matchedTrainee.programsList?.length > 0
        ? matchedTrainee.programsList.map((p: string) => `  - ${p}`).join('\n')
        : '  - Chưa ghi danh chương trình nào';

    const riskNote = matchedTrainee.isAtRisk
      ? `\n> ⚠️ **Cảnh báo rủi ro:** ${matchedTrainee.riskReasons?.join('; ')}`
      : `\n> ✅ **Trạng thái an toàn:** Đang đạt chuẩn đầu ra và chuyên cần tốt.`;

    return `### 👤 HỒ SƠ PHÂN TÍCH HỌC VIÊN: ${matchedTrainee.name} (${matchedTrainee.code})

- **Phòng ban:** ${matchedTrainee.department}
- **Vị trí / Chức danh:** ${matchedTrainee.position || 'Nhân viên'}
- **Xếp loại năng lực:** **${matchedTrainee.grade || 'Chưa xếp loại'}**

#### 📊 Kết Quả Đào Tạo & Chuyên Cần Thực Tế:
- **Điểm trung bình (Average Score):** **${matchedTrainee.averageScore} / 100**
- **Đánh giá Pre-test vs Post-test:** Đầu vào ${matchedTrainee.preTestAvg}đ ➔ Đầu ra ${matchedTrainee.postTestAvg}đ (${matchedTrainee.growthDelta >= 0 ? `+${matchedTrainee.growthDelta}đ ↗` : `${matchedTrainee.growthDelta}đ ↘`})
- **Tỷ lệ chuyên cần (Attendance Rate):** **${matchedTrainee.attendanceRate}%** (Tham gia ${matchedTrainee.attendedSessionsCount}/${matchedTrainee.totalSessionsScheduled} buổi, vắng ${matchedTrainee.absentSessionsCount} buổi)
- **Số module đã đánh giá:** ${matchedTrainee.evaluatedResultsCount} (${matchedTrainee.passedCount} Đạt, ${matchedTrainee.failedCount} Không đạt)

#### 📚 Các Chương Trình Tham Gia:
${progListStr}
${riskNote}

*(Dữ liệu trích xuất chính xác 100% từ kết quả đánh giá và sổ điểm danh thực tế)*`;
  }

  // Check 2: At-risk Trainees
  if (
    pLower.includes('nguy cơ') ||
    pLower.includes('rủi ro') ||
    pLower.includes('không đạt') ||
    pLower.includes('chậm tiến độ') ||
    pLower.includes('vắng') ||
    pLower.includes('risk')
  ) {
    if (atRisk.length === 0) {
      return `### ✅ BÁO CÁO RỦI RO ĐÀO TẠO
Hiện tại hệ thống **không phát hiện học viên nào có nguy cơ** không đạt chuẩn hoặc có tỷ lệ chuyên cần dưới ngưỡng cảnh báo (80%). Tất cả học viên đều đang duy trì kết quả tốt.`;
    }

    const rows = atRisk
      .map(
        (t, idx) =>
          `| ${idx + 1} | **${t.name}** | \`${t.code}\` | ${t.department} | ${t.averageScore}đ | ${t.attendanceRate}% | ${t.riskReasons?.join(', ')} |`
      )
      .join('\n');

    return `### ⚠️ DANH SÁCH HỌC VIÊN CÓ NGUY CƠ & ĐỀ XUẤT HỖ TRỢ (${atRisk.length} nhân sự)

Dựa trên dữ liệu điểm thi và điểm danh thực tế, hệ thống ghi nhận các học viên sau cần được theo dõi sát:

| STT | Họ và Tên | Mã NV | Phòng Ban | Điểm TB | Chuyên Cần | Nguyên Nhân Cảnh Báo |
|:---:|:---|:---:|:---|:---:|:---:|:---|
${rows}

#### 💡 Khuyến nghị hành động của Phòng Đào tạo (L&D):
1. **Kèm cặp cá nhân hóa (1-on-1 Coaching):** Tổ chức buổi hướng dẫn lại các phần kiến thức chưa đạt trước kỳ thi lại.
2. **Học bù chuyên cần:** Bố trí lịch xem lại video ghi hình hoặc tham gia phiên đào tạo bổ sung cho các buổi vắng.
3. **Phối hợp Quản lý trực tiếp:** Thông báo Trưởng bộ phận của học viên để tạo điều kiện giảm tải lịch họp trong các ngày có buổi học.`;
  }

  // Check 3: Department Performance
  if (
    pLower.includes('phòng ban') ||
    pLower.includes('hiệu quả') ||
    pLower.includes('so sánh') ||
    pLower.includes('department') ||
    pLower.includes('khối')
  ) {
    const sortedDepts = [...departments].sort((a, b) => (b.averageScore || 0) - (a.averageScore || 0));
    const rows = sortedDepts
      .map(
        (d, idx) =>
          `| ${idx + 1} | **${d.name}** | ${d.headcount} | ${d.totalEnrollments} | ${d.attendanceRate}% | ${d.passRate}% | **${d.averageScore}đ** | ${d.totalTrainingHours}h |`
      )
      .join('\n');

    const topDept = sortedDepts[0];

    return `### 🏢 BẢNG PHÂN TÍCH & SO SÁNH HIỆU QUẢ ĐÀO TẠO THEO PHÒNG BAN

${topDept ? `> 🏆 **Dẫn đầu toàn diện:** Khối **${topDept.name}** với điểm trung bình **${topDept.averageScore}đ**, tỷ lệ Đạt **${topDept.passRate}%** và chuyên cần **${topDept.attendanceRate}%**.` : ''}

| Hạng | Phòng Ban | Nhân Sự | Lượt Học | Chuyên Cần | Tỷ Lệ Đạt | Điểm TB | Giờ Học Tích Lũy |
|:---:|:---|:---:|:---:|:---:|:---:|:---:|:---:|
${rows}

#### 📌 Nhận định thực tế:
- Tổng số giờ đào tạo tích lũy của toàn bộ các khối là **${org.totalScheduledHours || 0} giờ**.
- Tỷ lệ chuyên cần bình quân toàn công ty đạt **${org.overallAttendanceRate || 0}%**.`;
  }

  // Check 4: Program Summary
  if (
    pLower.includes('chương trình') ||
    pLower.includes('tiến độ') ||
    pLower.includes('khóa học') ||
    pLower.includes('program') ||
    pLower.includes('module')
  ) {
    const rows = programs
      .map(
        (p, idx) =>
          `| ${idx + 1} | \`${p.code}\` | **${p.title}** | ${p.completedModules}/${p.totalModules} (${p.progressPercent}%) | ${p.enrolledCount} | ${p.passRate}% | ${p.averageScore > 0 ? `${p.averageScore}đ` : 'Chưa có'} | **${p.status}** |`
      )
      .join('\n');

    return `### 📚 BÁO CÁO TIẾN ĐỘ CÁC CHƯƠNG TRÌNH ĐÀO TẠO (${programs.length} Chương Trình)

| STT | Mã | Tên Chương Trình | Tiến Độ Module | Học Viên | Tỷ Lệ Đạt | Điểm TB | Trạng Thái |
|:---:|:---:|:---|:---:|:---:|:---:|:---:|:---:|
${rows}

- **Tổng số module:** ${org.totalModules || 0} (Đã hoàn tất: ${org.completedModules || 0} module - đạt ${org.overallModuleCompletionRate || 0}%).
- **Tổng số lượt ghi danh:** ${org.totalEnrollments || 0} lượt trên ${org.totalEmployees || 0} nhân sự.`;
  }

  // Check 5: Training Hours
  if (
    pLower.includes('giờ đào tạo') ||
    pLower.includes('thời lượng') ||
    pLower.includes('bao nhiêu giờ') ||
    pLower.includes('hours') ||
    pLower.includes('tổng giờ')
  ) {
    const deptHoursList = departments
      .map((d) => `  - **${d.name}:** ${d.totalTrainingHours} giờ (${d.enrolledTrainees} nhân sự tham gia)`)
      .join('\n');
    const progHoursList = programs
      .map((p) => `  - **${p.code} - ${p.title}:** ${p.totalScheduledHours} giờ (${p.totalModules} modules, ${p.totalSessions} buổi)`)
      .join('\n');

    return `### ⏱️ THỐNG KÊ CHI TIẾT SỐ GIỜ ĐÀO TẠO (TRAINING HOURS)

- **Tổng số giờ đào tạo trong kế hoạch:** **${org.totalScheduledHours || 0} giờ**
- **Tổng số giờ đã giảng dạy hoàn tất:** **${org.totalCompletedSessionHours || 0} giờ**
- **Tổng số buổi học (Sessions):** ${org.totalSessions || 0} buổi (${org.completedSessions || 0} buổi đã hoàn tất)

#### 🏢 Phân bổ số giờ đào tạo theo Phòng Ban:
${deptHoursList}

#### 📚 Phân bổ số giờ theo Chương Trình:
${progHoursList}

*(Số liệu được tổng hợp chính xác từ thời lượng từng module và buổi học trong CSDL)*`;
  }

  // Check 6: Pre-test vs Post-test Competency Growth
  if (
    pLower.includes('tiến bộ') ||
    pLower.includes('pre-test') ||
    pLower.includes('post-test') ||
    pLower.includes('growth') ||
    pLower.includes('tăng trưởng')
  ) {
    return `### 📈 ĐÁNH GIÁ MỨC ĐỘ TĂNG TRƯỞNG NĂNG LỰC (PRE-TEST VS POST-TEST)

- **Điểm khảo sát đầu vào trung bình (Pre-test):** **${org.overallPreTestAvg || 0} / 100**
- **Điểm kiểm tra đầu ra trung bình (Post-test):** **${org.overallPostTestAvg || 0} / 100**
- **Mức độ tăng trưởng năng lực (Competency Growth Delta):** **${org.overallGrowthDelta >= 0 ? `+${org.overallGrowthDelta} điểm (↗ Tích cực)` : `${org.overallGrowthDelta} điểm`}**

#### 🎖️ Phân Bổ Xếp Loại Học Viên Toàn Hệ Thống:
- **Xuất sắc (≥90đ):** ${org.gradeDistribution?.['Xuất sắc'] || 0} kết quả
- **Giỏi (80 - 89đ):** ${org.gradeDistribution?.['Giỏi'] || 0} kết quả
- **Khá (70 - 79đ):** ${org.gradeDistribution?.['Khá'] || 0} kết quả
- **Trung bình (60 - 69đ):** ${org.gradeDistribution?.['Trung bình'] || 0} kết quả
- **Không đạt (<70đ):** ${org.gradeDistribution?.['Không đạt'] || 0} kết quả`;
  }

  // Check 7: Executive Summary
  if (
    pLower.includes('ban giám đốc') ||
    pLower.includes('bgđ') ||
    pLower.includes('tóm tắt') ||
    pLower.includes('báo cáo tổng thể') ||
    pLower.includes('executive')
  ) {
    return `# 📑 BÁO CÁO TỔNG KẾT HOẠT ĐỘNG ĐÀO TẠO DOANH NGHIỆP
*Kính gửi: Ban Giám Đốc Công Ty*

---

### 1. TỔNG QUAN CHỈ SỐ HOẠT ĐỘNG (KEY METRICS)
- **Quy mô triển khai:** **${org.totalPrograms || 0} chương trình** (${org.activePrograms || 0} đang diễn ra, ${org.completedPrograms || 0} đã hoàn thành, ${org.plannedPrograms || 0} kế hoạch).
- **Nhân sự tham gia:** **${org.totalEmployees || 0} nhân sự** với **${org.totalEnrollments || 0} lượt ghi danh**.
- **Tổng thời lượng đào tạo:** **${org.totalScheduledHours || 0} giờ**.
- **Chỉ số Chuyên cần Toàn diện:** **${org.overallAttendanceRate || 0}%** (${org.presentAttendanceCount || 0}/${org.totalAttendanceRecords || 0} lượt tham gia đúng giờ).
- **Chất lượng Đầu ra (Pass Rate):** **${org.overallPassRate || 0}%** đạt chuẩn với Điểm trung bình **${org.overallAverageScore || 0} / 100**.
- **Tăng trưởng năng lực:** Đầu vào ${org.overallPreTestAvg || 0}đ ➔ Đầu ra ${org.overallPostTestAvg || 0}đ (**+${org.overallGrowthDelta || 0}đ**).

---

### 2. TÌNH HÌNH THỰC HIỆN TỪNG CHƯƠNG TRÌNH
${programs.map((p) => `- **${p.code} - ${p.title}:** Tiến độ ${p.progressPercent}% (${p.completedModules}/${p.totalModules} modules), ${p.enrolledCount} học viên, Tỷ lệ Đạt: ${p.passRate}%, Điểm TB: ${p.averageScore}đ.`).join('\n')}

---

### 3. VẤN ĐỀ TRỌNG TÂM & KIẾN NGHỊ
${
  atRisk.length > 0
    ? `- **Nhân sự cần hỗ trợ:** Có ${atRisk.length} học viên (${atRisk.map((t) => t.name).join(', ')}) cần được kèm cặp bổ sung do điểm số hoặc chuyên cần chưa đạt yêu cầu.\n- **Kế hoạch tiếp theo:** Tiếp tục hoàn thành các module chuyên sâu và mở rộng chương trình sang Quý tiếp theo.`
    : '- **Đánh giá chung:** Toàn bộ học viên đều duy trì kết quả xuất sắc, không có điểm nghẽn nghiêm trọng.'
}`;
  }

  return `### 🤖 PHÂN TÍCH TỔNG QUAN DỮ LIỆU ĐÀO TẠO DOANH NGHIỆP

Dựa trên cơ sở dữ liệu đào tạo thời gian thực của hệ thống:

- **Chương trình đào tạo:** ${org.totalPrograms || 0} chương trình (${org.activePrograms || 0} đang triển khai, ${org.completedPrograms || 0} hoàn tất).
- **Quy mô học viên:** ${org.totalEmployees || 0} nhân sự (${org.totalEnrollments || 0} lượt ghi danh).
- **Tổng số giờ đào tạo:** ${org.totalScheduledHours || 0} giờ học qua ${org.totalSessions || 0} buổi.
- **Tỷ lệ Chuyên cần bình quân:** **${org.overallAttendanceRate || 0}%**
- **Tỷ lệ Đạt chuẩn (Pass Rate):** **${org.overallPassRate || 0}%** (Điểm TB: **${org.overallAverageScore || 0}đ**)
- **Tăng trưởng kiến thức (Pre ➔ Post Test):** ${org.overallPreTestAvg || 0}đ ➔ ${org.overallPostTestAvg || 0}đ (**+${org.overallGrowthDelta || 0}đ ↗**)
- **Học viên cần lưu ý:** ${atRisk.length} học viên có nguy cơ cần hỗ trợ.

Bạn có thể hỏi chi tiết hơn về bất kỳ học viên cụ thể, phòng ban, chương trình hoặc thống kê số giờ đào tạo nào!`;
}

export function createTrainingRouter(): Router {
  const router = express.Router();

  // AI Assistant Chat Endpoint (Authenticated via HR_SCAN requirePersonnelSession)
  router.post('/ai/chat', async (req: Request, res: Response) => {
    try {
      const prompt = req.body.prompt || req.body.message || '';
      const contextData = req.body.contextData || req.body.context || {};

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'Prompt is required' });
      }

      const ai = getGenAI();
      if (!ai) {
        const reply = generateDeterministicAnalysis(prompt, contextData);
        return res.json({ reply, mode: 'deterministic_real_data' });
      }

      try {
        const systemInstruction = `Bạn là Trợ lý AI Quản Lý Đào Tạo Doanh Nghiệp Cấp Cao (Enterprise L&D Analytics AI Assistant) cho hệ thống TRAINING MANAGEMENT ASSISTANT.

NGUYÊN TẮC BẮT BUỘC (CRITICAL MANDATES):
1. BẠN CHỈ ĐƯỢC PHÉP TRẢ LỜI DỰA TRÊN DỮ LIỆU ĐÀO TẠO THỰC TẾ ĐƯỢC CUNG CẤP TRONG PHẦN "NGỮ CẢNH DỮ LIỆU HỆ THỐNG" DƯỚI ĐÂY.
2. TUYỆT ĐỐI KHÔNG ĐƯỢC TỰ BỊA ĐẶT (FABRICATE / HALLUCINATE) BẤT KỲ THÔNG TIN NÀO.
3. NẾU NGƯỜI DÙNG HỎI VỀ THÔNG TIN KHÔNG CÓ TRONG DỮ LIỆU ĐƯỢC CUNG CẤP, HÃY NÊU RÕ: "Thông tin này hiện không có trong cơ sở dữ liệu đào tạo của hệ thống."
4. Trình bày mạch lạc bằng Markdown tiếng Việt chuyên nghiệp.

NGỮ CẢNH DỮ LIỆU ĐÀO TẠO THỰC TẾ:
${JSON.stringify(contextData, null, 2)}
`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.2,
          },
        });

        const reply = response.text || generateDeterministicAnalysis(prompt, contextData);
        return res.json({ reply, mode: 'gemini_grounded' });
      } catch (aiError: any) {
        console.warn('[Training AI] Gemini call failed, falling back to deterministic analytics:', aiError?.message);
        const fallbackReply = generateDeterministicAnalysis(prompt, contextData);
        return res.json({ reply: fallbackReply, mode: 'fallback_deterministic' });
      }
    } catch (error: any) {
      console.error('[Training AI] Chat Error:', error);
      return res.status(500).json({
        error: 'Failed to process AI request',
        details: error?.message || 'Unknown error',
      });
    }
  });

  // AI Generate Summary Report
  router.post('/ai/generate-summary-report', async (req: Request, res: Response) => {
    try {
      const contextData = req.body.contextData || req.body.context || {};
      const reportPeriod = req.body.reportPeriod || 'Kỳ hiện tại';
      const ai = getGenAI();

      if (!ai) {
        const deterministicReport = generateDeterministicAnalysis('Báo cáo Ban Giám Đốc', contextData);
        return res.json({ report: deterministicReport });
      }

      try {
        const systemInstruction = `Bạn là Giám đốc Đào tạo & Phát triển Nhân tài (Head of L&D).
Hãy tạo một bản "BÁO CÁO TỔNG KẾT ĐÀO TẠO DOANH NGHIỆP" chuẩn chỉnh, chuyên sâu, có tính hành động cao.
BẮT BUỘC CHỈ DÙNG DỮ LIỆU ĐƯỢC CUNG CẤP TRONG CONTEXT. KHÔNG TỰ BỊA ĐẶT DỮ LIỆU.

DỮ LIỆU THỰC TẾ:
${JSON.stringify(contextData, null, 2)}
`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `Hãy tạo Báo cáo Tổng kết Đào tạo chi tiết cho kỳ báo cáo: ${reportPeriod}.`,
          config: {
            systemInstruction,
            temperature: 0.3,
          },
        });

        return res.json({
          report: response.text || generateDeterministicAnalysis('Báo cáo Ban Giám Đốc', contextData),
        });
      } catch {
        const deterministicReport = generateDeterministicAnalysis('Báo cáo Ban Giám Đốc', contextData);
        return res.json({ report: deterministicReport });
      }
    } catch (error: any) {
      console.error('[Training AI] Report Error:', error);
      return res.status(500).json({ error: 'Failed to generate report', details: error?.message });
    }
  });

  // AI Training Plan Recommendation
  router.post('/ai/recommend-plan', async (req: Request, res: Response) => {
    try {
      const contextData = req.body.contextData || req.body.context || {};
      const targetMonth = req.body.targetMonth || 'Tháng tiếp theo';
      const ai = getGenAI();

      if (!ai) {
        const atRisk = contextData?.atRiskTrainees || [];
        return res.json({
          plan: `### 📋 ĐỀ XUẤT KẾ HOẠCH ĐÀO TẠO & HỖ TRỢ CHIẾN LƯỢC (${targetMonth})

1. **Khóa kèm cặp & ôn tập bổ sung:**
   - Tổ chức workshop củng cố cho ${atRisk.length > 0 ? `${atRisk.length} học viên đang có điểm số hoặc chuyên cần dưới chuẩn` : 'các nhân sự mới gia nhập'}.
2. **Đẩy mạnh hoàn tất các module đang dở dang:**
   - Tập trung đẩy nhanh tiến độ các chương trình đang triển khai để đạt 100% mục tiêu quý.
3. **Phát triển khóa học theo nhu cầu thực tế:**
   - Dựa trên kết quả đánh giá, tăng cường tỷ trọng bài tập thực hành (Practical) để cải thiện điểm đầu ra.`,
        });
      }

      try {
        const systemInstruction = `Bạn là Chuyên gia Tư vấn Chiến lược L&D Doanh nghiệp. Hãy phân tích kết quả đào tạo và đề xuất Kế hoạch Đào tạo tối ưu cho kỳ tiếp theo dựa trên dữ liệu thực tế. KHÔNG TỰ BỊA ĐẶT DỮ LIỆU.`;

        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `Dựa trên dữ liệu sau đây, hãy đề xuất Kế hoạch đào tạo chiến lược cho kỳ: ${targetMonth}.\n\nDữ liệu: ${JSON.stringify(contextData)}`,
          config: {
            systemInstruction,
            temperature: 0.4,
          },
        });

        return res.json({ plan: response.text });
      } catch {
        return res.json({
          plan: `### 📋 ĐỀ XUẤT KẾ HOẠCH ĐÀO TẠO CHIẾN LƯỢC (${targetMonth})
- Tổ chức các buổi học bù và ôn tập kiến thức cho học viên chưa đạt điểm chuẩn.
- Hoàn thành các module thực hành còn lại theo đúng tiến độ kế hoạch.`,
        });
      }
    } catch (error: any) {
      console.error('[Training AI] Plan Error:', error);
      return res.status(500).json({ error: 'Failed to generate plan', details: error?.message });
    }
  });

  return router;
}
