import type {LocalValidator, Logger, ProjectDefinitionProvider} from '@b64hub/sfpm-core';

import path from 'node:path';

import {NimbusLocalValidator} from './adapters/nimbus/nimbus-local-validator.js';
import {NimbusValidationEventBus} from './types/validation-event-bus.js';

export interface CreateLocalValidatorOptions {
  /** Let the tool keep a background process warm between calls, if it supports one. @default false */
  daemon?: boolean;
  logger: Logger;
  projectConfig: Pick<ProjectDefinitionProvider, 'getAllPackageDefinitions' | 'getDependencies' | 'projectDir'>;
}

/**
 * Create the {@link LocalValidator} for a project.
 *
 * This is the only place that picks a concrete adapter. Consumers depend on the
 * port from `@b64hub/sfpm-core`, so supporting another tool means adding an
 * adapter and choosing it here.
 */
export function createLocalValidator(options: CreateLocalValidatorOptions): LocalValidator {
  const {daemon = false, logger, projectConfig} = options;

  const manifests = projectConfig.getAllPackageDefinitions().map(def => ({
    declaredDependencies: new Set(projectConfig.getDependencies(def.name).map(d => d.name)),
    packageId: def.name,
    packagePath: path.join(projectConfig.projectDir, def.path),
  }));

  return new NimbusLocalValidator(
    {
      config: {daemon: {autoStart: daemon, autoStop: true, enabled: daemon}},
      eventBus: new NimbusValidationEventBus(),
      logger,
    },
    manifests,
  );
}
