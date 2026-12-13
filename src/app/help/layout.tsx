import { createPageMetadata } from '@/lib/siteConfig';

export const metadata = createPageMetadata({
  title: 'Help',
  description: 'How to read the Seraphim map, plus contact and community links.',
  path: '/help',
});

export default function HelpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
