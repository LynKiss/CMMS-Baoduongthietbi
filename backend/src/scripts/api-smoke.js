const API_URL = (process.env.SMOKE_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
const DEMO_PASSWORD = process.env.SMOKE_DEMO_PASSWORD || "Demo@123";

const accounts = {
  admin: { email: "demo-admin-01@cmms.local", password: DEMO_PASSWORD },
  technician: { email: "demo-technician-03@cmms.local", password: DEMO_PASSWORD },
  requester: { email: "demo-user-07@cmms.local", password: DEMO_PASSWORD },
};

const state = {
  passed: 0,
};

const fail = (message) => {
  throw new Error(message);
};

const ok = (message) => {
  state.passed += 1;
  console.log(`✓ ${message}`);
};

const request = async (path, { token, method = "GET", body, expected = [200] } = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  let payload = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  const expectedStatuses = Array.isArray(expected) ? expected : [expected];
  if (!expectedStatuses.includes(response.status)) {
    fail(`${method} ${path} trả ${response.status}, kỳ vọng ${expectedStatuses.join("/")} - ${JSON.stringify(payload)}`);
  }
  return { status: response.status, payload };
};

const login = async (role) => {
  const account = accounts[role];
  const { payload } = await request("/auth/login", {
    method: "POST",
    body: account,
  });
  if (!payload?.token || !payload?.user?.id) fail(`Không đăng nhập được tài khoản ${role}`);
  ok(`Đăng nhập ${role}: ${account.email}`);
  return payload;
};

const rows = (payload) => payload?.data || payload?.rows || payload || [];

const findByCode = (items, field, prefix) => items.find((item) => String(item[field] || "").startsWith(prefix));

const assertEvery = (items, predicate, message) => {
  if (!Array.isArray(items) || items.length === 0) fail(`${message}: không có dữ liệu`);
  if (!items.every(predicate)) fail(message);
};

const run = async () => {
  await request("/health");
  ok(`Backend đang chạy tại ${API_URL}`);

  const admin = await login("admin");
  const technician = await login("technician");
  const requester = await login("requester");

  const adminTickets = rows((await request("/tickets?limit=100", { token: admin.token })).payload);
  const requesterTickets = rows((await request("/tickets?limit=100", { token: requester.token })).payload);
  const technicianWorkOrders = rows((await request("/work-orders?limit=100", { token: technician.token })).payload);

  if (adminTickets.filter((ticket) => String(ticket.ticketCode || "").startsWith("DEMO-TCK-")).length < 10) {
    fail("Admin không thấy đủ 10 phiếu sự cố demo");
  }
  ok("Admin thấy đủ phiếu sự cố demo");

  assertEvery(
    requesterTickets,
    (ticket) => ticket.requesterId === requester.user.id || ticket.requester?.id === requester.user.id,
    "Requester thấy phiếu không thuộc mình"
  );
  ok("Requester chỉ thấy phiếu sự cố của mình");

  assertEvery(
    technicianWorkOrders,
    (workOrder) => workOrder.technicianId === technician.user.id || workOrder.technician?.id === technician.user.id,
    "Technician thấy lệnh không được giao"
  );
  ok("Technician chỉ thấy lệnh công việc được giao");

  const otherTicket = adminTickets.find((ticket) => String(ticket.ticketCode || "").startsWith("DEMO-TCK-02"));
  if (!otherTicket) fail("Không tìm thấy DEMO-TCK-02 để kiểm tra chặn truy cập");
  await request(`/tickets/${otherTicket.id}`, { token: requester.token, expected: [403, 404] });
  ok("Requester bị chặn khi truy cập phiếu demo của người khác");

  const assignedWorkOrder = findByCode(technicianWorkOrders, "workOrderCode", "DEMO-WO-");
  if (!assignedWorkOrder) fail("Không tìm thấy lệnh công việc demo được giao cho technician");
  const workOrderDetail = (await request(`/work-orders/${assignedWorkOrder.id}`, { token: technician.token })).payload;
  if (!workOrderDetail?.asset || !Array.isArray(workOrderDetail.logs)) fail("Chi tiết lệnh công việc thiếu asset/logs");
  ok("Technician xem được chi tiết lệnh được giao");

  const adminWorkOrders = rows((await request("/work-orders?limit=100", { token: admin.token })).payload);
  const forbiddenWorkOrder = adminWorkOrders.find(
    (workOrder) => String(workOrder.workOrderCode || "").startsWith("DEMO-WO-") && workOrder.technicianId !== technician.user.id
  );
  if (forbiddenWorkOrder) {
    await request(`/work-orders/${forbiddenWorkOrder.id}`, { token: technician.token, expected: [403, 404] });
    ok("Technician bị chặn khi truy cập lệnh không được giao");
  }

  const parts = rows((await request("/parts?limit=100", { token: admin.token })).payload);
  if (parts.filter((part) => String(part.partCode || "").startsWith("DEMO-PRT-")).length < 10) {
    fail("Không đủ 10 vật tư demo");
  }
  ok("Danh mục vật tư demo đủ dữ liệu");

  const invoices = rows((await request("/purchase-invoices?limit=100", { token: admin.token })).payload);
  const demoInvoice = invoices.find((invoice) => String(invoice.invoiceNumber || "").startsWith("DEMO-PI-"));
  if (!demoInvoice?.supplier || !Array.isArray(demoInvoice.details) || demoInvoice.details.length === 0) {
    fail("Hóa đơn nhập demo thiếu nhà cung cấp hoặc dòng chi tiết");
  }
  ok("Hóa đơn nhập demo có nhà cung cấp và dòng chi tiết");

  const summary = (await request("/reports/operational-summary?from=2026-05-01&to=2026-05-31", { token: admin.token })).payload;
  if (summary?.assetCount === undefined || summary?.openTickets === undefined || summary?.mttrMinutes === undefined) {
    fail("Báo cáo vận hành thiếu chỉ số chính");
  }
  ok("Báo cáo vận hành có filter thời gian trả dữ liệu hợp lệ");

  const dashboard = (await request("/reports/dashboard-metrics?from=2026-05-01&to=2026-05-31", { token: admin.token })).payload;
  if (!dashboard?.kpi || dashboard.kpi.totalWorkOrders === undefined || !Array.isArray(dashboard.costTrend)) {
    fail("Dashboard metrics thiếu dữ liệu chính");
  }
  ok("Dashboard metrics trả dữ liệu hợp lệ");

  console.log(`\nSmoke API hoàn tất: ${state.passed} bước pass.`);
};

if (require.main === module) {
  run().catch((error) => {
    console.error("\nSmoke API thất bại:");
    console.error(error.message || error);
    console.error(`Gợi ý: chạy backend trước bằng 'npm run dev' và seed dữ liệu bằng 'npm run seed:demo'. URL hiện tại: ${API_URL}`);
    process.exit(1);
  });
}
