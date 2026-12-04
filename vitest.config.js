import { defineConfig } from 'vitest/config';

/* Les modules du musée sont des scripts de navigateur (ils s'attachent à window) :
   on les teste dans un DOM simulé (jsdom). Le rapport de couverture est au format LCOV pour SonarCloud. */
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
      include: ['voix.js', 'ia.js', 'copilote.js', 'boutique.js', 'data.js', 'boutique-data.js']
    }
  }
});
