/**
 * Adapter for converting between SFPM's canonical ProjectDefinition and
 * Salesforce's sfdx-project.json format.
 *
 * - Write: ProjectDefinition → sfdx-project.json (for disk writes / @salesforce/core)
 * - Read:  sfdx-project.json → ProjectDefinition (for legacy mode)
 */

import type {PackageType} from '../../types/package.js';
import type {PackageDefinition, ProjectDefinition} from '../../types/project.js';

import {SUBSCRIBER_PKG_VERSION_ID_PREFIX} from '../../types/project.js';
import {stripScope} from '../../utils/scope-utils.js';
import {toSalesforceVersionWithToken} from '../../utils/version-utils.js';

// ---------------------------------------------------------------------------
// Output types for sfdx-project.json
// ---------------------------------------------------------------------------

export interface PackageDependency {
  package: string;
  versionNumber?: string;
}

export interface PackageDirectory {
  /** Have Salesforce resolve indirect dependencies server-side (API 65.0+) */
  calculateTransitiveDependencies?: boolean;
  default?: boolean;
  dependencies?: PackageDependency[];
  package: string;
  path: string;
  seedMetadata?: {path: string};
  unpackagedMetadata?: {path: string};
  versionDescription?: string;
  versionNumber: string;
}

export interface SalesforceProjectJson {
  namespace?: string;
  packageAliases?: Record<string, string>;
  packageDirectories: PackageDirectory[];
  sfdcLoginUrl?: string;
  sourceApiVersion?: string;
  sourceBehaviorOptions?: string[];
}

export interface ProjectJsonOptions {
  /**
   * Map of dependency name (scope-stripped) → Package2 ID (0Ho).
   * When provided, these are used to:
   * 1. Identify unlocked dependencies (presence in the map = unlocked)
   * 2. Add Package2 IDs to packageAliases for standalone resolution
   *
   * When not provided, falls back to inferring unlocked deps from definition.packages.
   */
  dependencyPackageIds?: Record<string, string>;
}

// ---------------------------------------------------------------------------
// ProjectDefinition → sfdx-project.json
// ---------------------------------------------------------------------------

/**
 * Convert a ProjectDefinition into sfdx-project.json format.
 *
 * Maps SFPM canonical types to Salesforce CLI conventions:
 * - `.name` → `.package` (scope stripped)
 * - `.version` → `.versionNumber` (semver → 4-part SF format)
 * - `.packages` → `packageDirectories`
 * - Per-package `managedDependencies` + `packageId` → top-level `packageAliases`
 * - `dependencies` record → `dependencies` array of `{package, versionNumber}`
 *
 * Strips SFPM-specific fields that Salesforce CLI doesn't understand.
 *
 * @param options.dependencyPackageIds - When provided, used to identify unlocked
 *   dependencies and add their Package2 IDs to packageAliases. Required for
 *   single-package definitions where the dependency packages are not in
 *   definition.packages.
 */
