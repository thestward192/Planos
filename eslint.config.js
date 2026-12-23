import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const sinReact = {
  regex: '^(react|react-dom)(/|$)',
  message: 'src/motor y src/dominio no importan React.',
};
const sinThree = { regex: '^three(/|$)', message: 'src/dominio son funciones puras, sin three.' };

export default tseslint.config(
  { ignores: ['node_modules', 'dist', 'capturas', 'referencia', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  tseslint.configs.strict,
  {
    languageOptions: { globals: globals.browser },
    rules: { 'max-lines': ['error', { max: 300 }] },
  },
  { files: ['src/**/*.tsx'], ...reactHooks.configs.flat.recommended },
  {
    files: ['src/motor/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [sinReact] }] },
  },
  {
    files: ['src/dominio/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [sinReact, sinThree] }] },
  },
);
