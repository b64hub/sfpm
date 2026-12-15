import {ProjectService} from '@b64hub/sfpm-core'
import {Args, Flags} from '@oclif/core'
import {execSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import SfpmCommand from '../sfpm-command.js'
import {resolveCliProjectDir} from '../utils/project-dir.js'

export default class Publish extends SfpmCommand {
  static override args = {
    packages: Args.string({
      description: 'package(s) to publish (defaults to all workspace packages)',
      required: false,
    }),
  }
  static override description = 'publish packages'
  static override examples = [
    '<%= config.bin %> <%= command.id %> my-package',
    '<%= config.bin %> <%= command.id %> my-package --tag next',
    '<%= config.bin %> <%= command.id %> all',
  ]
  static override flags = {
    'dry-run': Flags.boolean({description: 'show what would be published without actually publishing'}),
    tag: Flags.string({default: 'latest', description: 'npm dist-tag (e.g., latest, next)'}),
  }
  static override strict = false

  public async execute(): Promise<void> {
    const {argv, flags} = await this.parse(Publish)
    const packages = argv as string[]

    const projectDir = resolveCliProjectDir()
    const projectService = await ProjectService.getInstance(projectDir)
    const provider = projectService.getDefinitionProvider()

    // No args or "all" → publish every workspace package
    const packageNames = (!packages || packages.length === 0 || packages.includes('all'))
      ? provider.getAllPackageNames()
      : packages

    const failedPackages: string[] = []

    for (const name of packageNames) {
      const packageDir = provider.getPackageDir(name)
      if (!packageDir) {
        this.warn(`Package directory not found for ${name}. Skipping.`)
        continue
      }

      const distDir = path.join(packageDir, 'dist')

      if (!fs.existsSync(path.join(distDir, 'package.json'))) {
        this.warn(`No build found for ${name} — run 'sfpm build' first. Skipping.`)
        continue
      }

      const tagArg = flags.tag ? `--tag ${flags.tag}` : ''
      const dryArg = flags['dry-run'] ? '--dry-run' : ''
      const cmd = `pnpm publish --no-git-checks ${tagArg} ${dryArg}`.trim()

      this.log(`Publishing ${name} from ${distDir}`)
      try {
        const output = execSync(cmd, {cwd: distDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']})
        if (output.trim()) this.log(output.trim())
      } catch (error) {
        const {stderr, stdout} = error as {stderr?: string; stdout?: string}
        const combined = `${stdout ?? ''}\n${stderr ?? ''}`

        // "Already published" means the version wasn't bumped — expected in
        // steady state, not a failure. Only genuine errors abort the package.
        if (/previously published versions|EPUBLISHCONFLICT/i.test(combined)) {
          this.warn(`${name} is already published at this version. Skipping.`)
          continue
        }

        this.warn(`Failed to publish ${name}`)
        if (combined.trim()) this.warn(combined.trim())
        failedPackages.push(name)
      }
    }

    if (failedPackages.length > 0) {
      this.error(`Publish failed for: ${failedPackages.join(', ')}`, {exit: 1})
    }
  }
}
