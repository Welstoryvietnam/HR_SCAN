import test from 'node:test';
import assert from 'node:assert/strict';
import { applyVneidHouseholdRule } from '../src/utils/household';

test('Trường hợp 1: Nhân viên mới là Chủ hộ -> giữ Chủ hộ và các thành viên khác trên VNeID', () => {
  const result = applyVneidHouseholdRule({
    employee: {
      hoVaTen: 'NGUYỄN VĂN AN',
      ngaySinh: '24/09/1996',
      gioiTinh: 'Nam',
      diaChiThuongTru: 'Phường Đông Hương, TP. Thanh Hóa',
      danToc: 'Kinh',
    },
    hoTenChuHo: 'NGUYỄN VĂN AN',
    quanHeChuHo: 'Chủ hộ',
    members: [
      { hoTen: 'NGUYỄN VĂN AN', quanHeVoiChuHo: 'Chủ hộ', ngaySinh: '24/09/1996', gioiTinh: 'Nam' },
      { hoTen: 'TRẦN THỊ HOA', quanHeVoiChuHo: 'Vợ', ngaySinh: '10/02/1998', gioiTinh: 'Nữ' },
    ],
    hasVneidContext: true,
  });

  assert.equal(result.length, 2);
  assert.equal(result[0].hoTen, 'NGUYỄN VĂN AN');
  assert.equal(result[0].quanHeVoiChuHo, 'Chủ hộ');
  assert.equal(result[1].hoTen, 'TRẦN THỊ HOA');
});

test('Trường hợp 2: Chủ hộ là người khác -> đưa cả Chủ hộ, Nhân viên mới và các thành viên khác trên VNeID', () => {
  const result = applyVneidHouseholdRule({
    employee: {
      hoVaTen: 'NGUYỄN VĂN AN',
      ngaySinh: '24/09/1996',
      gioiTinh: 'Nam',
      diaChiThuongTru: 'Phường Đông Hương, TP. Thanh Hóa',
      danToc: 'Kinh',
    },
    hoTenChuHo: 'NGUYỄN VĂN BÌNH',
    quanHeChuHo: 'Con đẻ',
    chuHoInfo: {
      hoTen: 'NGUYỄN VĂN BÌNH',
      ngaySinh: '1968',
      gioiTinh: 'Nam',
    },
    members: [
      { hoTen: 'NGUYỄN VĂN BÌNH', quanHeVoiChuHo: 'Chủ hộ', ngaySinh: '1968', gioiTinh: 'Nam' },
      { hoTen: 'LÊ THỊ LAN', quanHeVoiChuHo: 'Vợ', ngaySinh: '1970', gioiTinh: 'Nữ' },
      { hoTen: 'NGUYỄN VĂN AN', quanHeVoiChuHo: 'Con đẻ', ngaySinh: '24/09/1996', gioiTinh: 'Nam' },
    ],
    hasVneidContext: true,
  });

  assert.equal(result.length, 3);
  assert.equal(result[0].hoTen, 'NGUYỄN VĂN BÌNH');
  assert.equal(result[0].quanHeVoiChuHo, 'Chủ hộ');
  assert.equal(result[1].hoTen, 'NGUYỄN VĂN AN');
  assert.equal(result[1].quanHeVoiChuHo, 'Con đẻ');
  assert.equal(result[2].hoTen, 'LÊ THỊ LAN');
});
