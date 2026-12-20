import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Minus, Plus, User } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { useToast } from '../../components/ui/Toast';
import {
  DEFAULT_MAX_PLAYERS,
  DISPLAY_NAME_MAX_LENGTH,
  MAX_MAX_PLAYERS,
  MIN_MAX_PLAYERS,
  validateDisplayName,
} from '../../lib/roomCode';
import { createMockRoom } from '../../services/mockRoomService';
import { createLiveRoom } from '../../services/gameApiService';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { ROUTES } from '../../constants/routes';

interface CreateRoomPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateRoomPreviewModal({ open, onClose }: CreateRoomPreviewModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(DEFAULT_MAX_PLAYERS);
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { pushToast } = useToast();

  useEffect(() => {
    if (!open) {
      setNameError(null);
      setFormError(null);
      setSubmitting(false);
    }
  }, [open]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nameCheck = validateDisplayName(displayName);
    if (!nameCheck.ok) {
      setNameError(nameCheck.message);
      return;
    }

    setNameError(null);
    setFormError(null);
    setSubmitting(true);

    if (isSupabaseConfigured) {
      const result = await createLiveRoom({ displayName: nameCheck.value, maxPlayers });
      setSubmitting(false);

      if (!result.ok) {
        if (result.code === 'INVALID_NAME') setNameError(result.message);
        else setFormError(result.message);
        return;
      }

      pushToast({
        title: `Room ${result.data.room.code} created`,
        description: 'Live Supabase room ready. Share the invite link with friends.',
        tone: 'lime',
      });
      setDisplayName('');
      setMaxPlayers(DEFAULT_MAX_PLAYERS);
      onClose();
      navigate(ROUTES.room(result.data.room.code));
      return;
    }

    window.setTimeout(() => {
      const result = createMockRoom({ displayName: nameCheck.value, maxPlayers });
      setSubmitting(false);

      if (!result.ok) {
        if (result.code === 'INVALID_NAME') {
          setNameError(result.message);
        } else {
          setFormError(result.message);
        }
        return;
      }

      pushToast({
        title: `Room ${result.data.room.code} created`,
        description: 'Local demo mode — stored in sessionStorage for this tab only.',
        tone: 'lime',
      });

      setDisplayName('');
      setMaxPlayers(DEFAULT_MAX_PLAYERS);
      onClose();
      navigate(ROUTES.room(result.data.room.code));
    }, 300);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Open a Case Room"
      description={
        isSupabaseConfigured
          ? 'Spin up a live WHO DID IT? lobby and share the 6-character code.'
          : 'Spin up a local mock WHO DID IT? lobby inside this browser tab.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div className="flex items-center justify-between gap-2 border border-white/10 border-l-2 border-l-purple-electric bg-void-soft px-3.5 py-2.5">
          <span className="text-xs leading-snug text-ink-muted">
            {isSupabaseConfigured
              ? 'Connected to Supabase — room syncs live across devices.'
              : 'Local mock room — Supabase env vars not configured yet.'}
          </span>
          <Badge tone={isSupabaseConfigured ? 'lime' : 'purple'} className="shrink-0">
            {isSupabaseConfigured ? 'Live' : 'Demo'}
          </Badge>
        </div>

        <Input
          label="Display name"
          placeholder="e.g. Maya"
          value={displayName}
          onChange={(event) => {
            setDisplayName(event.target.value);
            if (nameError) setNameError(null);
          }}
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          showCount
          error={nameError}
          leadingIcon={<User className="h-4 w-4" />}
          autoComplete="nickname"
          disabled={submitting}
        />

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <span className="font-display text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase">
              Max suspects
            </span>
            <span className="text-xs text-ink-dim">
              {MIN_MAX_PLAYERS} to {MAX_MAX_PLAYERS} players
            </span>
          </div>

          <div
            className="flex items-center justify-between rounded-[4px] border border-white/16 bg-void-soft p-1.5"
            role="group"
            aria-label="Maximum player count"
          >
            <button
              type="button"
              onClick={() => setMaxPlayers((count) => Math.max(MIN_MAX_PLAYERS, count - 1))}
              disabled={submitting || maxPlayers <= MIN_MAX_PLAYERS}
              aria-label="Decrease max players"
              className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[3px] border border-white/12 bg-surface text-ink hover:border-red-alert/60 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-baseline gap-2 text-center">
              <span
                className="font-noir text-4xl font-bold leading-none tabular-nums text-ink"
                aria-live="polite"
              >
                {maxPlayers}
              </span>
              <span className="font-display text-xs font-semibold tracking-[0.08em] text-ink-dim uppercase">
                players
              </span>
            </div>

            <button
              type="button"
              onClick={() => setMaxPlayers((count) => Math.min(MAX_MAX_PLAYERS, count + 1))}
              disabled={submitting || maxPlayers >= MAX_MAX_PLAYERS}
              aria-label="Increase max players"
              className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[3px] border border-white/12 bg-surface text-ink hover:border-red-alert/60 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {formError && <ErrorBanner message={formError} />}

        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="flex-1 font-display text-sm tracking-[0.08em] uppercase"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Creating...
              </>
            ) : (
              'Create Room'
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
