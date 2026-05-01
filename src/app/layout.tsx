import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'GenStyle - AIGC 智能设计平台',
  description: '基于 AIGC 赋能的参数化设计平台，实现视觉内容的指数级产出',
  keywords: ['AIGC', '参数化设计', 'Canvas', 'Next.js', 'TypeScript', '智能设计'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        {children}
      </body>
    </html>
  );
}
