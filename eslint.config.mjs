import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...nextCoreWebVitals,
  {
    rules: {
      "import/no-anonymous-default-export": "off",
      "react-hooks/preserve-manual-memoization": "off"
    }
  }
];

export default eslintConfig;
