export { configureGoogleStrategy } from './google.strategy';
export { configureFacebookStrategy } from './facebook.strategy';

import { configureGoogleStrategy } from './google.strategy';
import { configureFacebookStrategy } from './facebook.strategy';

/**
 * Configure all OAuth strategies
 */
export const configureOAuthStrategies = (): void => {
    configureGoogleStrategy();
    configureFacebookStrategy();
};

export default configureOAuthStrategies;
