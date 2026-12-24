import type { Metadata } from 'next';
import './globals.css';
import './styles/foundation.css';
import './styles/shell.css';
import './styles/dashboard.css';
import './styles/forms.css';
import './styles/library.css';
import './styles/study.css';
import './styles/progress.css';
import './styles/discover.css';
import './styles/motion.css';
import './styles/journey.css';
import './styles/word-experience.css';
import './styles/immersive-motion.css';
import './styles/responsive-1.css';
import './styles/responsive-2.css';
import './styles/responsive-3.css';
import './styles/learning-polish.css';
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
