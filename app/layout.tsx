import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Nani!? Clone - AI翻訳',
  description: '文脈やニュアンスまでわかるAI翻訳',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="bg-[#F8F9FA] text-slate-800 antialiased">
        {children}
      </body>
    </html>
  );
}
