import {Org} from '@salesforce/core';
import fs from 'fs-extra';
import path from 'node:path';

import type {BuildEventSink} from '../../events/build-event-bus.js';
import type {ProjectDefinitionProvider} from '../../project/providers/project-definition-provider.js';

import ProjectService from '../../project/project-service.js';
import {toSalesforceProjectJson} from '../../project/providers/sfdx-project-adapter.js';
import {BuildError} from '../../types/errors.js';
import Logger from '../../types/logger.js';
import {BuildOptions, PackageType} from '../../types/package.js'
import {PackageVersionValidationDescriptor} from '../../types/validation.js';
import {resolveInstallationKey} from '../../utils/installation-key.js';
import PackageService, {PackageVersionCreateReportProgress, PackageVersionCreateRequestResult} from '../package-service.js';
import SfpmPackage, {SfpmUnlockedPackage} from '../sfpm-package.js';
import {
  Builder, BuilderResult, BuildTaskRegistration, RegisterBuilder,
} from './builder-registry.js';
import {assembleArtifactTask} from './tasks/assemble-artifact-task.js';

/** Lowest API version that honours `calculateTransitiveDependencies`; the SDK silently drops it below this. */
const MIN_CREATE_API_VERSION = 65;

// eslint-disable-next-line new-cap
@RegisterBuilder(PackageType.Unlocked)
export default class UnlockedPackageBuilder implements Builder {
  public tasks: BuildTaskRegistration[] = [];
  private devhub?: Org;
  private logger?: Logger;
  private options: BuildOptions;
  private sfpmPackage: SfpmUnlockedPackage;
  private sink?: BuildEventSink;
  private workingDirectory: string;

  constructor(provider: ProjectDefinitionProvider, sfpmPackage: SfpmPackage, options: BuildOptions, logger?: Logger, sink?: BuildEventSink) {
    if (!(sfpmPackage instanceof SfpmUnlockedPackage)) {
      throw new TypeError(`UnlockedPackageBuilder received incompatible package type: ${sfpmPackage.constructor.name}`);
    }

    this.workingDirectory = provider.getPackageBuildDirectory(sfpmPackage.name)!;
    this.sfpmPackage = sfpmPackage;
    this.options = options;
    this.logger = logger;
    this.sink = sink;

    this.tasks = [
      {factory: assembleArtifactTask(), phase: 'post' as const},
    ];
  }

  public async connect(buildOrg: Org | undefined): Promise<void> {
    if (!buildOrg || !buildOrg.isDevHubOrg()) {
      throw new BuildError(this.sfpmPackage.packageName, 'Must connect to a dev hub org', {
        buildStep: 'connect',
      });
    }

    this.devhub = buildOrg;
  }

  public async exec(): Promise<BuilderResult> {
    if (!this.devhub) {
      throw new Error('Must run connect() before exec()');
    }

    const result = await this.buildPackage();

    // Async validation returns before validation finishes, but never before the version exists.
    // Dependents resolve this version by query, so a build without an ID must not succeed.
    if (!result.SubscriberPackageVersionId) {
      throw new BuildError(
        this.sfpmPackage.packageName,
        `Package version creation returned no package version ID (request ${result.Id}, status ${result.Status})`,
        {buildStep: 'create'},
      );
    }

    this.hydratePackageVersionResult(result);
    const validationDescriptor = this.buildValidationDescriptor(result.Id);

    return {
      packageName: this.sfpmPackage.name,
      packageType: PackageType.Unlocked,
      packageVersionId: this.sfpmPackage.packageVersionId,
      pendingValidation: validationDescriptor,
      version: this.sfpmPackage.version as string,
    };
  }

  private async buildPackage(): Promise<PackageVersionCreateRequestResult> {
    await this.rewriteMetadataPathsForCwd();

    const packageService = new PackageService(this.devhub!, this.logger);

    const buildOptions = (await ProjectService.getInstance(this.workingDirectory)).resolveBuildConfig(this.sfpmPackage.packageName, this.options)

    this.sink?.createStart({
      packageId: this.sfpmPackage.packageId,
      versionNumber: this.sfpmPackage.version || '',
    });

    const validate = Boolean(this.options.validation) && this.options.validation !== 'none';
    const waitTime = buildOptions.waitTime || 120;

    this.logger?.debug(`PackageVersion.create options: packageId=${this.sfpmPackage.packageId}, `
      + `version=${this.sfpmPackage.version}, validation=${validate}, isOrgDependent=${this.sfpmPackage.isOrgDependent}`);

    const tracker: {lastRequestId?: string; lastStatus?: string} = {
      lastRequestId: undefined,
      lastStatus: undefined,
    }

    if (this.sfpmPackage.isOrgDependent && validate) {
      this.logger?.debug('Async org validation not available for org-dependent unlocked packages. Defaulting to synchronous.');
    }

    const installationKey = resolveInstallationKey(buildOptions.unlocked?.installationKeys, this.sfpmPackage.packageName);

    try {
      return await packageService.createPackageVersion(
        this.sfpmPackage.packageId,
        {
          apiVersion: this.resolveCreateApiVersion(),
          asyncvalidation: !this.sfpmPackage.isOrgDependent && validate,
          codecoverage: validate,
          definitionfile: buildOptions.unlocked?.definitionFile,
          installationkey: installationKey,
          installationkeybypass: installationKey ? undefined : true,
          projectPath: this.workingDirectory,
          skipvalidation: !validate,
          tag: buildOptions.unlocked?.tag ?? this.sfpmPackage.tag,
          versionnumber: this.sfpmPackage.getVersionNumber('salesforce'),
          wait: waitTime,
        },
        progress => this.handleProgress(progress, tracker),
      )
    } catch (error) {
      return this.handleFailure(packageService, error, tracker, waitTime);
    }
  }

