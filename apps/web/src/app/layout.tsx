import './global.css';

export const metadata = {
  title: 'Personal House Finder',
  description: 'Personal rental listing monitor for Indonesia',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