export function toSalesforceProjectJson(definition: ProjectDefinition, options?: ProjectJsonOptions): SalesforceProjectJson {
  const dependencyPackageIds = options?.dependencyPackageIds;

  // Build set of unlocked package names — only these are real SF package
  // dependencies. Source/data packages are SFPM-only constructs.
  // When dependencyPackageIds is provided, use it as the authoritative source.
  const unlockedPackageNames = dependencyPackageIds
    ? new Set(Object.keys(dependencyPackageIds))
    : new Set(definition.packages
    .filter(pkg => pkg.type === 'unlocked' || !pkg.type)
    .map(pkg => stripScope(pkg.name)));

  const packageAliases: Record<string, string> = {};
  const packageDirectories: PackageDirectory[] = [];

  for (const pkgDef of definition.packages) {
    const sfName = stripScope(pkgDef.name);
    const sfVersion = toSalesforceVersionWithToken(pkgDef.version, pkgDef.type as Exclude<PackageType, 'managed'>);

    const sfPkg: PackageDirectory = {
      package: sfName,
      path: pkgDef.path,
      versionNumber: sfVersion,
    };

    if (pkgDef.default) {
      sfPkg.default = true;
    }

    if (pkgDef.description) {
      sfPkg.versionDescription = pkgDef.description;
    }

    // Build SF dependencies array from workspace deps + managed deps
    const sfDeps: PackageDependency[] = [];

    if (pkgDef.dependencies) {
      for (const [depName, depVersion] of Object.entries(pkgDef.dependencies)) {
        const sfDepName = stripScope(depName);
        // Only include unlocked packages in SF deps
        if (unlockedPackageNames.has(sfDepName)) {
          // Convert semver constraint to SF format: ^1.2.3 → 1.2.3.LATEST
          const cleanVersion = depVersion.replace(/^[\^~]/, '');
          sfDeps.push({package: sfDepName, versionNumber: `${cleanVersion}.LATEST`});
        }
      }
    }

    // package.json only declares direct dependencies. Without this flag Salesforce
    // expects the full flattened list and fails on the first missing indirect one.
    if (sfDeps.length > 0 && !pkgDef.isOrgDependent) {
      sfPkg.calculateTransitiveDependencies = true;
    }

    // Add managed deps as unversioned references
    if (pkgDef.managedDependencies) {
      for (const alias of Object.keys(pkgDef.managedDependencies)) {
        sfDeps.push({package: alias});
      }
    }

    if (sfDeps.length > 0) {
      sfPkg.dependencies = sfDeps;
    }

    // Convert metadata dependencies to nested SF format
    if (pkgDef.metadataDependencies?.seed) {
      sfPkg.seedMetadata = {path: pkgDef.metadataDependencies.seed};
    }

    if (pkgDef.metadataDependencies?.unpackaged) {
      sfPkg.unpackagedMetadata = {path: pkgDef.metadataDependencies.unpackaged};
    }

    packageDirectories.push(sfPkg);

    // Collect packageAliases from per-package packageId and managedDependencies
    if (pkgDef.packageId) {
      packageAliases[sfName] = pkgDef.packageId;
    }

    if (pkgDef.managedDependencies) {
      for (const [alias, versionId] of Object.entries(pkgDef.managedDependencies)) {
        packageAliases[alias] = versionId;
      }
    }
  }

  // Add dependency Package2 IDs to packageAliases when explicitly provided
  if (dependencyPackageIds) {
    for (const [depName, packageId] of Object.entries(dependencyPackageIds)) {
      packageAliases[depName] = packageId;
    }
  }

  // Migrated projects carry the namespace on every package, not on the root, so fall back to a shared one
  const packageNamespaces = new Set(definition.packages.map(p => p.namespace));
  const sharedPackageNamespace = packageNamespaces.size === 1 ? [...packageNamespaces][0] : undefined;
  const namespace = (definition.packages.length === 1 && definition.packages[0].namespace)
    || definition.namespace
    || sharedPackageNamespace;

  const result: SalesforceProjectJson = {
    packageDirectories,
    ...(definition.sfdcLoginUrl ? {sfdcLoginUrl: definition.sfdcLoginUrl} : {}),
    ...(definition.sourceApiVersion ? {sourceApiVersion: definition.sourceApiVersion} : {}),
    ...(definition.sourceBehaviorOptions?.length ? {sourceBehaviorOptions: definition.sourceBehaviorOptions} : {}),
    ...(namespace ? {namespace} : {}),
  };

  if (Object.keys(packageAliases).length > 0) {
    result.packageAliases = packageAliases;
  }

  return result;
}

// ---------------------------------------------------------------------------
// sfdx-project.json → ProjectDefinition
// ---------------------------------------------------------------------------

/**
 * Convert raw sfdx-project.json contents into an SFPM ProjectDefinition.
 *
 * Maps SF naming conventions to SFPM conventions:
 * - `packageDirectories` → `packages`
 * - `package` → `name` (no scope available from SF file — kept as-is)
 * - `versionNumber` → `version` (4-part → semver: 1.0.0.NEXT → 1.0.0, 1.0.0.5 → 1.0.0-5)
 * - `dependencies` array → `dependencies` record `{name: version}`
 * - `packageAliases` → per-package `managedDependencies` (non-local deps with 04t IDs)
 *
 * Used by SfdxProjectProvider to produce canonical SFPM types.
 */
