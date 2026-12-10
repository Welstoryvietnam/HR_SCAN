import test from 'node:test';
import assert from 'node:assert/strict';
import { filterOrgRoomOptions, type OrgRoomOption } from '../src/components/OrgRoomAutocomplete';

const SAMPLE_ROOMS: OrgRoomOption[] = [
  { phong: 'FUSION', ban: 'FS5', khoi: 'FS MANAGEMENT' },
  { phong: 'SJ TECH', ban: 'FS3', khoi: 'FS MANAGEMENT' },
  { phong: 'OPTRONTEC VINA', ban: 'FS4', khoi: 'FS MANAGEMENT' },
  { phong: 'HƯNG YÊN FOOD', ban: 'FS2', khoi: 'FS MANAGEMENT' },
];

test('filterOrgRoomOptions gợi ý đúng bếp SJ TECH khi gõ sj hoặc SJ', () => {
  const resLower = filterOrgRoomOptions(SAMPLE_ROOMS, 'sj');
  assert.equal(resLower.length, 1);
  assert.equal(resLower[0].phong, 'SJ TECH');
  assert.equal(resLower[0].ban, 'FS3');

  const resUpper = filterOrgRoomOptions(SAMPLE_ROOMS, 'SJ');
  assert.equal(resUpper.length, 1);
  assert.equal(resUpper[0].phong, 'SJ TECH');
});

test('filterOrgRoomOptions hỗ trợ tìm kiếm tiếng Việt không dấu', () => {
  const res = filterOrgRoomOptions(SAMPLE_ROOMS, 'hung yen');
  assert.equal(res.length, 1);
  assert.equal(res[0].phong, 'HƯNG YÊN FOOD');
});
