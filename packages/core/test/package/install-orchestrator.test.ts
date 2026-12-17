import {
  afterEach, beforeEach, describe, expect, it, vi,
} from 'vitest';

import type {DependencyResolution} from '../../src/project/project-graph.js';

import {InstallOrchestrator} from '../../src/orchestrator/install-orchestrator.js';
import PackageInstaller from '../../src/package/package-installer.js';
import {DependencyError} from '../../src/types/errors.js';

// Mock external dependencies
vi.mock('../../src/package/package-installer.js');
vi.mock('@salesforce/core', () => ({
  Org: {
    create: vi.fn().mockResolvedValue({
      getConnection: vi.fn().mockReturnValue({}),
      getUsername: vi.fn().mockReturnValue('test@example.com'),
    }),
  },
}));

const mockLogger = {
  debug: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
  trace: vi.fn(),
  warn: vi.fn(),
};

function createMockProvider(): any {
  return {
    getPackageConfig: vi.fn(),
    getProjectDefinition: vi.fn(),
    projectDir: '/test/project',
  };
}

function createGraph(resolution: DependencyResolution): any {
  return {
    getDirectDependents: vi.fn().mockReturnValue([]),
    resolveDependencies: vi.fn().mockReturnValue(resolution),
  };
}

function createResolution(
  levels: string[][],
  deps: Record<string, string[]> = {},
): DependencyResolution {
  const allNodes = new Map<string, any>();

  for (const level of levels) {
    for (const name of level) {
      allNodes.set(name, {
        dependencies: new Set(),
        dependents: new Set(),
        name,
      });
    }
  }

  for (const [name, depNames] of Object.entries(deps)) {
    const node = allNodes.get(name);
    if (node) {
      for (const depName of depNames) {
        const depNode = allNodes.get(depName);
        if (depNode) {
          node.dependencies.add(depNode);
          depNode.dependents.add(node);
        }
      }
    }
  }

  return {
    allPackages: [...allNodes.values()],
    circularDependencies: undefined,
    levels: levels.map(level => level.map(name => allNodes.get(name)!)),
  };
}

