import path from 'node:path';
import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';

import type {HookContext} from '@b64hub/sfpm-core';

import {resolveHookConfig} from '@b64hub/sfpm-core';

import {scriptHooks} from '../../src/scripts/script-plugin.js';

// ============================================================================
// Mocks
// ============================================================================

vi.mock('@b64hub/sfpm-core', async (importOriginal) => {
  const original = await importOriginal<typeof import('@b64hub/sfpm-core')>();
  return {
    ...original,
    resolveHookConfig: vi.fn().mockReturnValue({config: {}, enabled: true}),
  };
});

vi.mock('../../src/scripts/script-runner.js', () => ({
  ScriptRunner: vi.fn().mockImplementation(function() { return {
    run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
  }; }),
}));

vi.mock('../../src/scripts/executors/npm-executor.js', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../src/scripts/executors/npm-executor.js')>();
  return {
    ...original,
  };
});

import {ScriptRunner} from '../../src/scripts/script-runner.js';

// ============================================================================
// Test Helpers
// ============================================================================

function createLogger() {
  return {
    debug: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    trace: vi.fn(),
    warn: vi.fn(),
  };
}

function createProvider(): HookContext['provider'] {
  return {
    getPackageBuildDirectory: vi.fn().mockReturnValue('/project/packages/test-package/dist'),
    getPackageBuiltSourceDirectory: vi.fn().mockReturnValue('/project/packages/test-package/force-app'),
    getPackageDir: vi.fn().mockReturnValue('/project/packages/test-package'),
  } as unknown as HookContext['provider'];
}

function createContext(overrides?: Partial<HookContext>): HookContext {
  return {
    operation: 'install',
    projectDir: '/project',
    provider: createProvider(),
    sfpmPackage: {
      name: 'test-package',
      packageDefinition: {},
      packageDirectory: '/project/packages/test-package',
      type: 'Source',
    } as HookContext['sfpmPackage'],
    stage: 'deploy',
    timing: 'post',
    ...overrides,
  };
}

// ============================================================================
// Tests
// ============================================================================

