import {
  BuildOrchestrator,
  type BuildOrchestratorOptions,
  type BuildOrg,
  type BuildWatcherPayload, LifecycleEngine,
  LocalValidator,
  Logger,
  OrchestrationResult,
  PackageBuildResult,
  PackageType, parseInstallationKeys, type PendingValidationDescriptor, ProjectDefinitionProvider,
  ProjectService,
  ValidationEventBus,
  ValidationLevel,
  ValidationResolver,
  type WatcherState,
} from '@b64hub/sfpm-core'
import {ScratchOrgProvider} from '@b64hub/sfpm-orgs'
import {createTracer} from '@b64hub/sfpm-telemetry'
import {NimbusLocalValidator, NimbusValidationEventBus} from '@b64hub/sfpm-validation'
import {
  Args, Flags,
} from '@oclif/core'
import {ConfigAggregator, Org} from '@salesforce/core'
// Register SFDMU data builder (side-effect import triggers decorator registration)
import '@b64hub/sfpm-sfdmu'
import chalk from 'chalk'
import EventEmitter from 'node:events'
import path from 'node:path'

import type {OutputMode} from '../../ui/utils/renderer-utils.js'

import SfpmCommand from '../../sfpm-command.js'
import {attachBuildBridge} from '../../ui/adapters/build-event-bridge.js'
import {renderApp} from '../../ui/renderers/run-orchestrator.js'
import {resolvePackageInputs} from '../../utils/package-resolver.js'
import {resolveCliProjectDir} from '../../utils/project-dir.js'
import {forkWatcher, validationRunnerScript} from '../../utils/watcher.js'

interface ResolvedBuildFlags {
  async: boolean;
  autoCreatedBuildOrg?: {devhub: Org; username: string};
  buildOptions: BuildOrchestratorOptions;
  buildOrgUsername?: string;
  devhubUsername?: string;
  mode: OutputMode;
  noDependencies: boolean;
  packages: string[];
  projectDir: string;
  resolvedPackages: string[];
  sfpmConfig: any;
  validation: ValidationLevel;
  waitMinutes: number;
}

export default class Build extends SfpmCommand {
  static override args = {
    packages: Args.string({
      description: 'package(s) to build',
      required: true,
    }),
  }
  static override description = 'Build packages'
  /**
   * Lifecycle stage: **build**
   *
   * Operations executed per package:
   * - `build:pre`  — before each package build starts
   * - `build:post` — after each package build succeeds
   */
  static override examples = [
    '<%= config.bin %> <%= command.id %> my-package -v my-devhub',
    '<%= config.bin %> <%= command.id %> my-package -v my-devhub --plain',
    '<%= config.bin %> <%= command.id %> my-package -v my-devhub --json',
    '<%= config.bin %> <%= command.id %> my-package -v my-devhub --force',
    '<%= config.bin %> <%= command.id %> package-a package-b -v my-devhub',
  ]
  static override flags = {
    async: Flags.boolean({description: 'return immediately without waiting for validation results'}),
    'build-number': Flags.string({char: 'b', description: 'build number'}),
    'build-org': Flags.string({char: 'o', description: 'target org for source package validation (deploy + test)'}),
    force: Flags.boolean({char: 'f', description: 'build even if no source changes detected', env: 'SFPM_FORCE_BUILD'}),
    'installation-key': Flags.string({char: 'k', description: 'installation key for unlocked packages; repeat as <package>=<key>, or a bare value as the default', multiple: true}),
    'no-dependencies': Flags.boolean({default: false, description: 'build the specified packages without their transitive dependencies'}),
    'source-only': Flags.boolean({description: 'route all packages through source deployment (no DevHub, no package version IDs)', env: 'SFPM_SOURCE_ONLY'}),
    tag: Flags.string({char: 't', description: 'package version tag for unlocked packages (passed to sf package version create --tag)'}),
    'target-dev-hub': Flags.string({
      char: 'v',
      async defaultHelp() {
        try {
          const configAggregator = await ConfigAggregator.create();
          return configAggregator.getPropertyValue<string>('target-dev-hub') ?? undefined;
        } catch {

        }
      },
      description: 'target dev hub username',
      env: 'SF_DEV_HUB',
    }),
    turbo: Flags.boolean({description: 'single-package mode for external orchestrators (implies --no-dependencies)'}),
    validation: Flags.string({
      char: 'l',
      default: 'local',
      description: 'validation level (use --validation none to skip)',
      options: ['local', 'org', 'full', 'none'],
    }),
    wait: Flags.integer({
      char: 'w', default: 120, description: 'timeout in minutes for package version creation', min: 1,
    }),
  }
  static override strict = false

