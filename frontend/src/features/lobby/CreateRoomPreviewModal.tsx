import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Sparkles, UserRound } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ApiClientError, createRoom } from '../../services/apiClient';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { PREVIEW_ROOM_CODE, ROUTES } from '../../constants/routes';

interface CreateRoomPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateRoomPreviewModal({ open, onClose }: CreateRoomPreviewModalProps) {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = displayName.trim();

    if (trimmed.length < 2 || trimmed.length > 24) {
      setError('Enter a display name between 2 and 24 characters.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const { data } = await createRoom({ displayName: trimmed });
      onClose();
      navigate(ROUTES.room(data.roomCode));
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not create room. Make sure your Supabase Edge Functions are deployed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPreview = () => {
    onClose();
    navigate(ROUTES.room(PREVIEW_ROOM_CODE));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a live room"
      description="Zero login required. Pick your name and get a shareable 6-character code."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-ink-muted">Room host setup</span>
          <Badge tone={isSupabaseConfigured ? 'lime' : 'red'}>
            {isSupabaseConfigured ? 'Supabase Ready' : 'Not Configured'}
          </Badge>
        </div>

        <div>
          <label
            htmlFor="create-display-name"
            className="block text-sm font-medium text-white"
          >
            Display name
          </label>
          <div className="relative mt-2">
            <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-dim" />
            <input
              id="create-display-name"
              type="text"
              value={displayName}
              onChange={(event) => {
                setDisplayName(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Maya"
              maxLength={24}
              autoComplete="nickname"
              autoFocus
              disabled={loading}
              className="h-11 w-full rounded-lg border border-white/15 bg-void pl-10 pr-4 text-sm text-white placeholder:text-ink-dim focus:border-lime-neon focus:outline-none disabled:opacity-50"
            />
          </div>
          {error && (
            <p className="mt-2 text-xs font-medium text-red-alert" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            disabled={loading || !isSupabaseConfigured}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Create Room
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleOpenPreview}
            disabled={loading}
          >
            Preview Demo
          </Button>
        </div>
      </form>
    </Modal>
  );
}
