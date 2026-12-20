import { useState } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CreateRoomPreviewModal } from '../../features/lobby/CreateRoomPreviewModal';

interface PageShellProps {
  children: (ctx: { openCreateRoomModal: () => void }) => React.ReactNode;
}

export function PageShell({ children }: PageShellProps) {
  const [createModalOpen, setCreateModalOpen] = useState(false);

  return (
    <div className="flex min-h-[100svh] flex-col bg-void text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-lime-neon focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-void"
      >
        Skip to main content
      </a>

      <Navbar onCreateRoom={() => setCreateModalOpen(true)} />

      <main id="main-content" className="flex-1 focus:outline-none" tabIndex={-1}>
        {children({ openCreateRoomModal: () => setCreateModalOpen(true) })}
      </main>

      <Footer />

      <CreateRoomPreviewModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </div>
  );
}
