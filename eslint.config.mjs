import nextConfig from "eslint-config-next";

const config = [
  ...nextConfig,
  {
    ignores: [".next/**", "node_modules/**", "build/**", "dist/**", "out/**"],
  },
];

export default config;
