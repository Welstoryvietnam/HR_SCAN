import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOCRProfile } from '../backend/ocrProfile';
import { extractProvinceFromQueQuan, formatVietnameseNameTitleCase } from '../src/utils/dateFormat';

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

test('parseOCRProfile lấy Nơi đăng ký khai sinh ở mặt sau thẻ CĂN CƯỚC làm nguyenQuan', () => {
  const result = parseOCRProfile([
    {
      id: 'doc-cancuoc-front',
      docType: 'cccd_truoc',
      fileName: 'cancuoc_front.jpg',
      pages: [
        {
          page: 1,
          confidence: 90,
          lines: [],
          text: [
            'CĂN CƯỚC',
            'IDENTITY CARD',
            'Số định danh cá nhân / Personal identification number:',
            '019307011237',
            'Họ, chữ đệm và tên khai sinh / Full name:',
            'NÔNG THỊ QUYÊN',
            'Ngày, tháng, năm sinh / Date of birth: 22/08/2007',
            'Giới tính / Sex: Nữ',
            'Quốc tịch / Nationality: Việt Nam',
          ].join('\n'),
        },
      ],
    },
    {
      id: 'doc-cancuoc-back',
      docType: 'cccd_sau',
      fileName: 'cancuoc_back.jpg',
      pages: [
        {
          page: 1,
          confidence: 88,
          lines: [],
          text: [
            'Nơi cư trú / Place of residence: Xóm Hòa Lâm',
            'Tân Thành, Thái Nguyên',
            'Nơi đăng ký khai sinh / Place of birth:',
            'Tân Thành, Thái Nguyên',
            'Ngày, tháng, năm cấp / Date of issue:',
            '08/07/2025',
            'Ngày, tháng, năm hết hạn / Date of expiry:',
            '22/08/2032',
            'BỘ CÔNG AN / MINISTRY OF PUBLIC SECURITY',
          ].join('\n'),
        },
      ],
    },
  ]);

  assert.equal(result.hoVaTen, 'NÔNG THỊ QUYÊN');
  assert.equal(result.soCCCD, '019307011237');
  assert.equal(result.ngaySinh, '22/08/2007');
  assert.equal(result.ngayCap, '08/07/2025');
  assert.equal(result.ngayHetHanCCCD, '22/08/2032');
  assert.equal(result.nguyenQuan, 'Tân Thành, Thái Nguyên');
});

test('formatVietnameseNameTitleCase chuyển họ tên IN HOA tiếng Việt sang viết hoa chữ cái đầu', () => {
  assert.equal(formatVietnameseNameTitleCase('TRẦN VĂN THẮNG'), 'Trần Văn Thắng');
  assert.equal(formatVietnameseNameTitleCase('ĐẶNG THỊ ĐÀO'), 'Đặng Thị Đào');
  assert.equal(formatVietnameseNameTitleCase('  nông   thị  QUYÊN  '), 'Nông Thị Quyên');
  assert.equal(formatVietnameseNameTitleCase(''), '');
});

test('extractProvinceFromQueQuan chỉ lấy tên tỉnh/thành phố làm Nơi sinh', () => {
  assert.equal(extractProvinceFromQueQuan('Tỉnh Bắc Ninh'), 'Bắc Ninh');
  assert.equal(extractProvinceFromQueQuan('Thành phố Hà Nội'), 'Hà Nội');
  assert.equal(extractProvinceFromQueQuan('Xã Thiện Tân, Tỉnh Lạng Sơn'), 'Lạng Sơn');
  assert.equal(extractProvinceFromQueQuan('Phường Dịch Vọng, TP. Hồ Chí Minh'), 'Hồ Chí Minh');
  assert.equal(extractProvinceFromQueQuan('Xã X, Tỉnh Bà Rịa - Vũng Tàu'), 'Bà Rịa - Vũng Tàu');
  assert.equal(extractProvinceFromQueQuan('T. Thái Nguyên'), 'Thái Nguyên');
});
