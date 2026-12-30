const base = require('./app.json');
const { withEntitlementsPlist } = require('expo/config-plugins');

// expo-widgets 57.0.28 adds aps-environment even when widget pushes are off.
// Rhythma does not send push notifications, so keep the capability out of the signed app.
const withoutWidgetPushEntitlement = (config) =>
  withEntitlementsPlist(config, (mod) => {
    delete mod.modResults['aps-environment'];
    return mod;
  });

/** @type {import('@expo/config').ExpoConfig} */
module.exports = () => ({
  ...base,
  expo: {
    ...base.expo,
    plugins: [
      withoutWidgetPushEntitlement,
      ...base.expo.plugins,
      ...(process.env.EXPO_PUBLIC_IAP_PLUS === '1' ? ['expo-iap'] : []),
    ],
  },
});
