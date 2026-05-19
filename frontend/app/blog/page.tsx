import { PublicPageShell } from "@/components/public-page-shell";

const posts = [
  {
    title: "Lịch PM giúp giảm downtime ẩn như thế nào",
    excerpt: "Góc nhìn thực tế về chu kỳ bảo trì lặp lại, các đầu việc bị bỏ sót và vai trò của checklist trong kiểm soát thực hiện.",
  },
  {
    title: "Theo dõi bảo hành trước khi sự cố biến thành chi phí",
    excerpt: "Vì sao đội bảo trì cần nối dữ liệu lịch sử tài sản, nhà cung cấp và sự cố trước khi sửa chữa diễn ra ngoài thời hạn bảo hành.",
  },
  {
    title: "MTBF và MTTR có ý nghĩa gì với quản lý nhà máy",
    excerpt: "Các chỉ số độ tin cậy chỉ thực sự có giá trị khi được gắn với lệnh công việc, thời gian dừng máy và chu kỳ sửa chữa thực tế.",
  },
];

export default function BlogPage() {
  return (
    <PublicPageShell>
      <div className="page-shell">
        <section className="mx-auto max-w-6xl px-6 py-20 lg:px-10">
          <span className="eyebrow">Blog</span>
          <h1 className="section-title mt-6 max-w-4xl">Kiến thức bảo trì cho những đội ngũ cần ra quyết định rõ ràng hơn.</h1>
          <div className="mt-12 grid gap-6">
            {posts.map((post) => (
              <article key={post.title} className="glass-panel rounded-[2rem] p-8">
                <h2 className="text-2xl font-black text-[var(--color-text)]">{post.title}</h2>
                <p className="mt-4 max-w-3xl text-base leading-7 text-[var(--color-text-muted)]">{post.excerpt}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </PublicPageShell>
  );
}
