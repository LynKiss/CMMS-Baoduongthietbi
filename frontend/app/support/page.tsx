import { PublicPageShell } from "@/components/public-page-shell";

const supportChannels = [
  { title: "Hỗ trợ triển khai", detail: "Hỗ trợ cấu hình danh mục tài sản, mẫu PM và luồng nghiệp vụ bảo trì." },
  { title: "Hỗ trợ vận hành", detail: "Hỗ trợ quản trị viên, điều phối viên và kỹ thuật viên trong các tình huống sử dụng hằng ngày." },
  { title: "Chuẩn hóa tri thức", detail: "Biến các vấn đề lặp lại thành tài liệu hướng dẫn, FAQ và quy trình chuẩn có thể tái sử dụng." },
];

export default function SupportPage() {
  return (
    <PublicPageShell>
      <div className="page-shell">
        <section className="mx-auto max-w-6xl px-6 py-20 lg:px-10">
          <span className="eyebrow">Hỗ trợ</span>
          <h1 className="section-title mt-6 max-w-4xl">Dịch vụ hỗ trợ được thiết kế xoay quanh triển khai, áp dụng và chất lượng quy trình bảo trì.</h1>
          <p className="mt-8 max-w-3xl text-lg leading-8 text-[var(--color-text-muted)]">
            Hỗ trợ không chỉ dành cho lỗi phần mềm. Nó còn giúp đội ngũ xây danh mục chuẩn, chuẩn hóa phân công, duy trì kỷ luật PM và đồng nhất báo cáo.
          </p>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {supportChannels.map((channel) => (
              <div key={channel.title} className="glass-panel rounded-[2rem] p-6">
                <h2 className="text-xl font-black text-[var(--color-text)]">{channel.title}</h2>
                <p className="mt-4 text-base leading-7 text-[var(--color-text-muted)]">{channel.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
