import { computeAccess } from '@/services/youpei/permissions';
import type { AdminProfile, SessionMode } from '@/services/youpei/types';

export default function access(
  initialState:
    | {
        currentUser?: AdminProfile;
        mode?: SessionMode;
      }
    | undefined,
) {
  return computeAccess(initialState?.currentUser, initialState?.mode);
}
