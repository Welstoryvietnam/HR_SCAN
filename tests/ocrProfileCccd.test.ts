import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOCRProfile } from '../backend/ocrProfile';

test('parseOCRProfile nhận diện số CCCD 12 số có khoảng trắng từ Tesseract OCR', () => {
  const result = parseOCRProfile([
    {
      id: 'doc-cccd-1',
      docType: 'cccd_truoc',
      fileName: 'cccd.jpg',
      pages: [
        {
          page: 1,
          confidence: 82,
          lines: [],
          text: [
            'CĂN CƯỚC CÔNG DÂN',
            'Số / No.',
            '0380 9601 1223',
            'Họ và tên / Full name',
            'NGUYỄN VĂN AN',
            'Ngày sinh / Date of birth: 24/09/1996',
            'Giới tính / Sex: Nam',
            'Quê quán / Place of origin: Xã Hoằng Lộc, Huyện Hoằng Hóa, Tỉnh Thanh Hóa',
            'Có giá trị đến / Date of expiry: 24/09/2036',
          ].join('\n'),
        },
      ],
    },
  ]);

  assert.equal(result.hoVaTen, 'NGUYỄN VĂN AN');
  assert.equal(result.soCCCD, '038096011223');
  assert.equal(result.ngaySinh, '24/09/1996');
  assert.equal(result.ngayHetHanCCCD, '24/09/2036');
  assert.equal(result.nguyenQuan, 'Xã Hoằng Lộc, Huyện Hoằng Hóa, Tỉnh Thanh Hóa');
});
