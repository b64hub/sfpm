import fs from 'fs-extra';
import os from 'node:os';
import path from 'node:path';
import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest';

import {PackageBuilder} from '../../src/package/package-builder.js';
import {BuildError} from '../../src/types/errors.js';
import {PackageType} from '../../src/types/package.js';

// ============================================================================
// Hoisted mocks (accessible inside vi.mock factories)
// ============================================================================

const {SfpmMetadataPackageStub, mockAssemble, mockBuilderInstance, mockPackageFactoryFn} = vi.hoisted(() => {
  const _mockAssemble = vi.fn();

  const _mockBuilderInstance = {
    connect: vi.fn().mockResolvedValue(undefined),
    exec: vi.fn().mockResolvedValue({}),
    tasks: [] as any[],
  };

  // Dynamically set by tests before each run
  let _packageType = 'source';
  let _sourceHash: string | undefined;
  let _packageVersionId: string | undefined;
  const _mockPackageFactoryFn = {
    get packageType() { return _packageType; },
    set packageType(v: string) { _packageType = v; },
    get sourceHash() { return _sourceHash; },
    set sourceHash(v: string | undefined) { _sourceHash = v; },
    get packageVersionId() { return _packageVersionId; },
    set packageVersionId(v: string | undefined) { _packageVersionId = v; },
    create(name: string) {
      return {
        _content: {},
        _packageDefinition: {path: 'force-app'},
        componentCount: vi.fn().mockResolvedValue(10),
        name: `@test/${name}`,
        orchestration: {},
        packageDefinition: {path: 'force-app'},
        packageName: name,
        packageVersionId: _packageVersionId,
        projectDirectory: '/project',
        scope: '@test',
        setBuildNumber: vi.fn(),
        setComponentSet: vi.fn(),
        source: {},
        sourceHash: _sourceHash,
        type: _packageType,
        updateContent: vi.fn(),
        markAnalyzed: vi.fn(),
        version: '1.0.0',
        workingDirectory: undefined,
      };
    },
  };

  return {
    SfpmMetadataPackageStub: class SfpmMetadataPackageStub {},
    mockAssemble: _mockAssemble,
    mockBuilderInstance: _mockBuilderInstance,
    mockPackageFactoryFn: _mockPackageFactoryFn,
  };
});

vi.mock('../../src/utils/workspace-path.js', () => ({
  resolvePackageWorkspacePath: vi.fn().mockReturnValue('/project/packages/my-pkg'),
}));

vi.mock('../../src/utils/source-hasher.js', () => ({
  SourceHasher: {
    calculate: vi.fn().mockResolvedValue('abc123'),
  },
}));

vi.mock('../../src/package/builders/builder-registry.js', async (importOriginal) => {
  const original = await importOriginal() as any;
  return {
    ...original,
    builderFactory: vi.fn().mockReturnValue(mockBuilderInstance),
  };
});

// Stub class for instanceof checks in needsBuild()
vi.mock('../../src/package/sfpm-package.js', () => {
  return {
    SfpmMetadataPackage: SfpmMetadataPackageStub,
    PackageFactory: function PackageFactory() {
      return {
        createFromName: (name: string) => {
          const pkg = Object.create(SfpmMetadataPackageStub.prototype);
          return Object.assign(pkg, mockPackageFactoryFn.create(name));
        },
      };
    },
  };
});

vi.mock('../../src/package/assemblers/package-assembler.js', () => ({
  default: function PackageAssembler() {
    return {assemble: mockAssemble};
  },
}));

vi.mock('../../src/lifecycle/lifecycle-engine.js', () => {
  const mockLifecycleEngine = {
    getInstance: vi.fn(),
    isInitialized: vi.fn().mockReturnValue(false),
  };
  return {
    default: mockLifecycleEngine,
    LifecycleEngine: mockLifecycleEngine,
  };
});

vi.mock('../../src/package/analyzers/analyzer-registry.js', () => ({
  AnalyzerRegistry: {
    getAnalyzers: vi.fn().mockReturnValue([]),
  },
}));

vi.mock('@salesforce/core', () => ({
  Org: {
    create: vi.fn().mockResolvedValue({
      getConnection: vi.fn().mockReturnValue({}),
      getUsername: vi.fn().mockReturnValue('test@devhub.com'),
      isDevHubOrg: vi.fn().mockReturnValue(true),
    }),
  },
}));

