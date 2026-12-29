import path from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';

vi.mock('../src/adapters/nimbus/nimbus-local-validator.js', () => ({
  NimbusLocalValidator: vi.fn(),
}));

import {NimbusLocalValidator} from '../src/adapters/nimbus/nimbus-local-validator.js';
import {createLocalValidator} from '../src/create-local-validator.js';

const logger = {
  debug: vi.fn(), error: vi.fn(), info: vi.fn(), trace: vi.fn(), warn: vi.fn(),
};

const projectConfig = {
  getAllPackageDefinitions: () => [{name: 'pkg-a', path: 'packages/a'}, {name: 'pkg-b', path: 'packages/b'}],
  getDependencies: (name: string) => (name === 'pkg-b' ? [{name: 'pkg-a'}] : []),
  projectDir: '/project',
} as any;

describe('createLocalValidator', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('builds a manifest per package with its path and declared dependencies', () => {
    createLocalValidator({logger, projectConfig});

    expect(vi.mocked(NimbusLocalValidator).mock.calls[0][1]).toEqual([
      {declaredDependencies: new Set(), packageId: 'pkg-a', packagePath: path.join('/project', 'packages/a')},
      {declaredDependencies: new Set(['pkg-a']), packageId: 'pkg-b', packagePath: path.join('/project', 'packages/b')},
    ]);
  });

  it.each([
    [undefined, false],
    [true, true],
  ])('daemon: %s → enabled: %s', (daemon, enabled) => {
    createLocalValidator({daemon, logger, projectConfig});

    expect(vi.mocked(NimbusLocalValidator).mock.calls[0][0].config.daemon)
      .toEqual({autoStart: enabled, autoStop: true, enabled});
  });
});
