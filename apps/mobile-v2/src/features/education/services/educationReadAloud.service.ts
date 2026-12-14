import { createReadAloudPlayer } from '../utils/educationReadAloud';

// Load when playback starts; an older dev client can lack the native module.
export const educationReadAloud = createReadAloudPlayer(() => import('expo-speech'));