  public async execute(): Promise<OrchestrationResult<PackageBuildResult> | void> {
    const resolved = await this.resolveFlags()

    // Auto-create a scratch org for source validation if needed
    await this.ensureBuildOrg(resolved)

    // Create lifecycle engine and register hooks from config
    const lifecycle = LifecycleEngine.stage('build');
    for (const hooks of resolved.sfpmConfig.hooks ?? []) {
      lifecycle.use(hooks);
    }

    try {
      return await this.buildOrchestrated(resolved)
    } finally {
      // Clean up auto-created scratch org (skip if --async defers to watcher)
      if (resolved.autoCreatedBuildOrg && !resolved.async) {
        await this.cleanupBuildOrg(resolved)
      }
    }
  }

  private async buildOrchestrated(resolved: ResolvedBuildFlags): Promise<OrchestrationResult<PackageBuildResult> | void> {
    const projectService = await ProjectService.getInstance(resolved.projectDir);
    const projectConfig = projectService.getDefinitionProvider();
    const projectGraph = projectService.getProjectGraph();

    // Resolve BuildOrg from resolved options
    const buildOrg: BuildOrg = {}
    if (resolved.devhubUsername) {
      buildOrg.devhub = await Org.create({aliasOrUsername: resolved.devhubUsername})
    }

    if (resolved.buildOrgUsername) {
      buildOrg.buildOrg = await Org.create({aliasOrUsername: resolved.buildOrgUsername})
    }

    const isInk = resolved.mode !== 'json';
    const uiBus = isInk ? new EventEmitter() : undefined;
    // With --async the build ends once the version exists; the watcher owns validation.
    const validationBus = isInk && !resolved.async ? new ValidationEventBus() : undefined;

    const {logger: pinoLogger, logPath} = this.createRunLogger(uiBus);
    const localValidator = this.initLocalValidator(projectConfig, resolved.validation, pinoLogger);

    const orchestrator = BuildOrchestrator.create(
      projectConfig,
      buildOrg,
      projectGraph,
      {...resolved.buildOptions, includeDependencies: !resolved.noDependencies},
      pinoLogger,
      localValidator,
    )

    let inkInstance: ReturnType<typeof renderApp> | undefined;

    if (uiBus) {
      attachBuildBridge(orchestrator.buildBus, orchestrator.orchestrationBus, uiBus, validationBus);
      const orgUsername = resolved.buildOrgUsername ?? resolved.devhubUsername;
      inkInstance = renderApp(uiBus, {
        logPath,
        mode: resolved.mode === 'interactive' ? 'interactive' : 'plain',
        org: orgUsername ? {alias: orgUsername} : undefined,
      });
    }

    const tracer = createTracer({serviceName: 'sfpm-cli'})
    tracer.subscribe({build: orchestrator.buildBus, orchestration: orchestrator.orchestrationBus})

    try {
      const result = await orchestrator.buildAll(resolved.resolvedPackages)
      await tracer.shutdown()

      if (!result.success) {
        // Let the app self-exit after rendering its failed terminal state.
        // this.error() below throws (and eventually exits the process), so it
        // must run after ink has rendered, not before: doing this check first
        // would race React's async render and freeze the screen mid-step.
        if (inkInstance) {
          await inkInstance.waitUntilExit();
          inkInstance = undefined;
        }

        const failedDetails = result.results
        .filter(r => !r.success)
        .map(r => `  - ${r.packageName}: ${(r.error ?? 'unknown error').replaceAll(/\s+/g, ' ').trim()}`);
        const message = failedDetails.length > 0
          ? `Build failed for ${failedDetails.length} package(s):\n${failedDetails.join('\n')}`
          : `Build failed for: ${result.failedPackages.join(', ')}`;
        this.error(message, {exit: 1})
      }

      await this.handleResult(result, resolved, pinoLogger, validationBus, inkInstance);
      return result;
    } catch (error) {
      // Already a formatted oclif error (e.g. from handleResult's validation
      // failure reporting) — rethrow as-is instead of re-wrapping with exit 2.
      if (error && typeof error === 'object' && 'oclif' in error) throw error

      if (error instanceof Error) {
        this.error(error.message, {exit: 2})
      }

      throw error
    } finally {
      inkInstance?.unmount();
    }
  }

