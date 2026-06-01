const { getSentryExpoConfig } = require('@sentry/react-native/metro')

const config = getSentryExpoConfig(__dirname)

// Ignore platform-specific lightningcss directories from Metro file mapping
config.resolver.blockList = [
  /lightningcss-linux-arm64-musl/,
  /lightningcss-linux-arm64-gnu/,
  /lightningcss-linux-x64-musl/,
  /lightningcss-linux-x64-gnu/
]

module.exports = config