const {mockGetReleasedPackageVersion} = vi.hoisted(() => ({
  mockGetReleasedPackageVersion: vi.fn(),
}));

vi.mock('../../src/package/package-service.js', () => ({
  default: function PackageService() {
    return {getReleasedPackageVersion: mockGetReleasedPackageVersion};
  },
}));

vi.mock('@salesforce/source-deploy-retrieve', () => ({
  ComponentSet: {
    fromSource: vi.fn().mockReturnValue({}),
  },
}));

import {Org} from '@salesforce/core';
import {builderFactory} from '../../src/package/builders/builder-registry.js';

// ============================================================================
// Helpers
// ============================================================================

const mockProvider: any = {
  getPackageBuildDirectory: vi.fn().mockReturnValue('/project/packages/my-pkg/dist'),
  getPackageBuiltSourceDirectory: vi.fn().mockReturnValue('/project/packages/my-pkg/dist/force-app'),
  getPackageDefinition: vi.fn().mockReturnValue({
    name: 'my-pkg',
    path: 'force-app',
    type: 'source',
    version: '1.0.0',
  }),
  getPackageDir: vi.fn().mockReturnValue('/project/packages/my-pkg'),
  projectDir: '/project',
};

const mockLogger: any = {
  debug: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
};

// ============================================================================
// Tests
// ============================================================================

