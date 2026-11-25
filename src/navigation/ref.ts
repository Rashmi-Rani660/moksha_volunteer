import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/** Lets code outside a component (e.g. the evidence uploader) open a screen. */
export const navigationRef = createNavigationContainerRef<RootStackParamList>();
