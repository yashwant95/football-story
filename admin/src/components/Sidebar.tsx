'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Trophy, BookOpen, Image as ImageIcon, Smartphone, Sparkles } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { href: '/', label: 'Stories Hub', icon: BookOpen, active: pathname === '/' || pathname.startsWith('/story') || pathname.startsWith('/chapter') },
    { href: '/media', label: 'Media Library', icon: ImageIcon, active: pathname.startsWith('/media') },
  ];

  return (
    <aside className="w-64 shrink-0 border-r border-slate-800/80 bg-stadium-900/95 flex flex-col justify-between min-h-screen sticky top-0">
      <div>
        <div className="p-5 border-b border-slate-800/80">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Trophy className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide text-white group-hover:text-emerald-400 transition">
                KICKOFF CHAPTERS
              </div>
              <div className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Story Studio CMS
              </div>
            </div>
          </Link>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  item.active
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 m-3 rounded-xl bg-slate-800/40 border border-slate-700/50">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 mb-1">
          <Smartphone className="w-3.5 h-3.5" /> Live Sync Active
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Any story, chapter, or choice published here streams dynamically into the Flutter Game App via MongoDB.
        </p>
      </div>
    </aside>
  );
}
