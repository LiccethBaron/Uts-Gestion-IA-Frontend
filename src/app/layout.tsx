import type { Metadata } from 'next';
import { Suspense } from 'react';
import './globals.css';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import { ToastProvider } from '../components/ui/ToastProvider';

export const metadata: Metadata = {
  title: 'Base Documental | UTS',
  description:
    'Plataforma institucional de búsqueda semántica con IA y gestión documental de las Unidades Tecnológicas de Santander.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="h-full antialiased" suppressHydrationWarning>
      <body
        className="min-h-full flex flex-col bg-[#F6F8F3] text-[#121513]"
        suppressHydrationWarning
      >
        <ToastProvider>
          <Suspense fallback={null}>
            <PublicHeader />
          </Suspense>

          {/* Contenido principal */}
          <div className="flex-1 flex flex-col">{children}</div>

          <Suspense fallback={null}>
            <PublicFooter />
          </Suspense>
        </ToastProvider>
      </body>
    </html>
  );
}