  private buildValidationDescriptor(requestId: string | undefined): PackageVersionValidationDescriptor | undefined {
    if (!this.options.validation || this.options.validation === 'none') return undefined;
    if (!requestId) return undefined;

    return {
      devhub: this.devhub?.getUsername() ?? 'unknown',
      operationType: 'package-version-request',
      packageName: this.sfpmPackage.packageName,
      packageVersionRequestId: requestId,
      startedAt: new Date().toISOString(),
    }
  }

  /**
   * Handle a failed PackageVersion.create call. Attempts verify-after-failure
   * recovery via getCreateStatus, detects timeouts, and formats error messages.
   *
   * Returns the create result only when the version exists server-side despite the client error.
   * Throws in all other cases.
   */
  private async handleFailure(
    packageService: PackageService,
    error: any,
    tracker: {lastRequestId?: string; lastStatus?: string},
    waitTime: number,
  ): Promise<PackageVersionCreateRequestResult> {
    const {lastRequestId, lastStatus} = tracker;

    if (lastRequestId) {
      try {
        this.logger?.debug(`Create failed for ${this.sfpmPackage.packageName}, verifying server-side status (request ${lastRequestId})...`);
        const status = await packageService.getVersionCreateStatus(lastRequestId);

        // PerformingValidations: the version exists, only async validation is outstanding
        if (['PerformingValidations', 'Success'].includes(status.Status) && status.SubscriberPackageVersionId) {
          this.logger?.info('Package version creation succeeded server-side despite client error');
          return status;
        }

        if (status.Status === 'Error') {
          const serverErrors = status.Error?.map((e: any) =>
            typeof e === 'string' ? e : e.Message).join('; ') ?? 'Unknown server error';
          this.logger?.error(`Server-side creation failed: ${serverErrors}`);
          throw new BuildError(this.sfpmPackage.packageName, `Unable to create ${this.sfpmPackage.packageName}:\n${serverErrors}`, {
            buildStep: 'create',
            cause: error,
          });
        }

        // Still in progress (Queued / InProgress / Verifying)
        const timeoutMsg = [
          `Package version creation for ${this.sfpmPackage.packageName} was interrupted but is still in progress on the server.`,
          '',
          `  Request ID: ${lastRequestId}`,
          `  Last Status: ${status.Status}`,
          '',
          'Check status with:',
          `  sf package version create report -i ${lastRequestId} -v ${this.devhub!.getUsername()}`,
        ].join('\n');

        this.logger?.error(timeoutMsg);
        throw new BuildError(this.sfpmPackage.packageName, timeoutMsg, {
          buildStep: 'create',
          cause: error,
        });
      } catch (verifyError) {
        // If the verify query itself fails, check if it's our own rethrown error
        if (verifyError instanceof Error && verifyError.cause === error) {
          throw verifyError;
        }

        // Verify query failed (connection still down) — fall through to original error handling
        this.logger?.debug(`Could not verify server-side status: ${verifyError instanceof Error ? verifyError.message : String(verifyError)}`);
      }
    }

    // Detect timeout — the @salesforce/packaging library throws when the
    // polling timeout is exceeded. The error message typically contains
    // "timed out" or the last status is still "InProgress" / "Queued".
    const isTimeout = /timed?\s*out/i.test(error.message)
      || (lastStatus && !['Error', 'Success'].includes(lastStatus));

    if (isTimeout && lastRequestId) {
      const timeoutMsg = [
        `Package version creation for ${this.sfpmPackage.packageName} timed out after ${waitTime} minutes.`,
        'The request is still in progress on the server.',
        '',
        `  Request ID: ${lastRequestId}`,
        `  Last Status: ${lastStatus ?? 'Unknown'}`,
        '',
        'Check status with:',
        `  sf package version create report -i ${lastRequestId} -v ${this.devhub!.getUsername()}`,
      ].join('\n');

      this.logger?.error(timeoutMsg);
      throw new Error(timeoutMsg, {cause: error});
    }

    const details = [
      error.message,
      error.data ? `Data: ${JSON.stringify(error.data)}` : '',
      error.actions?.length ? `Actions: ${error.actions.join(', ')}` : '',
    ].filter(Boolean).join('\n');

    this.logger?.error(`Error during package creation: ${details}`);
    throw new Error(`Unable to create ${this.sfpmPackage.packageName}:\n${details}`, {cause: error});
  }

