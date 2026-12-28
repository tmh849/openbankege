"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartNoAxesColumn, House, Plus, UserRound, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const links = [
  { href: "/", name: "Главная", Icon: House },
  { href: "/practice", name: "Тренировка", Icon: BookOpen },
  { href: "/profile", name: "Моя статистика", Icon: ChartNoAxesColumn },
];

export function Shell({ guest, children }: { guest: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  return <div className="app-shell">
    <aside className="sidebar">
      <Link href="/" className="brand" aria-label="Открытый банк — главная">
        <span className="brand-mark" aria-hidden="true"><BookOpen size={23} strokeWidth={2.2} /></span>
        <span>Открытый банк<span className="brand-sub">ЕГЭ · тренажёр</span></span>
      </Link>
      <nav className="nav-links" aria-label="Навигация">
        {links.map(({href, name, Icon}) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={pathname === href ? "nav-link active" : "nav-link"}>
          <Icon size={20} strokeWidth={1.8} /><span>{name}</span>
        </Link>)}
      </nav>
      <div className="sidebar-bottom">
        <Button asChild size="lg" className="w-full"><Link href="/practice"><Plus /> Новая тренировка</Link></Button>
        <Link href="/profile" className="sidebar-profile">
          <span className="avatar"><UserRound size={18}/></span>
          <span><strong>{guest ? "Гостевой профиль" : "Войти как гость"}</strong><small>{guest ? "На этом устройстве" : "Без регистрации"}</small></span>
          <ArrowUpRight size={15} className="ml-auto shrink-0 text-[var(--muted)]"/>
        </Link>
      </div>
    </aside>
    <div className="main-shell">
      <header className="topbar">
        <Link href="/" className="brand mobile-brand"><span className="brand-mark"><BookOpen size={19}/></span><span>Открытый банк</span></Link>
        <span className="desktop-crumb">{links.find(l => l.href === pathname)?.name ?? "Открытый банк"}</span>
        <Link href="/profile" className="top-profile"><UserRound size={17}/><span>{guest ? "Гость" : "Войти"}</span></Link>
      </header>
      <main className="page-wrap">{children}</main>
      <footer className="app-footer">OpenBankEGE <span>·</span> Демонстрационная версия</footer>
    </div>
  </div>;
}
