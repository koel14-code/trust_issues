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
    <div className="flex min-h-[100svh] flex-col bg-void text-white">
      <Navbar onCreateRoom={() => setCreateModalOpen(true)} />
      <main className="flex-1">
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
