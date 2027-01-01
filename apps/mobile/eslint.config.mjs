import js from '@eslint/js';
import react from '@eslint-react/eslint-plugin';
import { defineConfig } from 'eslint/config';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import expo from 'eslint-plugin-expo';
import { importX } from 'eslint-plugin-import-x';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

const extensions = ['.ts', '.tsx', '.js', '.jsx', '.json'];
const nativeExtensions = ['.android', '.ios', '.web', '.native', '']
  .flatMap(platform => extensions.map(ext => platform + ext));

export default defineConfig([
  {
    files: ['src/**/*.{js,jsx,ts,tsx}'],
    extends: [js.configs.recommended, importX.flatConfigs.recommended, importX.flatConfigs.typescript],
    plugins: { expo, 'react-hooks': hooks, ...react.configs.recommended.plugins },
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, __DEV__: 'readonly' },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: {
      // React Native's internal JS uses Flow syntax, outside the TypeScript parser.
      'import-x/ignore': ['node_modules[\\\\/]+@?react-native'],
      'import-x/resolver-next': [createTypeScriptImportResolver({ extensions: nativeExtensions })],
    },
    rules: {
      'expo/use-dom-exports': 'error',
      'expo/no-env-var-destructuring': 'error',
      'expo/no-dynamic-env-var': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@eslint-react/no-missing-key': 'error',
      '@eslint-react/no-direct-mutation-state': 'error',
      '@eslint-react/jsx-no-comment-textnodes': 'error',
      '@eslint-react/jsx-no-children-prop': 'error',
      '@eslint-react/dom-no-dangerously-set-innerhtml-with-children': 'error',
      'import-x/first': 'warn',
      'no-var': 'error',
      eqeqeq: ['warn', 'smart'],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [ts.configs.eslintRecommended],
    plugins: { '@typescript-eslint': ts.plugin },
    languageOptions: { parser: ts.parser },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true }],
      '@typescript-eslint/array-type': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-wrapper-object-types': 'warn',
      '@typescript-eslint/no-extra-non-null-assertion': 'warn',
      '@typescript-eslint/no-dupe-class-members': 'error',
      '@typescript-eslint/no-redeclare': 'warn',
      '@typescript-eslint/no-useless-constructor': 'warn',
      '@typescript-eslint/consistent-type-assertions': 'warn',
      '@typescript-eslint/no-require-imports': ['warn', { allow: ['\\.(aac|aiff|avif|bmp|caf|db|gif|heic|html|jpeg|jpg|json|m4a|m4v|mov|mp3|mp4|mpeg|mpg|otf|pdf|png|psd|svg|ttf|wav|webm|webp|xml|yaml|yml|zip)$'] }],
      '@typescript-eslint/no-unused-expressions': ['warn', { allowShortCircuit: true, enforceForJSX: true }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/theme/designSystem.ts', 'src/components/ui/AppText.tsx', 'src/components/ui/AppTextInput.tsx'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{ name: 'react-native', importNames: ['Text', 'TextInput'], message: 'Use AppText / AppTextInput so typography and theme defaults stay consistent.' }],
      }],
      'no-restricted-syntax': ['error', {
        selector: "Property[key.name='fontSize'][value.type='Literal']",
        message: 'Use appTextStyles or appArtworkSizes from theme/designSystem instead of a local font size.',
      }, {
        selector: "Property[key.name='fontFamily'][value.type='Literal']",
        message: 'Use fontFamilies from theme/designSystem instead of a local font family.',
      }, {
        selector: "Property[key.name='fontWeight'][value.type='Literal']",
        message: 'Use appFontWeightValues from theme/designSystem instead of a local font weight.',
      }],
    },
  },
]);
