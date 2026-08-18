import { Dimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Design is based on a 390 x 844 (iPhone 14-ish) canvas.
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

const widthFactor = SCREEN_WIDTH / BASE_WIDTH;
const heightFactor = SCREEN_HEIGHT / BASE_HEIGHT;

// Linear scale used for spacing, radii and fixed dimensions.
export const scale = (size) => Math.round(widthFactor * size);

// Vertical scale used for heights.
export const verticalScale = (size) => Math.round(heightFactor * size);

// Moderate scale keeps small values from becoming unreadable on tiny screens.
export const moderateScale = (size, factor = 0.5) => {
  const delta = scale(size) - size;
  return Math.round(size + delta * factor);
};

export const rs = (size) => scale(size);
export const rf = (size) => moderateScale(size, 0.35);
export const rv = (size) => verticalScale(size);