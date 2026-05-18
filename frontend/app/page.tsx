import Link from "next/link";
import { CanvasNetwork } from "@/components/canvas-network";
import { PublicPageShell } from "@/components/public-page-shell";

export default function Home() {
  const capabilityCards = [
    {
      title: "Quản lý dữ liệu tài sản",
      description:
        "Tập trung mọi máy móc, serial number, bảo hành và các mốc vòng đời tài sản vào cùng một hồ sơ vận hành.",
    },
    {
      title: "Kỷ luật bảo trì PM",
      description:
        "Sinh công việc bảo trì định kỳ đúng hạn, dùng checklist mẫu và lưu bằng chứng thực hiện cho từng lần bảo trì.",
    },
    {
      title: "Kiểm soát sự cố CM",
      description:
        "Chuyển ticket sự cố thành work order khắc phục với kiểm soát SLA, người phụ trách rõ ràng và kết quả có thể truy vết.",
    },
  ];

  const metrics = [
    { label: "Khả năng theo dõi downtime", value: "100%" },
    { label: "Khả năng truy vết Work Order", value: "24/7" },
    { label: "Kiểm soát tồn kho", value: "Thời gian thực" },
    { label: "Chỉ số độ tin cậy", value: "MTBF / MTTR" },
  ];

  return (
    <PublicPageShell>
      <div className="page-shell">
        <LandingHero />

        <section className="section-screen flex items-center border-t border-[var(--color-border)]">
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:px-10">
            <div className="space-y-6">
              <span className="eyebrow">Phạm vi nền tảng</span>
              <h2 className="section-title max-w-3xl">Từ danh mục tài sản đến phân tích downtime trong cùng một luồng bảo trì.</h2>
              <p className="max-w-2xl text-lg leading-8 text-[var(--color-text-muted)]">
                Nền tảng được thiết kế cho nhà máy, tòa nhà kỹ thuật và các đội vận hành cần quản lý chặt bảo trì định kỳ, bảo trì khắc phục, vật tư thay thế và lịch sử sửa chữa có thể kiểm chứng.
              </p>
            </div>

            <div className="grid gap-4">
              {capabilityCards.map((card) => (
                <article key={card.title} className="glass-panel rounded-[2rem] p-6">
                  <h3 className="text-xl font-bold text-[var(--color-text)]">{card.title}</h3>
                  <p className="mt-3 text-base leading-7 text-[var(--color-text-muted)]">{card.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section-screen flex items-center border-t border-[var(--color-border)] bg-[var(--color-background-alt)]">
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-6 py-16 lg:grid-cols-2 lg:px-10">
            <div className="space-y-5">
              <span className="eyebrow">Nhịp vận hành</span>
              <h2 className="section-title max-w-2xl">Một luồng rõ ràng cho PM, CM, kho vật tư và báo cáo độ tin cậy.</h2>
              <p className="max-w-xl text-lg leading-8 text-[var(--color-text-muted)]">
                Quản lý thấy được kế hoạch, kỹ thuật viên thực hiện có bằng chứng, còn người dùng nghiệp vụ có thể báo sự cố mà vẫn theo dõi được trạng thái xử lý.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {metrics.map((metric) => (
                <div key={metric.label} className="glass-panel rounded-[2rem] p-6">
                  <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--color-text-soft)]">
                    {metric.label}
                  </p>
                  <p className="mt-4 text-4xl font-black text-[var(--color-primary)]">{metric.value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section-screen flex items-center border-t border-[var(--color-border)]">
          <div className="mx-auto grid w-full max-w-7xl gap-8 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr] lg:px-10">
            <div className="glass-panel rounded-[2rem] p-8">
              <p className="font-mono text-sm uppercase tracking-[0.25em] text-[var(--color-primary)]">Hỗ trợ khách hàng</p>
              <h3 className="mt-5 text-3xl font-black text-[var(--color-text)]">Dịch vụ hỗ trợ phù hợp với môi trường vận hành nhà máy.</h3>
              <p className="mt-4 text-base leading-7 text-[var(--color-text-muted)]">
                Hỗ trợ đội ngũ triển khai luồng bảo trì, định nghĩa SLA, cấu hình checklist mẫu và chuẩn hóa audit log.
              </p>
              <div className="mt-8 space-y-4 text-[var(--color-text-muted)]">
                <p>Hỗ trợ phản hồi cho các câu hỏi khi triển khai</p>
                <p>Tài liệu hướng dẫn có cấu trúc cho admin và kỹ thuật viên</p>
                <p>Nội dung FAQ và blog để chuẩn hóa best practice</p>
              </div>
            </div>

            <div className="space-y-6">
              <span className="eyebrow">Vì sao cần landing này</span>
              <h2 className="section-title max-w-3xl">Mỗi route giải quyết một nhóm câu hỏi khác nhau trong quá trình tìm hiểu và áp dụng hệ thống.</h2>
              <p className="max-w-2xl text-lg leading-8 text-[var(--color-text-muted)]">
                Landing page được tách thành nhiều trang riêng cho câu chuyện sản phẩm, blog chuyên môn, giới thiệu, hỗ trợ khách hàng và FAQ. Console vận hành thực tế được đặt riêng ở route khác để dùng hằng ngày.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  "Landing để giới thiệu sản phẩm",
                  "Blog để chia sẻ kiến thức bảo trì",
                  "Trang giới thiệu để tăng niềm tin",
                  "Trang hỗ trợ cho khách hàng",
                  "FAQ cho các câu hỏi phổ biến",
                  "Console cho vận hành nghiệp vụ",
                ].map((item) => (
                  <div key={item} className="rounded-[1.5rem] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
                    <p className="font-semibold text-[var(--color-text)]">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}

function LandingHero() {
  return (
    <section className="section-screen relative isolate overflow-hidden bg-white">
      <div className="absolute inset-0">
        <CanvasNetwork />
      </div>

      <div className="relative mx-auto flex h-full w-full max-w-7xl items-center px-6 py-16 lg:px-10">
        <div className="grid w-full gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="flex flex-col justify-center">
            <span className="eyebrow">Hệ thống Quản lý Bảo trì CMMS</span>
            <h1 className="mt-6 max-w-4xl text-[clamp(3.8rem,4vw,7.5rem)] font-black leading-[0.9] tracking-[0.07em] text-[var(--color-secondary)]">
              Kiểm soát bảo trì mà không đánh mất sự rõ ràng trong vận hành.
            </h1>
            <p className="mt-8 max-w-2xl text-lg leading-8 text-[var(--color-text-muted)]">
              Một hệ thống CMMS hiện đại cho quản lý vòng đời tài sản, theo dõi bảo hành, lập lịch PM, xử lý CM, kiểm soát vật tư thay thế và phân tích độ tin cậy thiết bị.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/console"
                className="rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5"
              >
                Vào Console
              </Link>
              <Link
                href="/about"
                className="rounded-full border border-[var(--color-border)] bg-[color:color-mix(in_srgb,var(--color-surface)_80%,transparent)] px-6 py-3 text-sm font-bold text-[var(--color-text)] transition hover:-translate-y-0.5"
              >
                Tìm hiểu hệ thống
              </Link>
            </div>
          </div>

          <div className="flex items-end">
            <div className="glass-panel w-full rounded-[2rem] p-8">
              <p className="font-mono text-sm uppercase tracking-[0.22em] text-[var(--color-primary)]">Các phân hệ chính</p>
              <div className="mt-6 grid gap-4">
                {[
                  "Tài sản và bảo hành",
                  "Lịch bảo trì định kỳ",
                  "Ticket sự cố và work order khắc phục",
                  "Nhật ký sửa chữa và đính kèm",
                  "Vật tư thay thế và giao dịch kho",
                  "Báo cáo downtime, chi phí và độ tin cậy",
                ].map((item) => (
                  <div
                    key={item}
                    className="rounded-[1.4rem] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4 text-base font-semibold text-[var(--color-text)]"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