  /**
   * Handle a lifecycle progress event during package version creation.
   * Tracks the request ID and status, and emits progress events.
   */
  private handleProgress(
    data: PackageVersionCreateReportProgress,
    tracker: {lastRequestId?: string; lastStatus?: string},
  ): void {
    if (data.Id) tracker.lastRequestId = data.Id;
    tracker.lastStatus = data.Status;

    this.sink?.createProgress({
      message: data.Status,
      status: data.Status,
    });

    if (this.logger) {
      this.logger.info(`Status: ${data.Status}`);
      if (data.Error?.length) {
        this.logger.error(`Creation errors: ${data.Error.join('\n')}`);
      }
    }
  }

  /**
   * Apply a successful create result to the package — updates version,
   * emits the completion event, and enforces code coverage if required.
   */
  private hydratePackageVersionResult(result: PackageVersionCreateRequestResult): void {
    if (result.SubscriberPackageVersionId) {
      this.sfpmPackage.packageVersionId = result.SubscriberPackageVersionId;
    }

    if (result.VersionNumber) {
      this.sfpmPackage.version = result.VersionNumber;
      this.logger?.debug(`Updated package version to ${result.VersionNumber}`);
    }

    this.sink?.createComplete({
      codeCoverage: result.CodeCoverage ?? undefined,
      createdDate: result.CreatedDate ?? undefined,
      hasMetadataRemoved: result.HasMetadataRemoved ?? undefined,
      hasPassedCodeCoverageCheck: result.HasPassedCodeCoverageCheck ?? undefined,
      packageId: result.Package2Id ?? '',
      packageVersionCreateRequestId: result.Id,
      packageVersionId: result.SubscriberPackageVersionId ?? '',
      status: result.Status,
      subscriberPackageVersionId: result.SubscriberPackageVersionId ?? '',
      totalNumberOfMetadataFiles: result.TotalNumberOfMetadataFiles ?? undefined,
      totalSizeOfMetadataFiles: result.TotalSizeOfMetadataFiles ?? undefined,
      versionNumber: result.VersionNumber || this.sfpmPackage.version || '',
    });
  }

  /** DevHub API version for the create request. Independent of the source API version. */
  private resolveCreateApiVersion(): string {
    const {apiVersion} = this.sfpmPackage;
    if (Number(apiVersion) >= MIN_CREATE_API_VERSION) return apiVersion;

    const minimum = `${MIN_CREATE_API_VERSION}.0`;
    this.logger?.debug(`Using API ${minimum} instead of ${apiVersion} for package version creation (required to resolve transitive dependencies)`);
    return minimum;
  }

  /**
   * Rewrites seedMetadata / unpackagedMetadata paths in the staged
   * sfdx-project.json so they resolve correctly from process.cwd().
   *
   * The assembly step writes these paths relative to the staging root
   * (where sfdx-project.json lives) — the standard Salesforce convention.
   * However, `@salesforce/packaging` resolves them via
   * `path.join(process.cwd(), relativePath)` instead of relative to the
   * project root. This method bridges that gap by converting the paths
   * from staging-dir-relative to CWD-relative, so `path.join` normalises
   * the ".." segments to the correct absolute path.
   */
  private async rewriteMetadataPathsForCwd(): Promise<void> {
    const projectJsonPath = path.join(this.workingDirectory, 'sfdx-project.json');
    if (!await fs.pathExists(projectJsonPath)) return;

    const projectJson = await fs.readJson(projectJsonPath);
    const pkg = projectJson.packageDirectories?.[0];
    if (!pkg) return;

    let modified = false;
    const cwd = process.cwd();

    if (pkg.seedMetadata?.path) {
      const absolutePath = path.resolve(this.workingDirectory, pkg.seedMetadata.path);
      pkg.seedMetadata.path = path.relative(cwd, absolutePath);
      modified = true;
    }

    if (pkg.unpackagedMetadata?.path) {
      const absolutePath = path.resolve(this.workingDirectory, pkg.unpackagedMetadata.path);
      pkg.unpackagedMetadata.path = path.relative(cwd, absolutePath);
      modified = true;
    }

    if (modified) {
      await fs.writeJson(projectJsonPath, projectJson, {spaces: 4});
      this.logger?.debug('Rewrote metadata paths in staged sfdx-project.json relative to CWD');
    }
  }
}