describe('scriptHooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveHookConfig).mockReturnValue({config: {}, enabled: true});
  });

  // --------------------------------------------------------------------------
  // Structure
  // --------------------------------------------------------------------------

  it('should return valid LifecycleHooks', () => {
    const hooks = scriptHooks({scripts: []});

    expect(hooks.name).toBe('scripts');
    expect(hooks.hooks).toHaveLength(4);
    expect(hooks.hooks[0].operation).toBe('build');
    expect(hooks.hooks[0].timing).toBe('pre');
    expect(hooks.hooks[1].operation).toBe('build');
    expect(hooks.hooks[1].timing).toBe('post');
    expect(hooks.hooks[2].operation).toBe('install');
    expect(hooks.hooks[2].timing).toBe('pre');
    expect(hooks.hooks[3].operation).toBe('install');
    expect(hooks.hooks[3].timing).toBe('post');
  });

  // --------------------------------------------------------------------------
  // Pre hook
  // --------------------------------------------------------------------------

  describe('install:pre handler', () => {
    it('should skip when no pre scripts', async () => {
      const hooks = scriptHooks({scripts: []});
      const logger = createLogger();

      await hooks.hooks[0].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'pre'}));

      expect(ScriptRunner).not.toHaveBeenCalled();
    });

    it('should run pre-timed global scripts', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/setup.sh', timing: 'pre'}],
      });
      const logger = createLogger();

      await hooks.hooks[0].handler(createContext({
        logger,
        targetOrg: 'test@user.org',
        timing: 'pre',
      }));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: 'scripts/setup.sh'}),
        'shell',
        expect.objectContaining({targetOrg: 'test@user.org'}),
      );
    });
  });

  // --------------------------------------------------------------------------
  // Post hook
  // --------------------------------------------------------------------------

  describe('install:post handler', () => {
    it('should run post-timed global scripts', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/deploy.ts', timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({
        logger,
        targetOrg: 'test@user.org',
        timing: 'post',
      }));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: 'scripts/deploy.ts'}),
        'typescript',
        expect.any(Object),
      );
    });

    it('should default to post timing when not specified', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/seed.apex'}],
      });
      const logger = createLogger();

      // The script has no timing, defaults to post
      await hooks.hooks[1].handler(createContext({
        logger,
        targetOrg: 'test@user.org',
        timing: 'post',
      }));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: 'scripts/seed.apex'}),
        'apex',
        expect.any(Object),
      );
    });

    it('should merge per-package overrides with global scripts', async () => {
      vi.mocked(resolveHookConfig).mockReturnValue({
        config: {post: ['scripts/pkg-specific.sh']},
        enabled: true,
      });

      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/global.sh', timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({
        logger,
        targetOrg: 'test@user.org',
        timing: 'post',
      }));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      // Both global and per-package scripts should run
      expect(instance.run).toHaveBeenCalledTimes(2);
    });
  });

  // --------------------------------------------------------------------------
  // Script type inference
  // --------------------------------------------------------------------------

  describe('script type inference', () => {
    it.each([
      ['.sh', 'shell'],
      ['.ts', 'typescript'],
      ['.js', 'javascript'],
      ['.apex', 'apex'],
    ])('should infer %s as %s', async (ext, expectedType) => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: `scripts/test${ext}`, timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.any(Object),
        expectedType,
        expect.any(Object),
      );
    });

    it('should use explicit npm type', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'seed-data', timing: 'post', type: 'npm'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: 'seed-data', type: 'npm'}),
        'npm',
        expect.any(Object),
      );
    });

    it('should throw for unknown extension', async () => {
      const hooks = scriptHooks({
        scripts: [{path: 'scripts/run.unknown', timing: 'post'}],
      });
      const logger = createLogger();

      await expect(
        hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'})),
      ).rejects.toThrow('unable to infer script type');
    });

    it('should use explicit type over inferred', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/run.sh', timing: 'post', type: 'apex'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.any(Object),
        'apex',
        expect.any(Object),
      );
    });
  });

  // --------------------------------------------------------------------------
  // Filtering
  // --------------------------------------------------------------------------

  describe('filtering', () => {
    it('should skip scripts filtered by packageName', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{packageName: 'other-package', path: 'scripts/run.sh', timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({
        logger,
        targetOrg: 'test@user.org',
        timing: 'post',
      }));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).not.toHaveBeenCalled();
    });

    it('should skip scripts filtered by stage', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/run.sh', stages: ['deploy'], timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({
        logger,
        stage: 'validate',
        targetOrg: 'test@user.org',
        timing: 'post',
      }));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).not.toHaveBeenCalled();
    });

    it('should run script when stage matches', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/run.sh', stages: ['deploy', 'local'], timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({
        logger,
        stage: 'deploy',
        targetOrg: 'test@user.org',
        timing: 'post',
      }));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalled();
    });

    it('should ignore packageName on a per-package override and warn', async () => {
      vi.mocked(resolveHookConfig).mockReturnValue({
        config: {post: [{packageName: 'other-package', path: 'scripts/run.sh'}]},
        enabled: true,
      });

      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({scripts: []});
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining("ignoring 'packageName'"),
      );
    });
  });

  // --------------------------------------------------------------------------
  // Per-package script path resolution
  // --------------------------------------------------------------------------

  describe('per-package script path resolution', () => {
    it('resolves against the package dir for install from local source (pre-build)', async () => {
      vi.mocked(resolveHookConfig).mockReturnValue({
        config: {pre: ['scripts/setup.sh']},
        enabled: true,
      });

      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({scripts: []});
      const logger = createLogger();

      await hooks.hooks[0].handler(createContext({logger, timing: 'pre'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: path.normalize('/project/packages/test-package/scripts/setup.sh')}),
        'shell',
        expect.any(Object),
      );
    });

    it('resolves against the built source dir (force-app) at build:post', async () => {
      vi.mocked(resolveHookConfig).mockReturnValue({
        config: {post: ['scripts/seed.ts']},
        enabled: true,
      });

      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({scripts: []});
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, operation: 'build', timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: path.normalize('/project/packages/test-package/force-app/scripts/seed.ts')}),
        'typescript',
        expect.any(Object),
      );
    });

    it('resolves against the built source dir (force-app) for an artifact install', async () => {
      vi.mocked(resolveHookConfig).mockReturnValue({
        config: {post: ['scripts/seed.ts']},
        enabled: true,
      });

      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({scripts: []});
      const logger = createLogger();

      // Artifact installs have no separate dist dir — build dir === package dir.
      const artifactProvider = createProvider();
      artifactProvider.getPackageBuildDirectory = vi.fn().mockReturnValue('/project/packages/test-package');

      await hooks.hooks[1].handler(createContext({
        logger, operation: 'install', provider: artifactProvider, timing: 'post',
      }));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: path.normalize('/project/packages/test-package/force-app/scripts/seed.ts')}),
        'typescript',
        expect.any(Object),
      );
    });

    it('leaves global scripts project-root-relative', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/global-seed.ts', timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, operation: 'build', timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: 'scripts/global-seed.ts'}),
        'typescript',
        expect.any(Object),
      );
    });
  });

  // --------------------------------------------------------------------------
  // Error handling
  // --------------------------------------------------------------------------

  describe('error handling', () => {
    it('should throw on script failure when failOnError is true (default)', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 1, stderr: 'bad stuff', stdout: '', success: false}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/run.sh', timing: 'post'}],
      });
      const logger = createLogger();

      await expect(
        hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'})),
      ).rejects.toThrow("Script 'scripts/run.sh' failed");
    });

    it('should warn on script failure when failOnError is false', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 1, stderr: 'bad stuff', stdout: '', success: false}),
      }; } as any);

      const hooks = scriptHooks({
        failOnError: false,
        scripts: [{path: 'scripts/run.sh', timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'}));

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining("Script 'scripts/run.sh' failed"),
      );
    });
  });

  // --------------------------------------------------------------------------
  // Environment / context
  // --------------------------------------------------------------------------

  describe('execution context', () => {
    it('should pass custom env to runner', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{env: {MY_VAR: 'hello'}, path: 'scripts/run.sh', timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({env: {MY_VAR: 'hello'}}),
        expect.any(String),
        expect.objectContaining({custom: {MY_VAR: 'hello'}}),
      );
    });

    it('should pass targetOrg from context to runner', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/run.sh', timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({
        logger,
        targetOrg: 'admin@myorg.com',
        timing: 'post',
      }));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        expect.objectContaining({targetOrg: 'admin@myorg.com'}),
      );
    });

    it('should pass undefined targetOrg when not set on context', async () => {
      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({
        scripts: [{path: 'scripts/run.sh', timing: 'post'}],
      });
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        expect.objectContaining({targetOrg: undefined}),
      );
    });

    it('should normalise string overrides to ScriptDefinition', async () => {
      vi.mocked(resolveHookConfig).mockReturnValue({
        config: {post: ['scripts/from-pkg.sh']},
        enabled: true,
      });

      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({scripts: []});
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: path.normalize('/project/packages/test-package/scripts/from-pkg.sh')}),
        'shell',
        expect.any(Object),
      );
    });

    it('should normalise npm: prefixed string overrides to npm ScriptDefinition', async () => {
      vi.mocked(resolveHookConfig).mockReturnValue({
        config: {post: ['npm:seed-data']},
        enabled: true,
      });

      vi.mocked(ScriptRunner).mockImplementation(function() { return {
        run: vi.fn().mockResolvedValue({exitCode: 0, stderr: '', stdout: '', success: true}),
      }; } as any);

      const hooks = scriptHooks({scripts: []});
      const logger = createLogger();

      await hooks.hooks[1].handler(createContext({logger, targetOrg: 'test@user.org', timing: 'post'}));

      const instance = vi.mocked(ScriptRunner).mock.results[0].value;
      expect(instance.run).toHaveBeenCalledWith(
        expect.objectContaining({path: 'seed-data', type: 'npm'}),
        'npm',
        expect.any(Object),
      );
    });
  });
});
