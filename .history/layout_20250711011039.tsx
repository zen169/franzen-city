import { Analytics } from '@vercel/analytics/react';
import React from 'react';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
git config --global user.email 24-33319@g.batstate-u.edu.ph
git config --global user.name efren319