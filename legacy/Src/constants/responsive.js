import { Dimensions } from 'react-native';

// Design is based on a 390 x 844 (iPhone 14-ish) canvas.
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

// Read window size at call time — a module-load snapshot goes stale after
// rotation, fold/unfold or split-screen resize.
const windowSize = () => Dimensions.get('window');

// Linear scale used for spacing, radii and fixed dimensions.
export const scale = (size) => Math.round((windowSize().width / BASE_WIDTH) * size);

// Vertical scale used for heights.
export const verticalScale = (size) => Math.round((windowSize().height / BASE_HEIGHT) * size);

// Moderate scale keeps small values from becoming unreadable on tiny screens.
export const moderateScale = (size, factor = 0.5) => {
  const delta = scale(size) - size;
  return Math.round(size + delta * factor);
};

export const rs = (size) => scale(size);
export const rf = (size) => moderateScale(size, 0.35);
export const rv = (size) => verticalScale(size);