describe('InstallOrchestrator', () => {
  let orchestrator: InstallOrchestrator;
  let mockProvider: any;
  let mockResolution: DependencyResolution;
  let mockInstallPackage: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    mockProvider = createMockProvider();

    // Default: single level, two packages
    mockResolution = createResolution([['pkg-a', 'pkg-b']]);

    // Mock PackageInstaller
    mockInstallPackage = vi.fn().mockResolvedValue({skipped: false});
    vi.mocked(PackageInstaller).mockImplementation(function (this: any) {
      this.install = mockInstallPackage;
      return this;
    } as any);

    orchestrator = new InstallOrchestrator(
      {resolveDependencies: vi.fn().mockReturnValue(mockResolution)} as any,
      new PackageInstaller({} as any, mockProvider, {}, mockLogger),
      {},
      mockLogger,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('installAll', () => {
    it('should install all packages in single level concurrently', async () => {
      const result = await orchestrator.installAll(['pkg-a', 'pkg-b']);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(2);
      expect(result.failedPackages).toHaveLength(0);
      expect(result.skippedPackages).toHaveLength(0);
      expect(mockInstallPackage).toHaveBeenCalledTimes(2);
    });

    it('should respect dependency levels and install sequentially across levels', async () => {
      mockResolution = createResolution(
        [['pkg-a'], ['pkg-b']],
        {'pkg-b': ['pkg-a']},
      );

      orchestrator = new InstallOrchestrator(
      {resolveDependencies: vi.fn().mockReturnValue(mockResolution)} as any,
      new PackageInstaller({} as any, mockProvider, {}, mockLogger),
      {},
      mockLogger,
    );

      const result = await orchestrator.installAll(['pkg-b']);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(2);
      expect(mockInstallPackage).toHaveBeenCalledTimes(2);
    });

    it('should skip dependents when a dependency fails', async () => {
      mockResolution = createResolution(
        [['pkg-a'], ['pkg-b']],
        {'pkg-b': ['pkg-a']},
      );

      orchestrator = new InstallOrchestrator(
      {resolveDependencies: vi.fn().mockReturnValue(mockResolution)} as any,
      new PackageInstaller({} as any, mockProvider, {}, mockLogger),
      {},
      mockLogger,
    );

      // Make pkg-a fail
      mockInstallPackage.mockRejectedValue(new Error('Install failed'));

      const result = await orchestrator.installAll(['pkg-b']);

      expect(result.success).toBe(false);
      expect(result.failedPackages).toContain('pkg-a');
      expect(result.skippedPackages).toContain('pkg-b');

      const pkgBResult = result.results.find(r => r.packageName === 'pkg-b');
      expect(pkgBResult?.skipped).toBe(true);
    });

    it('should skip transitive dependents of a skipped (not just failed) dependency', async () => {
      // A -> B -> C: A fails, B is skipped (not failed), C must also be skipped.
      mockResolution = createResolution(
        [['pkg-a'], ['pkg-b'], ['pkg-c']],
        {'pkg-b': ['pkg-a'], 'pkg-c': ['pkg-b']},
      );

      orchestrator = new InstallOrchestrator(
      {resolveDependencies: vi.fn().mockReturnValue(mockResolution)} as any,
      new PackageInstaller({} as any, mockProvider, {}, mockLogger),
      {},
      mockLogger,
    );

      mockInstallPackage.mockRejectedValue(new Error('Install failed'));

      const result = await orchestrator.installAll(['pkg-c']);

      expect(result.failedPackages).toContain('pkg-a');
      expect(result.skippedPackages).toContain('pkg-b');
      expect(result.skippedPackages).toContain('pkg-c');
      expect(mockInstallPackage).toHaveBeenCalledTimes(1);

      const pkgCResult = result.results.find(r => r.packageName === 'pkg-c');
      expect(pkgCResult?.skipped).toBe(true);
    });

    it('should throw DependencyError on circular dependencies', async () => {
      const circularResolution: DependencyResolution = {
        allPackages: [],
        circularDependencies: [['pkg-a', 'pkg-b', 'pkg-a']],
        levels: [],
      };

      const circularOrchestrator = new InstallOrchestrator(
      {resolveDependencies: vi.fn().mockReturnValue(circularResolution)} as any,
      new PackageInstaller({} as any, mockProvider, {}, mockLogger),
      {},
      mockLogger,
    );

      await expect(circularOrchestrator.installAll(['pkg-a'])).rejects.toThrow(DependencyError);
    });

    it('should filter to requested packages when includeDependencies is false', async () => {
      mockResolution = createResolution(
        [['pkg-a'], ['pkg-b']],
        {'pkg-b': ['pkg-a']},
      );

      const noDepsOrchestrator = new InstallOrchestrator(
      {
        getNode: vi.fn((name: string) => mockResolution.allPackages.find(n => n.name === name)),
        resolveDependencies: vi.fn().mockReturnValue(mockResolution),
      } as any,
      new PackageInstaller({} as any, mockProvider, {}, mockLogger),
      {includeDependencies: false},
      mockLogger,
    );

      const result = await noDepsOrchestrator.installAll(['pkg-b']);

      expect(result.results).toHaveLength(1);
      expect(result.results[0].packageName).toBe('pkg-b');
      expect(mockInstallPackage).toHaveBeenCalledTimes(1);
    });
  });

  describe('regression tests', () => {
    it('should run regression test lookup for installed packages when regressionTest is enabled', async () => {
      const graph = createGraph(mockResolution);
      const regressionOrchestrator = InstallOrchestrator.forArtifact(
        {} as any, mockProvider, graph, {regressionTest: true}, mockLogger,
      );

      await regressionOrchestrator.installAll(['pkg-a', 'pkg-b']);

      expect(graph.getDirectDependents).toHaveBeenCalledWith(['pkg-a', 'pkg-b']);
    });

    it('should not run regression test lookup when regressionTest is not enabled', async () => {
      const graph = createGraph(mockResolution);
      const plainOrchestrator = InstallOrchestrator.forArtifact({} as any, mockProvider, graph, {}, mockLogger);

      await plainOrchestrator.installAll(['pkg-a', 'pkg-b']);

      expect(graph.getDirectDependents).not.toHaveBeenCalled();
    });
  });

  describe('events', () => {
    it('should emit orchestration:start with package count and levels', async () => {
      const events: any[] = [];
      orchestrator.orchestrationBus.on('start', e => events.push(e));

      await orchestrator.installAll(['pkg-a', 'pkg-b']);

      expect(events).toHaveLength(1);
      expect(events[0].totalPackages).toBe(2);
      expect(events[0].totalLevels).toBe(1);
    });

    it('should emit orchestration:complete with results', async () => {
      const events: any[] = [];
      orchestrator.orchestrationBus.on('complete', e => events.push(e));

      await orchestrator.installAll(['pkg-a', 'pkg-b']);

      expect(events).toHaveLength(1);
      expect(events[0].results).toHaveLength(2);
      expect(events[0].totalDuration).toBeGreaterThanOrEqual(0);
    });

    it('should emit orchestration:package:complete for each package', async () => {
      const packageCompletes: any[] = [];
      orchestrator.orchestrationBus.on('package:complete', e => packageCompletes.push(e));

      await orchestrator.installAll(['pkg-a', 'pkg-b']);

      expect(packageCompletes).toHaveLength(2);
      expect(packageCompletes.map(e => e.packageName).sort()).toEqual(['pkg-a', 'pkg-b']);
    });
  });
});
