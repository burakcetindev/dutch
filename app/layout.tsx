import type { Metadata } from 'next';
import './globals.css';
import '@/src/styles/base/foundation.css';
import '@/src/styles/base/shell.css';
import '@/src/styles/features/dashboard.css';
import '@/src/styles/base/forms.css';
import '@/src/styles/features/library.css';
import '@/src/styles/features/study.css';
import '@/src/styles/features/progress.css';
import '@/src/styles/features/discover.css';
import '@/src/styles/base/motion.css';
import '@/src/styles/features/journey.css';
import '@/src/styles/features/word-experience.css';
import '@/src/styles/base/immersive-motion.css';
import '@/src/styles/responsive/responsive-1.css';
import '@/src/styles/responsive/responsive-2.css';
import '@/src/styles/responsive/responsive-3.css';
import '@/src/styles/features/learning-polish.css';
import '@/src/styles/features/pronunciation.css';
import { Providers } from '@/src/components/Providers';
export const metadata: Metadata = {
  title: 'Woord — Your Dutch adventure',
  description:
    'Build your Dutch vocabulary with contextual examples, active recall, and spaced review.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');document.documentElement.classList.toggle('dark',t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches));}catch(e){document.documentElement.classList.toggle('dark',matchMedia('(prefers-color-scheme: dark)').matches);}})();`,
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
