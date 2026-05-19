import Link from "next/link";
import Image from "next/image";
import { ThemeToggle } from "./theme-toggle";
import { COLORS } from "@/lib/colors";

const links = [
  { href: "/", label: "Trang chủ" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "Giới thiệu" },
  { href: "/support", label: "Hỗ trợ" },
  { href: "/faq", label: "FAQ" },
  { href: "/console", label: "Console" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[color:color-mix(in_srgb,var(--color-background)_88%,transparent)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4 lg:px-10">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-[var(--color-primary)]">
          <Image src="/MP_logo.jpg" alt="Logo CMMS" width={40} height={40} className="h-10 w-10" /> <span><strong style={{color:COLORS.light.primary}}>Maintain</strong><strong style={{color:"#2b844a"}}>Pro</strong></span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-[var(--color-text-muted)] transition hover:text-[var(--color-primary)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/console"
            className="rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5"
          >
            Vào Console
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
