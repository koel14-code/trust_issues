import { AlertTriangle } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface LobbyConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function LobbyConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: LobbyConfirmModalProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title} description={description}>
      <div className="space-y-5">
        <div className="flex items-start gap-3 border-l-2 border-red-alert bg-red-alert/10 px-4 py-3 text-xs leading-relaxed text-red-bright">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-soft" aria-hidden="true" />
          <span>This action updates the room state immediately.</span>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button
            variant="danger"
            size="md"
            onClick={onConfirm}
            className="flex-1 font-display text-xs tracking-[0.08em] uppercase"
          >
            {confirmLabel}
          </Button>
          <Button
            variant="ghost"
            size="md"
            onClick={onCancel}
            className="flex-1"
          >
            Cancel
          </Button>
        </div>
      </div>
    </Modal>
  );
}
