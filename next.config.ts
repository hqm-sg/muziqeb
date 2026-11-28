/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    turbo: {
      resolveAlias: {
        "fs": false,
        "net": false,
        "tls": false,
        "crypto": false,
        "os": false,
        "path": false,
        "stream": false,
        "react-native-fs": false,
        "graceful-fs": false
      }
    }
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        fs: false,
        net: false,
        tls: false,
        crypto: false,
        os: false,
        path: false,
        stream: false,
        "react-native-fs": false,
        "graceful-fs": false,
      };
    }
    return config;
  },
};

export default nextConfig;