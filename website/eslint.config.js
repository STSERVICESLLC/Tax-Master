// ESLint flat config: browser scripts (classic <script>, no modules) and Node QA scripts.
module.exports = [
  {
    files: ["src/assets/js/**/*.js"],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: "script",
      globals: { window: "readonly", document: "readonly", URLSearchParams: "readonly" },
    },
    rules: { "no-unused-vars": "error", "no-undef": "error", eqeqeq: "error", strict: ["error", "function"] },
  },
  {
    files: ["qa/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: {
        URL: "readonly",
        require: "readonly",
        process: "readonly",
        __dirname: "readonly",
        console: "readonly",
        setTimeout: "readonly",
        module: "writable",
        document: "readonly",
        window: "readonly",
        innerWidth: "readonly",
        innerHeight: "readonly",
        scrollY: "readonly",
        getComputedStyle: "readonly",
        axe: "readonly",
      },
    },
    rules: { "no-undef": "error" },
  },
];
