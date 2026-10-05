// The only host-dependent function of the time domain; everything else takes an injected offset.
import type { EpochMs } from '@shared/types'

/** Minutes east of UTC at `at` in the host's zone. */
export const hostTzOffsetMin = (at: EpochMs): number => 0 - new Date(at).getTimezoneOffset()
