module.exports = [
  {
    files: ['*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script' },
    rules: {
      'max-lines-per-function': ['warn', { max: 60, skipBlankLines: true, skipComments: true }],
      complexity: ['warn', 15],
      'max-depth': ['warn', 4],
      'no-unused-vars': ['warn', { vars: 'local', args: 'none', caughtErrors: 'none' }],
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      eqeqeq: ['warn', 'smart'],
    },
  },
  /* sim.js se termine par un bloc d'export : il est analysé comme un module ES */
  { files: ['sim.js'], languageOptions: { ecmaVersion: 2022, sourceType: 'module' } },
];