describe('PackageBuilder', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPackageFactoryFn.packageType = PackageType.Source;
    mockPackageFactoryFn.sourceHash = undefined;
    mockPackageFactoryFn.packageVersionId = undefined;
    mockBuilderInstance.exec.mockResolvedValue({});
    mockBuilderInstance.tasks = [];
    mockAssemble.mockImplementation(async () => ({
      componentCount: 10,
      stagingDirectory: '/project/packages/my-pkg/dist',
    }));
    mockGetReleasedPackageVersion.mockResolvedValue(undefined);
  });

  // ==========================================================================
  // --source-only routing
  // ==========================================================================

  describe('--source-only routing', () => {
    it('should route unlocked packages through source builder when sourceOnly is true', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;

      const builder = new PackageBuilder(mockProvider, {}, {
        unlocked: {sourceOnly: true},
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      expect((builderFactory as any).mock.calls[0][5]).toBe(PackageType.Source);
    });

    it('should NOT route source packages differently when sourceOnly is true', async () => {
      mockPackageFactoryFn.packageType = PackageType.Source;

      const builder = new PackageBuilder(mockProvider, {}, {
        unlocked: {sourceOnly: true},
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      expect((builderFactory as any).mock.calls[0][5]).toBe(undefined);
    });

    it('should route unlocked through source builder when validation is local (no org)', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;

      const builder = new PackageBuilder(mockProvider, {}, {
        validation: 'local',
      }, mockLogger);

      await builder.build('my-pkg');

      expect((builderFactory as any).mock.calls[0][5]).toBe(PackageType.Source);
    });

    it('should route unlocked through source builder when validation is none', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;

      const builder = new PackageBuilder(mockProvider, {}, {
        validation: 'none',
      }, mockLogger);

      await builder.build('my-pkg');

      expect((builderFactory as any).mock.calls[0][5]).toBe(PackageType.Source);
    });

    it('should use normal unlocked builder when validation is org and sourceOnly is false', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;

      const devhub = await Org.create({aliasOrUsername: 'hub@test.com'});

      const builder = new PackageBuilder(mockProvider, {devhub}, {
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      expect((builderFactory as any).mock.calls[0][5]).toBe(undefined);
    });
  });

  // ==========================================================================
  // Org resolution
  // ==========================================================================

  describe('org resolution', () => {
    it('should resolve DevHub for unlocked packages with org validation', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;

      const devhub = await Org.create({aliasOrUsername: 'hub@test.com'});

      const builder = new PackageBuilder(mockProvider, {devhub}, {
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(mockBuilderInstance.connect).toHaveBeenCalledWith(devhub);
    });

    it('should resolve buildOrg for source packages with org validation', async () => {
      mockPackageFactoryFn.packageType = PackageType.Source;

      const buildOrg = await Org.create({aliasOrUsername: 'build@test.com'});

      const builder = new PackageBuilder(mockProvider, {buildOrg}, {
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(mockBuilderInstance.connect).toHaveBeenCalledWith(buildOrg);
    });

    it('should resolve buildOrg for unlocked packages when sourceOnly is true', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;

      const buildOrg = await Org.create({aliasOrUsername: 'build@test.com'});

      const builder = new PackageBuilder(mockProvider, {buildOrg}, {
        unlocked: {sourceOnly: true},
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      // Should use buildOrg (not devhub) because sourceOnly
      expect(mockBuilderInstance.connect).toHaveBeenCalledWith(buildOrg);
    });

    it('should not connect to org when validation is local', async () => {
      const builder = new PackageBuilder(mockProvider, {}, {
        validation: 'local',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(mockBuilderInstance.connect).not.toHaveBeenCalled();
    });

    it('should not connect to org when validation is none', async () => {
      const builder = new PackageBuilder(mockProvider, {}, {
        validation: 'none',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(mockBuilderInstance.connect).not.toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // needsBuild — source hash checks
  // ==========================================================================

  describe('needsBuild — source hash', () => {
    it('should skip build when source hash matches', async () => {
      mockPackageFactoryFn.sourceHash = 'abc123';

      const builder = new PackageBuilder(mockProvider, {}, {}, mockLogger);
      await builder.build('my-pkg');

      expect(builderFactory).not.toHaveBeenCalled();
    });

    it('should proceed when source hash differs', async () => {
      mockPackageFactoryFn.sourceHash = 'different-hash';

      const builder = new PackageBuilder(mockProvider, {}, {}, mockLogger);
      await builder.build('my-pkg');

      expect(builderFactory).toHaveBeenCalled();
    });

    it('should proceed when force is true despite hash match', async () => {
      mockPackageFactoryFn.sourceHash = 'abc123';

      const builder = new PackageBuilder(mockProvider, {}, {force: true}, mockLogger);
      await builder.build('my-pkg');

      expect(builderFactory).toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // needsBuild — manifest completeness
  // ==========================================================================

  describe('needsBuild — manifest completeness', () => {
    it('should rebuild unlocked package when manifest has no packageVersionId and validation is org', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;
      mockPackageFactoryFn.sourceHash = 'abc123';
      mockPackageFactoryFn.packageVersionId = undefined;

      const builder = new PackageBuilder(mockProvider, {devhub: 'hub@test.com'}, {
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(builderFactory).toHaveBeenCalled();
      expect(mockLogger.info).toHaveBeenCalledWith(
        expect.stringContaining('existing build has no packageVersionId'),
      );
    });

    it('should rebuild unlocked package when manifest has no packageVersionId and validation is full', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;
      mockPackageFactoryFn.sourceHash = 'abc123';
      mockPackageFactoryFn.packageVersionId = undefined;

      const builder = new PackageBuilder(mockProvider, {devhub: 'hub@test.com'}, {
        validation: 'full',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(builderFactory).toHaveBeenCalled();
    });

    it('should skip unlocked build when manifest HAS packageVersionId and hash matches', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;
      mockPackageFactoryFn.sourceHash = 'abc123';
      mockPackageFactoryFn.packageVersionId = '04tXXXXXXXXXXXXX';

      const builder = new PackageBuilder(mockProvider, {devhub: 'hub@test.com'}, {
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(builderFactory).not.toHaveBeenCalled();
    });

    it('should NOT check packageVersionId when sourceOnly is true', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;
      mockPackageFactoryFn.sourceHash = 'abc123';
      // No packageVersionId — but sourceOnly doesn't need one
      mockPackageFactoryFn.packageVersionId = undefined;

      const builder = new PackageBuilder(mockProvider, {}, {
        unlocked: {sourceOnly: true},
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      // Should skip — sourceOnly doesn't require packageVersionId
      expect(builderFactory).not.toHaveBeenCalled();
    });

    it('should NOT check packageVersionId when validation is local', async () => {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;
      mockPackageFactoryFn.sourceHash = 'abc123';
      mockPackageFactoryFn.packageVersionId = undefined;

      const builder = new PackageBuilder(mockProvider, {}, {
        validation: 'local',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(builderFactory).not.toHaveBeenCalled();
    });

    it('should NOT check packageVersionId for source packages', async () => {
      mockPackageFactoryFn.packageType = PackageType.Source;
      mockPackageFactoryFn.sourceHash = 'abc123';
      mockPackageFactoryFn.packageVersionId = undefined;

      const builder = new PackageBuilder(mockProvider, {buildOrg: 'build@test.com'}, {
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      // Source packages don't need packageVersionId — should skip
      expect(builderFactory).not.toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // Validation level — analyzer gating
  // ==========================================================================

  describe('validation level — analyzer gating', () => {
    it('should run analyzers when validation is full', async () => {
      const {AnalyzerRegistry} = await import('../../src/package/analyzers/analyzer-registry.js');

      const builder = new PackageBuilder(mockProvider, {}, {
        validation: 'full',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(AnalyzerRegistry.getAnalyzers).toHaveBeenCalled();
    });

    it('should run analyzers when validation is local', async () => {
      const {AnalyzerRegistry} = await import('../../src/package/analyzers/analyzer-registry.js');

      const builder = new PackageBuilder(mockProvider, {}, {
        validation: 'local',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(AnalyzerRegistry.getAnalyzers).toHaveBeenCalled();
    });

    it('should run analyzers when validation is org', async () => {
      const {AnalyzerRegistry} = await import('../../src/package/analyzers/analyzer-registry.js');

      const builder = new PackageBuilder(mockProvider, {buildOrg: 'build@test.com'}, {
        validation: 'org',
      }, mockLogger);

      await builder.build('my-pkg');

      expect(AnalyzerRegistry.getAnalyzers).toHaveBeenCalled();
    });

    it('should run content analyzers even when validation is none', async () => {
      const {AnalyzerRegistry} = await import('../../src/package/analyzers/analyzer-registry.js');
      vi.mocked(AnalyzerRegistry.getAnalyzers).mockClear();

      const builder = new PackageBuilder(mockProvider, {}, {
        validation: 'none',
      }, mockLogger);

      await builder.build('my-pkg');

      // Content analyzers always run — they enrich the package model
      // with data needed for deployment (test classes, FHT fields, etc.)
      expect(AnalyzerRegistry.getAnalyzers).toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // previous build output on skip (#87)
  // ==========================================================================

  describe('previous build output on skip', () => {
    let tmpDir: string;
    let distDir: string;
    let provider: any;

    beforeEach(async () => {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sfpm-pkg-builder-'));
      distDir = path.join(tmpDir, 'dist');
      await fs.outputJson(path.join(distDir, 'package.json'), {
        name: '@test/my-pkg',
        sfpm: {sourceHash: 'abc123'},
        version: '1.0.0-1',
      });
      await fs.outputFile(path.join(distDir, 'changelog.json'), '{}');

      provider = {...mockProvider, getPackageBuildDirectory: vi.fn().mockReturnValue(distDir)};

      // Mirror PackageAssembler: stage into a clean dist/
      mockAssemble.mockImplementation(async () => {
        await fs.emptyDir(distDir);
        await fs.outputFile(path.join(distDir, 'force-app', 'x.cls'), '');
        return {componentCount: 1, stagingDirectory: distDir};
      });
    });

    afterEach(async () => {
      vi.restoreAllMocks();
      await fs.remove(tmpDir);
    });

    it('restores the previous dist/ when the hash matches (skip)', async () => {
      mockPackageFactoryFn.sourceHash = 'abc123';
      const moveSpy = vi.spyOn(fs, 'move');

      const builder = new PackageBuilder(provider, {}, {}, mockLogger);
      const result = await builder.build('my-pkg');

      expect(result).toEqual({skipped: true, skipReason: 'no-changes'});
      expect(builderFactory).not.toHaveBeenCalled();
      expect((await fs.readJson(path.join(distDir, 'package.json'))).sfpm.sourceHash).toBe('abc123');
      expect(await fs.pathExists(path.join(distDir, 'changelog.json'))).toBe(true);
      expect(await fs.pathExists(path.join(distDir, 'force-app', 'x.cls'))).toBe(false);

      const backupDir = moveSpy.mock.calls[0][1] as string;
      expect(await fs.pathExists(backupDir)).toBe(false);
    });

    it('builds and drops the previous dist/ when the hash differs', async () => {
      mockPackageFactoryFn.sourceHash = 'different-hash';
      const moveSpy = vi.spyOn(fs, 'move');

      const builder = new PackageBuilder(provider, {}, {}, mockLogger);
      await builder.build('my-pkg');

      expect(builderFactory).toHaveBeenCalled();
      expect(await fs.pathExists(path.join(distDir, 'package.json'))).toBe(false);
      expect(await fs.pathExists(path.join(distDir, 'force-app', 'x.cls'))).toBe(true);

      const backupDir = moveSpy.mock.calls[0][1] as string;
      expect(await fs.pathExists(backupDir)).toBe(false);
    });

    it('does not back up dist/ when force is true', async () => {
      mockPackageFactoryFn.sourceHash = 'abc123';
      const moveSpy = vi.spyOn(fs, 'move');

      const builder = new PackageBuilder(provider, {}, {force: true}, mockLogger);
      await builder.build('my-pkg');

      expect(moveSpy).not.toHaveBeenCalled();
      expect(builderFactory).toHaveBeenCalled();
    });

    it('removes the backup and rejects with BuildError when staging fails', async () => {
      mockPackageFactoryFn.sourceHash = 'abc123';
      const moveSpy = vi.spyOn(fs, 'move');
      mockAssemble.mockRejectedValue(new Error('staging exploded'));

      const builder = new PackageBuilder(provider, {}, {}, mockLogger);
      await expect(builder.build('my-pkg')).rejects.toBeInstanceOf(BuildError);

      const backupDir = moveSpy.mock.calls[0][1] as string;
      expect(await fs.pathExists(backupDir)).toBe(false);
    });
  });

  // ==========================================================================
  // Already-released versions (idempotent builds, e.g. turbo cold cache)
  // ==========================================================================

  describe('already-released check', () => {
    async function buildUnlocked(options: any = {force: true, validation: 'org'}) {
      mockPackageFactoryFn.packageType = PackageType.Unlocked;
      const devhub = await Org.create({aliasOrUsername: 'hub@test.com'});
      return new PackageBuilder(mockProvider, {devhub}, options, mockLogger).build('my-pkg');
    }

    it('should skip when the version is released with the same source hash, even with force', async () => {
      mockGetReleasedPackageVersion.mockResolvedValue({SubscriberPackageVersionId: '04tX', Tag: 'sfpm-source-hash:abc123'});

      const result = await buildUnlocked();

      expect(mockGetReleasedPackageVersion).toHaveBeenCalledWith(undefined, 1, 0, 0);
      expect(result).toEqual({skipped: true, skipReason: 'already-released'});
      expect(builderFactory).not.toHaveBeenCalled();
    });

    it('should fail early when the version is released with a different source hash', async () => {
      mockGetReleasedPackageVersion.mockResolvedValue({SubscriberPackageVersionId: '04tX', Tag: 'sfpm-source-hash:other'});

      await expect(buildUnlocked()).rejects.toThrow(/Source changed since released version 1\.0\.0/);
      expect(builderFactory).not.toHaveBeenCalled();
    });

    it('should skip with a warning when the released version has no recorded hash', async () => {
      mockGetReleasedPackageVersion.mockResolvedValue({SubscriberPackageVersionId: '04tX', Tag: null});

      const result = await buildUnlocked();

      expect(result.skipReason).toBe('already-released');
      expect(mockLogger.warn).toHaveBeenCalled();
    });

    it('should build and tag the version with the source hash when not released', async () => {
      await buildUnlocked();

      expect(builderFactory).toHaveBeenCalled();
      expect((builderFactory as any).mock.calls[0][1].tag).toBe('sfpm-source-hash:abc123');
    });

    it('should proceed with the build when the DevHub query fails', async () => {
      mockGetReleasedPackageVersion.mockRejectedValue(new Error('boom'));

      await buildUnlocked();

      expect(builderFactory).toHaveBeenCalled();
    });

    it('should not query the DevHub for source-only builds', async () => {
      await buildUnlocked({force: true, unlocked: {sourceOnly: true}, validation: 'org'});

      expect(mockGetReleasedPackageVersion).not.toHaveBeenCalled();
    });
  });
});
