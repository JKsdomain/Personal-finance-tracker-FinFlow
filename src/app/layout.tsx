import type { Metadata } from 'next';
import './globals.css';
import './components.css';

export const metadata: Metadata = {
  title: {
    default: 'FinFlow — Personal Finance Tracker',
    template: '%s | FinFlow',
  },
  description:
    'Take control of your money with FinFlow. Track accounts, manage transactions, and gain powerful financial insights in one place.',
  keywords: ['personal finance', 'expense tracker', 'budget', 'money management', 'financial dashboard'],
  authors: [{ name: 'FinFlow' }],
  openGraph: {
    title: 'FinFlow — Personal Finance Tracker',
    description: 'Take control of your money with intelligent personal finance tracking.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
