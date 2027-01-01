'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useHome } from './Api';
import { Wordmark, Arrow } from './Marks';

// 接口不可用时仍可进入关于页和联系页。
const fallbackLinks = [
  { href: '/', label: '首页' },
  { href: '/portfolio/', label: '作品集' },
  { href: '/about/', label: '关于我' },
  { href: '/contact/', label: '联系预约' },
];

export function Header() {
  const { data } = useHome();
  const links = data?.navigation ?? fallbackLinks;
  const path = usePathname().replace(/\/$/, '') + '/';
  return (
    <header className={'header' + (path === '/' && data ? ' over-photo' : '')} id="top">
      <Link href="/" aria-label={(data?.studio.name ?? 'Lumi Studio') + ' 首页'}>
        <Wordmark />
      </Link>
      <nav aria-label="主要导航">
        {links.map(({ href: url, label: name }) => (
          <Link key={url} href={url} aria-current={path === url ? 'page' : undefined}>
            {name}
            {url === '/contact/' && <Arrow direction="diagonal" />}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function Footer() {
  const { data } = useHome();
  return (
    <footer className="footer">
      <Link href="/" aria-label={(data?.studio.name ?? 'Lumi Studio') + ' 首页'}>
        <Wordmark />
      </Link>
      <span className="footer-note">Life, in its quiet moments.</span>
      <Link href="/contact/">
        联系预约 <Arrow direction="diagonal" />
      </Link>
      <a href="#top">
        返回顶部 <Arrow direction="up" />
      </a>
    </footer>
  );
}

export function Reveal({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current!;
    if (
      !('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      node.getBoundingClientRect().top < innerHeight
    )
      return;
    node.classList.add('waiting');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.15) {
          node.classList.remove('waiting');
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={'reveal ' + className}>
      {children}
    </div>
  );
}
