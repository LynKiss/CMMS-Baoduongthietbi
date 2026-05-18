import { PublicPageShell } from "@/components/public-page-shell";

const values = [
  "Thiết kế vận hành bảo trì xoay quanh khả năng truy vết và tính kỷ luật thực thi.",
  "Giữ dữ liệu tài sản, lịch PM và xử lý sự cố trong cùng một luồng nghiệp vụ thống nhất.",
  "Sử dụng dữ liệu audit và chỉ số độ tin cậy để hỗ trợ quyết định sửa chữa hoặc thay thế.",
];

export default function AboutPage() {
  return (
    <PublicPageShell>
      <div className="page-shell">
        <section className="mx-auto max-w-6xl px-6 py-20 lg:px-10">
          <span className="eyebrow">Giới thiệu</span>
          <h1 className="section-title mt-6 max-w-4xl">Được xây cho đội ngũ vận hành thiết bị, không phải chỉ để trình bày dashboard đẹp.</h1>
          <p className="mt-8 max-w-3xl text-lg leading-8 text-[var(--color-text-muted)]">
            Trải nghiệm CMMS này được thiết kế dựa trên thực tế sản xuất và bảo trì: tài sản phải truy vết được, công việc phải có kiểm soát, và downtime phải đủ đo lường để cải tiến.
          </p>
          <div className="mt-10 grid gap-4">
            {values.map((value) => (
              <div key={value} className="glass-panel rounded-[2rem] p-6 text-lg leading-8 text-[var(--color-text)]">
                {value}
              </div>
            ))}
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
