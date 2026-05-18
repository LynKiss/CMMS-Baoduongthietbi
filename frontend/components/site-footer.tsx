import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-background-alt)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-[var(--color-text-muted)] lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <p>Nền tảng CMMS cho quản lý vòng đời tài sản, bảo trì định kỳ và xử lý sự cố.</p>
        <div className="flex flex-wrap gap-4">
          <Link href="/about">Giới thiệu</Link>
          <Link href="/blog">Blog</Link>
          <Link href="/support">Hỗ trợ</Link>
          <Link href="/faq">FAQ</Link>
        </div>
      </div>
    </footer>
  );
}