  /**
   * Delete an auto-created scratch org after the build completes.
   */
  private async cleanupBuildOrg(resolved: ResolvedBuildFlags): Promise<void> {
    if (!resolved.autoCreatedBuildOrg) return

    const {devhub: hubOrg, username} = resolved.autoCreatedBuildOrg

    try {
      const scratchOrg = await Org.create({aliasOrUsername: username})
      await scratchOrg.deleteFrom(hubOrg)
      if (resolved.mode === 'plain') this.log(`Build org ${chalk.cyan(username)} deleted`)
    } catch (error) {
      this.sfpmLogger?.warn(`Failed to delete auto-created build org ${username}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  /**
   * Auto-create a scratch org for source package validation when no --build-org is provided.
   *
   * Only creates an org when:
   * - No explicit --build-org flag
   * - Validation is not skipped
   * - At least one resolved package is a Source package
   */
  private async ensureBuildOrg(resolved: ResolvedBuildFlags): Promise<void> {
    if (resolved.buildOrgUsername || resolved.buildOptions.validation === 'none' || resolved.buildOptions.validation === 'local') return

    // Check if any resolved package is a Source package
    const projectService = await ProjectService.getInstance(resolved.projectDir)
    const projectConfig = projectService.getDefinitionProvider()
    const hasSourcePackage = resolved.resolvedPackages.some(pkg => {
      try {
        return projectConfig.getPackageType(pkg) === PackageType.Source
      } catch {
        return false
      }
    })

    if (!hasSourcePackage) return

    if (!resolved.devhubUsername) {
      this.error('A target dev hub is required to auto-create a build org for source validation. Specify one with --target-dev-hub (-v).', {exit: 1})
    }

    if (resolved.mode === 'plain') this.log('Creating scratch org for source validation...')

    const hubOrg = await Org.create({aliasOrUsername: resolved.devhubUsername})
    const provider = new ScratchOrgProvider(hubOrg)

    const scratchDefPath = path.join(resolved.projectDir, 'config', 'project-scratch-def.json')
    const alias = `sfpm-build-${Date.now()}`

    const scratchOrg = await provider.createOrg({
      alias,
      definitionfile: scratchDefPath,
      durationDays: 1,
      noancestors: true,
      nonamespace: true,
    })

    const {username} = scratchOrg.auth
    if (!username) {
      this.error('Failed to create scratch org: no username returned', {exit: 1})
    }

    if (resolved.mode === 'plain') this.log(`Build org created: ${chalk.cyan(username)}`)

    resolved.buildOrgUsername = username
    resolved.autoCreatedBuildOrg = {devhub: hubOrg, username}
  }

  private async handleResult(result: OrchestrationResult<PackageBuildResult>, buildFlags: ResolvedBuildFlags, logger: Logger, validationBus?: ValidationEventBus, inkInstance?: ReturnType<typeof renderApp>): Promise<void> {
    const pendingValidations = result.results
    .map(r => r.result?.pendingValidation)
    .filter((r): r is PendingValidationDescriptor => r !== null && r !== undefined)

    if (inkInstance && validationBus && !buildFlags.async) {
      // Ink path: validation runs while ink is still mounted.
      // The bridge already wired validationBus → uiBus; just drive the resolver.
      if (pendingValidations.length > 0) {
        await this.resolveValidationsInline(pendingValidations, buildFlags, logger, validationBus)
        // Validation is async enough that React has rendered all events by now.
        inkInstance?.unmount();
      } else {
        // No validation: let the app self-exit after rendering its terminal state.
        // Calling unmount() immediately would race React's async render and drop
        // the final package:complete update from the screen.
        await inkInstance?.waitUntilExit();
      }

      inkInstance = undefined;
    } else {
      // Non-ink path or async: let the final state render before handing off to the existing handler.
      await inkInstance?.waitUntilExit();
      inkInstance = undefined;

      await this.handleValidationResults(pendingValidations, buildFlags, logger)
    }
  }

  /**
   * Handle pending validations: resolve inline or fork a background watcher.
   *
   * - No `--async`: resolve all validations inline with ValidationResolver.
   * - `--async`: fork watcher process for background resolution.
   */
  private async handleValidationResults(
    pendingValidations: PendingValidationDescriptor[],
    resolved: ResolvedBuildFlags,
    logger: Logger,
  ): Promise<void> {
    if (pendingValidations.length === 0) return

    if (resolved.async) {
      await this.handleValidationResultsAsync(pendingValidations, resolved);
      return;
    }

    await this.resolveValidationsInline(pendingValidations, resolved, logger);
  }

  private async handleValidationResultsAsync(pendingValidations: PendingValidationDescriptor[], resolved: ResolvedBuildFlags): Promise<void> {
    if (resolved.mode !== 'json') {
      this.log(chalk.yellow('\nValidation results will be available asynchronously.'));
    }

    const payload: BuildWatcherPayload = {
      ...(resolved.autoCreatedBuildOrg && {
        cleanupBuildOrg: {
          devhubUsername: resolved.devhubUsername ?? '',
          username: resolved.autoCreatedBuildOrg.username,
        },
      }),
      validations: pendingValidations,
    };

    const state: WatcherState = {
      auth: {username: resolved.devhubUsername ?? ''},
      createdAt: Date.now(),
      jobType: 'build',
      payload,
      projectDir: resolved.projectDir,
      timeoutMs: resolved.waitMinutes * 60 * 1000,
      updatedAt: Date.now(),
      watcherStatus: 'starting',
    };

    const {pid} = await forkWatcher(state, validationRunnerScript());
    const pkgNames = pendingValidations.map(pv => pv.packageName).join(', ');

    if (resolved.mode !== 'json') {
      this.log(chalk.yellow(`\nValidation watcher started ${chalk.dim(`(PID ${pid})`)} for: ${chalk.bold(pkgNames)}`));
      this.log(chalk.dim('Run \'sfpm watch status\' to check progress.'));
    }
  }

  /**
   * Build local validator for compile + dependency checks (all modes except 'none').
   * Created here so it shares the run logger.
   * @param validation
   * @param provider
   * @param logger
   */
  private initLocalValidator(provider: ProjectDefinitionProvider, validation: ValidationLevel, logger: Logger): LocalValidator | undefined {
    let localValidator: NimbusLocalValidator | undefined;

    if (validation === 'local' || validation === 'full') {
      const manifests = provider.getAllPackageDefinitions().map(def => ({
        declaredDependencies: new Set(provider.getDependencies(def.name).map(d => d.name)),
        packageId: def.name,
        packagePath: path.join(provider.projectDir, def.path),
      }));

      localValidator = new NimbusLocalValidator(
        {
          config: {
            daemon: {autoStart: true, autoStop: true, enabled: true},
          },
          eventBus: new NimbusValidationEventBus(),
          logger,
        },
        manifests,
      );
    }

    return localValidator;
  }

  /**
   * Parse and validate flags, resolve project context, compose BuildOptions.
   */
  private async resolveFlags(): Promise<ResolvedBuildFlags> {
    const {args, argv, flags} = await this.parse(Build)

    const packages = argv.length > 0 ? argv as string[] : [args.packages]
    if (!packages || packages.length === 0) {
      this.error('At least one package name is required')
    }

    // --turbo: single-package mode for external orchestrators
    if (flags.turbo) {
      if (packages.length !== 1) {
        this.error('--turbo requires exactly one package name', {exit: 1})
      }

      flags['no-dependencies'] = true
      flags.force = true
    }

    const projectDir = resolveCliProjectDir();

    const projectService = await ProjectService.getInstance(projectDir);
    const projectConfig = projectService.getDefinitionProvider();
    const sfpmConfig = projectService.getSfpmConfig();

    // Resolve user input to canonical scoped package names
    const resolvedPackages = await resolvePackageInputs(packages, projectConfig, {json: this.outputMode === 'json'})

    if (flags.turbo) {
      // getPackageDir() already returns an absolute path — don't re-join with projectDir
      this.turboResultDir = projectConfig.getPackageDir(resolvedPackages[0]);
    }

    const validation = flags.validation as ValidationLevel;

    // Resolve devhub (not required when validation doesn't need an org)
    const needsOrg = validation === 'org' || validation === 'full';
    const needsDevHub = needsOrg && !flags['source-only'];
    let devhubUsername = flags['target-dev-hub']
    if (!devhubUsername && needsDevHub) {
      const configAggregator = await ConfigAggregator.create()
      devhubUsername = configAggregator.getPropertyValue<string>('target-dev-hub') ?? undefined
    }

    if (!devhubUsername && needsDevHub) {
      this.error('A target dev hub is required. Specify one with --target-dev-hub (-v) or set a default with: sf config set target-dev-hub=<username>', {exit: 1})
    }

    const mode = this.outputMode;

    const buildOptions: BuildOrchestratorOptions = {
      buildNumber: flags['build-number'],
      force: flags.force,
      unlocked: {installationKeys: flags['installation-key']?.length ? parseInstallationKeys(flags['installation-key']) : undefined, sourceOnly: flags['source-only'], tag: flags.tag},
      validation,
      waitTime: flags.wait,
    }

    return {
      async: flags.async ?? false,
      buildOptions,
      buildOrgUsername: flags['build-org'],
      devhubUsername,
      mode,
      noDependencies: flags['no-dependencies'],
      packages,
      projectDir,
      resolvedPackages,
      sfpmConfig,
      validation,
      waitMinutes: flags.wait,
    }
  }

  private async resolveValidationsInline(
    descriptors: PendingValidationDescriptor[],
    resolved: ResolvedBuildFlags,
    logger: Logger,
    externalBus?: ValidationEventBus,
  ): Promise<void> {
    const projectService = await ProjectService.getInstance(resolved.projectDir);

    if (externalBus) {
      // Ink path: the bus is already wired to uiBus by attachBuildBridge.
      // Run the resolver silently — the App handles all display.
      const resolver = new ValidationResolver(
        projectService.getDefinitionProvider(),
        projectService.getProjectGraph(),
        logger,
        externalBus,
      );
      const results = await resolver.resolve(descriptors, {
        maxWaitMs: resolved.waitMinutes * 60 * 1000,
      });
      const failures: string[] = [];
      for (const [packageName, result] of results) {
        if (result.status === 'failed') failures.push(`${packageName}: ${(result.error ?? 'unknown error').replaceAll(/\s+/g, ' ').trim()}`);
      }

      if (failures.length > 0) {
        this.error(`Validation failed for ${failures.length} package(s):\n${failures.map(f => `  - ${f}`).join('\n')}`, {exit: 1});
      }

      return;
    }

    // json path only — interactive/plain both go through the ink branch
    // above via externalBus. json mode is fully silent during the run.
    const resolver = new ValidationResolver(
      projectService.getDefinitionProvider(),
      projectService.getProjectGraph(),
      logger,
    );

    const results = await resolver.resolve(descriptors, {
      maxWaitMs: resolved.waitMinutes * 60 * 1000,
    });

    const failures: string[] = [];
    for (const [packageName, result] of results) {
      if (result.status === 'failed') failures.push(`${packageName}: ${(result.error ?? 'unknown error').replaceAll(/\s+/g, ' ').trim()}`);
    }

    if (failures.length > 0) {
      this.error(`Validation failed for ${failures.length} package(s):\n${failures.map(f => `  - ${f}`).join('\n')}`, {exit: 1});
    }
  }
}
