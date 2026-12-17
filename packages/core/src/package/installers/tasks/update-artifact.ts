import type {SfpmPackageSource} from '../../../types/artifact.js';

import {SourceHasher} from '../../../utils/source-hasher.js';
import PackageManager from '../../package-manager.js';
import {SfpmMetadataPackage} from '../../sfpm-package.js';
import {InstallTask, InstallTaskContext} from '../installer-registry.js';

export default class UpdateArtifactTask implements InstallTask {
  public name = 'update-artifact';

  public constructor(private ctx: InstallTaskContext) {}

  public async exec(): Promise<void> {
    const {logger, sfpmPackage, targetOrg} = this.ctx;

    const artifactService = PackageManager.getInstance(targetOrg, logger).getArtifactService();

    // Prefer the dist-build sourceHash (commit/branch/tag still require a git
    // checkout, which artifact-provider installs from node_modules don't have).
    // When deploying straight from workspace source with no dist/ build yet
    // (e.g. pool fill --use-local-source), compute the hash directly from the
    // live component set so artifact tracking still gets a real checksum
    // instead of silently skipping it.
    const sourceHash = sfpmPackage.sourceHash
      ?? (sfpmPackage instanceof SfpmMetadataPackage ? await SourceHasher.calculate(sfpmPackage) : undefined);
    const source: SfpmPackageSource | undefined = sourceHash ? {sourceHash} : undefined;

    await artifactService.upsertArtifact(sfpmPackage, source);
    await artifactService.createHistoryRecord(sfpmPackage, {
      deployId: this.ctx.installId,
    }, source);
  }
}
