import { PublicPageShell } from "@/components/public-page-shell";

const faqs = [
  {
    question: "Ai sử dụng console?",
    answer: "Quản trị viên quản lý cấu hình và giám sát tổng thể, kỹ thuật viên xử lý lệnh công việc, còn người dùng báo sự cố và theo dõi trạng thái.",
  },
  {
    question: "Hệ thống có tách riêng bảo trì định kỳ và bảo trì khắc phục không?",
    answer: "Có. Lịch PM sinh ra lệnh bảo trì định kỳ, còn phiếu sự cố có thể chuyển thành lệnh khắc phục.",
  },
  {
    question: "Có hỗ trợ truy vết vật tư thay thế không?",
    answer: "Có. Vật tư sử dụng được gắn với lệnh công việc và giao dịch kho giúp kiểm soát không xuất âm tồn.",
  },
  {
    question: "Quản lý có thể theo dõi độ tin cậy thiết bị không?",
    answer: "Có. Dashboard có các chỉ số tổng hợp như downtime, chi phí sửa chữa, MTBF và MTTR.",
  },
];

export default function FaqPage() {
  return (
    <PublicPageShell>
      <div className="page-shell">
        <section className="mx-auto max-w-6xl px-6 py-20 lg:px-10">
          <span className="eyebrow">FAQ</span>
          <h1 className="section-title mt-6 max-w-4xl">Những câu hỏi phổ biến từ các đội ngũ đang triển khai CMMS.</h1>
          <div className="mt-12 grid gap-5">
            {faqs.map((faq) => (
              <article key={faq.question} className="glass-panel rounded-[2rem] p-7">
                <h2 className="text-xl font-black text-[var(--color-text)]">{faq.question}</h2>
                <p className="mt-4 text-base leading-7 text-[var(--color-text-muted)]">{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
