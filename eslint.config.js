// @ts-check
import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  // Pastas que o ESLint nunca analisa
  globalIgnores(['node_modules/', 'demo/']),

  // Regras recomendadas do JavaScript
  js.configs.recommended,

  // Regras recomendadas do TypeScript que usam informação de tipos
  tseslint.configs.recommendedTypeChecked,
  tseslint.configs.stylisticTypeChecked,

  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        // Usa o tsconfig.json do projeto para obter os tipos
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      eqeqeq: ['error', 'always'],
      'no-console': 'off',
      '@typescript-eslint/no-floating-promises': [
        'error',
        {
          // describe() e it() do node:test retornam Promises que o próprio runner aguarda
          allowForKnownSafeCalls: [
            { from: 'package', name: ['describe', 'it', 'test'], package: 'node:test' },
          ],
        },
      ],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },

  // Arquivos de configuração em JS não fazem parte do tsconfig
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // Desliga regras que conflitam com o Prettier (deve ser o último)
  eslintConfigPrettier,
);