export function fromSalesforceProjectJson(projectJson: Record<string, unknown>): ProjectDefinition {
  const packageAliases = (projectJson.packageAliases ?? {}) as Record<string, string>;
  const namespace = projectJson.namespace as string | undefined;

  const result: ProjectDefinition = {
    packages: [],
    ...(projectJson.sfdcLoginUrl ? {sfdcLoginUrl: projectJson.sfdcLoginUrl as string} : {}),
    ...(projectJson.sourceApiVersion ? {sourceApiVersion: projectJson.sourceApiVersion as string} : {}),
    ...(projectJson.sourceBehaviorOptions ? {sourceBehaviorOptions: projectJson.sourceBehaviorOptions as string[]} : {}),
    ...(namespace ? {namespace} : {}),
  };

  if (!Array.isArray(projectJson.packageDirectories)) return result;

  // Build set of local package names for classifying dependencies
  const localPackageNames = new Set((projectJson.packageDirectories as Record<string, unknown>[])
  .filter(dir => typeof dir.package === 'string')
  .map(dir => dir.package as string));

  result.packages = (projectJson.packageDirectories as Record<string, unknown>[])
  .filter(dir => typeof dir.package === 'string' && typeof dir.versionNumber === 'string')
  .map(dir => {
    const sfName = dir.package as string;
    const sfVersion = dir.versionNumber as string;

    // Convert SF 4-part version to semver
    const versionParts = sfVersion.split('.');
    const semverBase = versionParts.slice(0, 3).join('.');
    const buildSegment = versionParts[3];
    let version = semverBase;
    if (buildSegment && buildSegment !== 'NEXT' && buildSegment !== '0') {
      version = `${semverBase}-${buildSegment}`;
    }

    const pkgDef: PackageDefinition = {
      name: sfName,
      path: dir.path as string,
      type: (dir.type as PackageType) ?? 'unlocked',
      version,
    };

    if (dir.default) {
      pkgDef.default = true;
    }

    if (dir.versionDescription) {
      pkgDef.description = dir.versionDescription as string;
    }

    if (dir.packageOptions) {
      pkgDef.packageOptions = {...pkgDef.packageOptions, ...dir.packageOptions as Record<string, unknown>};
    }

    if (namespace) {
      pkgDef.namespace = namespace;
    }

    // Look up packageId from packageAliases
    const aliasId = packageAliases[sfName];
    if (aliasId && !aliasId.startsWith(SUBSCRIBER_PKG_VERSION_ID_PREFIX)) {
      pkgDef.packageId = aliasId;
    }

    // Convert dependencies array to records
    if (Array.isArray(dir.dependencies)) {
      const deps: Record<string, string> = {};
      const managedDeps: Record<string, string> = {};

      for (const dep of dir.dependencies as Array<{package: string; versionNumber?: string}>) {
        // Check for managed dependency first — a 04t alias always wins,
        // even if the name matches a local packageDirectory stub.
        const aliasValue = packageAliases[dep.package];
        if (aliasValue?.startsWith(SUBSCRIBER_PKG_VERSION_ID_PREFIX)) {
          managedDeps[dep.package] = aliasValue;
        } else if (localPackageNames.has(dep.package)) {
          // Local workspace dependency
          deps[dep.package] = dep.versionNumber
            ? `^${dep.versionNumber.split('.').slice(0, 3).join('.')}`
            : '*';
        }
      }

      if (Object.keys(deps).length > 0) {
        pkgDef.dependencies = deps;
      }

      if (Object.keys(managedDeps).length > 0) {
        pkgDef.managedDependencies = managedDeps;
      }
    }

    // Convert nested SF metadata paths to metadataDependencies
    const md: {seed?: string; unpackaged?: string} = {};
    if (dir.seedMetadata && typeof dir.seedMetadata === 'object' && 'path' in (dir.seedMetadata as Record<string, unknown>)) {
      md.seed = (dir.seedMetadata as {path: string}).path;
    }

    if (dir.unpackagedMetadata && typeof dir.unpackagedMetadata === 'object' && 'path' in (dir.unpackagedMetadata as Record<string, unknown>)) {
      md.unpackaged = (dir.unpackagedMetadata as {path: string}).path;
    }

    if (md.seed || md.unpackaged) {
      pkgDef.metadataDependencies = md as {seed?: string; unpackaged?: string};
    }

    return pkgDef;
  });

  return result;
}
