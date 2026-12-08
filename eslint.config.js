import tseslint from 'typescript-eslint';
// Primera barrera: errores de ejecución y sintaxis. La deuda de tipos/any se aborda por módulo.
export default [
  { ignores: ['dist/**', 'public/**', 'node_modules/**', 'captures/**', '.sofia-*/**'] },
  {
    files: ['src/**/*.{ts,js,mjs}', 'frameworks/**/*.{ts,js,mjs}', 'scripts/**/*.{ts,js,mjs}'],
    languageOptions: { parser: tseslint.parser, ecmaVersion: 'latest', sourceType: 'module' },
    rules: {
      'constructor-super': 'error',
      'getter-return': 'error',
      'no-debugger': 'error',
      'no-dupe-args': 'error',
      'no-dupe-class-members': 'error',
      'no-dupe-else-if': 'error',
      'no-duplicate-case': 'error',
      'no-unsafe-finally': 'error',
      'no-unexpected-multiline': 'error',
      'no-unreachable': 'error',
      'valid-typeof': 'error',
    },
  },
];
