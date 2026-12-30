import type { Metadata } from 'next';
import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/dm-sans/latin-400.css';
import './style.css';
import { HomeProvider } from '../components/Api';
import { Header, Footer } from '../components/Site';

export const metadata: Metadata = {
  title: { default: 'Lumi Studio · 独立摄影', template: '%s · Lumi Studio' },
  description: '人像、情侣写真与旅行摄影。把光线、风和那些细小的瞬间留在照片里。',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <a className="skip" href="#content">
          跳至内容
        </a>
        <HomeProvider>
          <Header />
          <main id="content">{children}</main>
          <Footer />
        </HomeProvider>
      </body>
    </html>
  );
}
