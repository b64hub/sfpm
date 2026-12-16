import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';

// UpdateArtifactTask delegates the actual record writes to ArtifactService
// (covered in artifact-service.test.ts) — this suite is scoped to the task's
// own logic: resolving which sourceHash to pass along.
const {mockArtifactService, mockGetInstance} = vi.hoisted(() => {
  const _mockArtifactService = {
    createHistoryRecord: vi.fn(),
    upsertArtifact: vi.fn(),
  };
  return {
    mockArtifactService: _mockArtifactService,
    mockGetInstance: vi.fn().mockReturnValue({getArtifactService: () => _mockArtifactService}),
  };
});

const {mockCalculate} = vi.hoisted(() => ({mockCalculate: vi.fn()}));

vi.mock('../../../../src/package/package-manager.js', () => ({
  default: {getInstance: mockGetInstance},
}));

vi.mock('../../../../src/utils/source-hasher.js', () => ({
  SourceHasher: {calculate: mockCalculate},
}));

import UpdateArtifactTask from '../../../../src/package/installers/tasks/update-artifact.js';
import {SfpmSourcePackage} from '../../../../src/package/sfpm-package.js';

describe('UpdateArtifactTask', () => {
  let sfpmPackage: SfpmSourcePackage;

  beforeEach(() => {
    vi.clearAllMocks();
    sfpmPackage = new SfpmSourcePackage('test-package', '/tmp/project');
    sfpmPackage.version = '1.0.0';
  });

  it('uses the dist-build sourceHash when already present', async () => {
    sfpmPackage.sourceHash = 'dist-hash';

    const task = new UpdateArtifactTask({
      installId: 'deploy-1', sfpmPackage, targetOrg: {} as any, workingDirectory: '/proj',
    });
    await task.exec();

    expect(mockCalculate).not.toHaveBeenCalled();
    expect(mockArtifactService.upsertArtifact).toHaveBeenCalledWith(sfpmPackage, {sourceHash: 'dist-hash'});
  });

  it('falls back to a live-computed hash for source/unlocked packages with no dist build', async () => {
    mockCalculate.mockResolvedValue('live-hash');

    const task = new UpdateArtifactTask({
      installId: 'deploy-1', sfpmPackage, targetOrg: {} as any, workingDirectory: '/proj',
    });
    await task.exec();

    expect(mockCalculate).toHaveBeenCalledWith(sfpmPackage);
    expect(mockArtifactService.upsertArtifact).toHaveBeenCalledWith(sfpmPackage, {sourceHash: 'live-hash'});
    expect(mockArtifactService.createHistoryRecord).toHaveBeenCalledWith(
      sfpmPackage,
      {deployId: 'deploy-1'},
      {sourceHash: 'live-hash'},
    );
  });
});
