import express, { Router, type Request, type Response } from 'express';
import {
  readExitInterviews,
  writeExitInterviews,
  readExitSettings,
  writeExitSettings,
  hydrateExitRecord,
  loadSampleExitInterviews,
  classifyInterview,
  findTaxonomyItem,
  aggregateExitDashboard,
  fetchGoogleSheetInterviews,
  parseDelimitedText,
  mapRowsToInterviews,
  generateExitReportXlsx
} from './exitInterviewService.js';
import {
  TAXONOMY_28_ITEMS,
  getTaxonomyItems,
  HM1_ORDER,
  HM2_LIST,
  TENURE_BUCKETS,
  SHEET_20_COLUMNS,
  type ExitFilters
} from '../src/data/exitInterviewTaxonomy.js';

export function createExitInterviewRouter(): Router {
  const router = express.Router();

  function parseFilters(req: Request): ExitFilters {
    return {
      fromDate: (req.query.fromDate as string) || '',
      toDate: (req.query.toDate as string) || '',
      khoi: (req.query.khoi as string) || 'ALL',
      ban: (req.query.ban as string) || 'ALL',
      phong: (req.query.phong as string) || 'ALL',
      position: (req.query.position as string) || 'ALL',
      employeeType: (req.query.employeeType as string) || 'ALL',
      interviewer: (req.query.interviewer as string) || 'ALL',
      tenureBucket: (req.query.tenureBucket as string) || 'ALL',
      status: (req.query.status as string) || 'ALL',
      search: (req.query.search as string) || ''
    };
  }

  function publicSettings(s: any) {
    const key = s.geminiApiKey || process.env.GEMINI_API_KEY || '';
    return {
      hasApiKey: Boolean(key),
      apiKeyPreview: key ? `${key.slice(0, 6)}...${key.slice(-4)}` : '',
      normalizeChamChong: Boolean(s.normalizeChamChong),
      lastSheetUrl: s.lastSheetUrl || ''
    };
  }

  // 1. GET state & full list
  router.get('/', (req: Request, res: Response) => {
    try {
      const settings = readExitSettings();
      const interviews = readExitInterviews();
      const taxonomy = {
        hm1Order: HM1_ORDER,
        hm2List: HM2_LIST,
        items: getTaxonomyItems(settings.normalizeChamChong),
        tenureBuckets: TENURE_BUCKETS,
        sheetColumns: SHEET_20_COLUMNS
      };
      const dashboard = aggregateExitDashboard(interviews, parseFilters(req), {
        normalizeChamChong: settings.normalizeChamChong
      });
      res.json({
        success: true,
        interviews,
        taxonomy,
        dashboard,
        settings: publicSettings(settings)
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message || 'Lỗi đọc dữ liệu.' });
    }
  });

  // 2. GET dashboard metrics
  router.get('/dashboard', (req: Request, res: Response) => {
    try {
      const settings = readExitSettings();
      const interviews = readExitInterviews();
      const dashboard = aggregateExitDashboard(interviews, parseFilters(req), {
        normalizeChamChong: settings.normalizeChamChong
      });
      res.json({ success: true, ...dashboard });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. POST batch of new interviews (Saved as PENDING without running AI)
  router.post('/batch', (req: Request, res: Response) => {
    try {
      const rows = Array.isArray(req.body.records) ? req.body.records : [];
      if (rows.length === 0) {
        return res.status(400).json({ success: false, error: 'Vui lòng nhập thông tin ít nhất 1 nhân viên trước khi lưu.' });
      }
      const interviews = readExitInterviews();
      const created = [];
      for (let i = 0; i < rows.length; i++) {
        const item = rows[i];
        if (!item.employeeId && !item.fullName && !item.reasonByInterview) continue;
        const rec = hydrateExitRecord(
          {
            ...item,
            tt: String(interviews.length + created.length + 1),
            status: 'PENDING',
            source: 'manual-batch'
          },
          interviews.length + created.length
        );
        created.push(rec);
      }
      if (created.length === 0) {
        return res.status(400).json({ success: false, error: 'Không có dòng hợp lệ nào để lưu (cần có ít nhất Mã NV, Họ tên hoặc Lý do).' });
      }
      const updated = [...created, ...interviews];
      writeExitInterviews(updated);
      res.status(201).json({
        success: true,
        savedCount: created.length,
        records: created,
        total: updated.length
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 4. POST single interview
  router.post('/', async (req: Request, res: Response) => {
    try {
      const settings = readExitSettings();
      const interviews = readExitInterviews();
      const rec = hydrateExitRecord(
        { ...req.body, tt: String(interviews.length + 1), source: 'manual' },
        interviews.length
      );

      if (req.body.autoClassify) {
        const result = await classifyInterview(rec, {
          apiKey: settings.geminiApiKey,
          normalizeChamChong: settings.normalizeChamChong
        });
        Object.assign(rec, result, { updatedAt: new Date().toISOString() });
      }

      interviews.unshift(rec);
      writeExitInterviews(interviews);
      res.status(201).json({ success: true, record: rec, total: interviews.length });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 5. POST import from Google Sheet URL
  router.post('/import-sheet', async (req: Request, res: Response) => {
    try {
      const { sheetUrl, mode = 'replace' } = req.body;
      if (!sheetUrl) {
        return res.status(400).json({ success: false, error: 'Vui lòng cung cấp link Google Sheets.' });
      }
      const { csvUrl, rawDataRows, interviews: imported } = await fetchGoogleSheetInterviews(sheetUrl);
      if (imported.length === 0) {
        const msg =
          rawDataRows > 0
            ? `Kết nối Google Sheet thành công (đọc được ${rawDataRows} dòng), nhưng các dòng hiện mới chỉ có Mã nhân viên và chưa điền thông tin phỏng vấn nghỉ việc. Hãy điền ít nhất 1 dòng phỏng vấn trên Sheet rồi bấm Đồng bộ lại.`
            : 'Không tìm thấy dòng dữ liệu nào trong Google Sheet. Kiểm tra lại dòng tiêu đề 20 cột.';
        return res.status(400).json({ success: false, error: msg });
      }

      const current = mode === 'append' ? readExitInterviews() : [];
      const merged = [...current, ...imported];
      writeExitInterviews(merged);

      const settings = readExitSettings();
      settings.lastSheetUrl = sheetUrl;
      writeExitSettings(settings);

      res.json({
        success: true,
        importedCount: imported.length,
        total: merged.length,
        csvUrl
      });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  // 6. POST import from raw text / CSV / paste
  router.post('/import-text', (req: Request, res: Response) => {
    try {
      const { text, mode = 'replace', source = 'csv-paste' } = req.body;
      const rows = parseDelimitedText(text);
      const imported = mapRowsToInterviews(rows, source);
      if (imported.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Không đọc được dòng dữ liệu hợp lệ. Hãy đảm bảo dữ liệu có dòng tiêu đề chuẩn 20 cột.'
        });
      }
      const current = mode === 'append' ? readExitInterviews() : [];
      const merged = [...current, ...imported];
      writeExitInterviews(merged);
      res.json({ success: true, importedCount: imported.length, total: merged.length });
    } catch (err: any) {
      res.status(400).json({ success: false, error: err.message });
    }
  });

  // 7. POST run AI Classification
  router.post('/classify', async (req: Request, res: Response) => {
    try {
      const { ids = null, forceAll = false } = req.body;
      const settings = readExitSettings();
      const interviews = readExitInterviews();

      let classifiedCount = 0;
      let clarificationCount = 0;

      for (const rec of interviews) {
        const targeted = ids ? ids.includes(rec.id) : forceAll || rec.status === 'PENDING';
        if (!targeted) continue;

        const result = await classifyInterview(rec, {
          apiKey: settings.geminiApiKey,
          normalizeChamChong: settings.normalizeChamChong
        });
        Object.assign(rec, result, { updatedAt: new Date().toISOString() });
        if (result.status === 'NEED_CLARIFICATION') clarificationCount++;
        else classifiedCount++;
      }

      writeExitInterviews(interviews);
      res.json({
        success: true,
        processed: classifiedCount + clarificationCount,
        classifiedCount,
        clarificationCount
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 8. POST clarify / answer follow-up
  router.post('/:id/clarify', async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const body = req.body;
      const settings = readExitSettings();
      const taxonomy = getTaxonomyItems(settings.normalizeChamChong);
      const interviews = readExitInterviews();
      const rec = interviews.find((r) => r.id === id);
      if (!rec) return res.status(404).json({ success: false, error: 'Không tìm thấy ca phỏng vấn.' });

      // Mode A: Direct selection from suggested quick options or 3-level cascading dropdowns
      if (body.hm1 && body.hm2 && body.hm3) {
        const valid = findTaxonomyItem(taxonomy, body.hm1, body.hm2, body.hm3);
        if (!valid) {
          return res.status(400).json({ success: false, error: 'Tổ hợp Hạng mục 1 / 2 / 3 không nằm trong bộ tiêu chuẩn 28 nhánh.' });
        }
        rec.clarificationHistory = rec.clarificationHistory || [];
        rec.clarificationHistory.push({
          question: rec.clarificationQuestion || 'HR xác nhận phân loại',
          answer: body.note || `Chọn: ${valid.hm1} > ${valid.hm2} > ${valid.hm3}`,
          at: new Date().toISOString()
        });
        rec.hm1 = valid.hm1;
        rec.hm2 = valid.hm2;
        rec.hmKey = valid.key;
        rec.hm3 = valid.hm3;
        rec.status = 'CONFIRMED';
        rec.confidence = 1;
        rec.clarificationQuestion = '';
        rec.suggestedOptions = [];
        rec.aiRationale = body.note ? `HR xác nhận: ${body.note}` : 'HR đã xác nhận trực tiếp theo tiêu chuẩn 28 nhánh.';
        rec.updatedAt = new Date().toISOString();
        writeExitInterviews(interviews);
        return res.json({ success: true, record: rec });
      }

      // Mode B: Free-text answer from HR -> append history & re-run AI classifier
      if (body.answer && String(body.answer).trim()) {
        rec.clarificationHistory = rec.clarificationHistory || [];
        rec.clarificationHistory.push({
          question: rec.clarificationQuestion || 'Làm rõ lý do nghỉ việc',
          answer: String(body.answer).trim(),
          at: new Date().toISOString()
        });
        const result = await classifyInterview(rec, {
          apiKey: settings.geminiApiKey,
          normalizeChamChong: settings.normalizeChamChong
        });
        Object.assign(rec, result, {
          status: result.status === 'CLASSIFIED' ? 'CONFIRMED' : result.status,
          updatedAt: new Date().toISOString()
        });
        writeExitInterviews(interviews);
        return res.json({ success: true, record: rec });
      }

      res.status(400).json({ success: false, error: 'Vui lòng chọn nhánh phân loại hoặc nhập câu trả lời làm rõ.' });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 9. GET export Excel .xlsx with conditional unlock check
  router.get('/export-xlsx', (req: Request, res: Response) => {
    try {
      const settings = readExitSettings();
      const interviews = readExitInterviews();
      const filters = parseFilters(req);
      const hidePii = req.query.hidePii === '1';
      const force = req.query.force === '1';

      // Check unlock condition: no PENDING and no NEED_CLARIFICATION
      const incompleteCount = interviews.filter(
        (r) => r.status === 'PENDING' || r.status === 'NEED_CLARIFICATION'
      ).length;

      if (incompleteCount > 0 && !force) {
        return res.status(403).json({
          success: false,
          locked: true,
          incompleteCount,
          error: `Chưa thể xuất Excel. Hiện còn ${incompleteCount} ca chưa hoàn thành phân loại (Chờ phân loại hoặc Cần làm rõ). Vui lòng hoàn thành 100% để mở khóa xuất báo cáo.`
        });
      }

      const buf = generateExitReportXlsx(interviews, filters, {
        normalizeChamChong: settings.normalizeChamChong,
        hidePii
      });
      const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      res.writeHead(200, {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="Bao_cao_Phong_van_Nghi_viec_${stamp}.xlsx"`,
        'Content-Length': buf.length
      });
      res.end(buf);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 10. Settings API
  router.get('/settings', (_req: Request, res: Response) => {
    res.json({ success: true, settings: publicSettings(readExitSettings()) });
  });

  router.post('/settings', (req: Request, res: Response) => {
    try {
      const updated = writeExitSettings(req.body);
      res.json({ success: true, settings: publicSettings(updated) });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // 11. Reset sample & clear
  router.post('/reset-sample', (_req: Request, res: Response) => {
    const seeded = loadSampleExitInterviews();
    writeExitInterviews(seeded);
    res.json({ success: true, total: seeded.length, interviews: seeded });
  });

  router.post('/clear', (_req: Request, res: Response) => {
    writeExitInterviews([]);
    res.json({ success: true, total: 0 });
  });

  // 12. Delete single interview
  router.delete('/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    const current = readExitInterviews();
    const updated = current.filter((r) => r.id !== id);
    writeExitInterviews(updated);
    res.json({ success: true, deleted: id, total: updated.length });
  });

  return router;
}
