import { Platform, useWindowDimensions } from 'react-native';

/** On wide screens (desktop browsers) the game is played in a phone-sized column. */
export const MAX_STAGE_WIDTH: number | undefined = Platform.OS === 'web' ? 480 : undefined;

/** Window size clamped to the playable stage column. */
export function useStageSize(): { width: number; height: number } {
  const { width, height } = useWindowDimensions();
  return { width: MAX_STAGE_WIDTH === undefined ? width : Math.min(width, MAX_STAGE_WIDTH), height };
}
