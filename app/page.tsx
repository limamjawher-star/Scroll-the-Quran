import { AyatiProvider } from '@/components/providers/AyatiProvider';
import { AppShell } from '@/components/layout/AppShell';

export default function HomePage() {
  return (
    <AyatiProvider>
      <AppShell />
    </AyatiProvider>
  );
}
