// Test tái hiện báo lỗi của chị Ba. Chép thành tệp mới trong test/ (ví dụ test/revenue-last-day.test.js), sửa ba chỗ "...".
// Test phải đỏ trên mã đang có, đỏ vì kết quả khác kết quả mong đợi (AssertionError), và dùng đúng đầu vào gây lỗi.
const test = require('node:test');
const assert = require('node:assert/strict');
const { startApp } = require('./helpers');

test('tái hiện: ...', async () => {
  const app = await startApp();                                  // dữ liệu mẫu data/sample-data.json
  const r = await app.call('GET', '/reports/revenue?from=...&to=...');
  await app.close();
  assert.deepEqual(r.body.orders.map(d => d.id), [/* số đơn đếm tay từ dữ liệu mẫu */]);
  assert.equal(r.body.total_amount, 0 /* tổng tiền đếm tay */);
});
