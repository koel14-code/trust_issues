export type RoomStatus = 'preview' | 'waiting' | 'in-round' | 'finished';

export interface RoomPlaceholderMeta {
  code: string;
  status: RoomStatus;
  mode: 'WHO DID IT?';
}
