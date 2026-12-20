import { useNavigate } from 'react-router-dom';
import { Eye, Lock } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { PREVIEW_ROOM_CODE, ROUTES } from '../../constants/routes';

interface CreateRoomPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateRoomPreviewModal({ open, onClose }: CreateRoomPreviewModalProps) {
  const navigate = useNavigate();

  const handleOpenPreview = () => {
    onClose();
    navigate(ROUTES.room(PREVIEW_ROOM_CODE));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Room creation is coming next"
      description="Live multiplayer rooms and backend sync aren't wired up yet in this frontend foundation phase."
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-white/10 bg-void p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-muted">Planned feature</span>
            <Badge tone="purple">Preview Only</Badge>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-white/85">
            No real room will be created or saved right now. You can inspect the{' '}
            <span className="font-display font-semibold text-lime-neon">
              /room/{PREVIEW_ROOM_CODE}
            </span>{' '}
            lobby placeholder screen to preview the upcoming route structure.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button variant="primary" className="flex-1" onClick={handleOpenPreview}>
            <Eye className="h-4 w-4" />
            Preview Lobby
          </Button>
          <Button variant="secondary" className="flex-1" disabled>
            <Lock className="h-4 w-4" />
            Create Live Room
          </Button>
        </div>
      </div>
    </Modal>
  );
}
