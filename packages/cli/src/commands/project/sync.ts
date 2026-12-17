import {loadSfpmConfig, WorkspaceSync} from '@b64hub/sfpm-core'
import {Flags} from '@oclif/core'
import chalk from 'chalk'
import ora from 'ora'

import SfpmCommand from '../../sfpm-command.js'

export default class Sync extends SfpmCommand {
  static override description = 'Generate sfdx-project.json from workspace package.json files'
  static override examples = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --api-version 63.0',
  ]
  static override flags = {
    'api-version': Flags.string({description: 'Override Salesforce API version (e.g., 63.0)'}),
  }

  public async execute(): Promise<unknown> {
    const {flags} = await this.parse(Sync)
    const isJson = this.outputMode === 'json'

    const projectDir = process.env.SFPM_PROJECT_DIR || process.cwd()

    const spinner = isJson ? undefined : ora('Syncing workspace...').start()

    try {
      // Load project-level settings from sfpm.config.ts
      const sfpmConfig = await loadSfpmConfig(projectDir, this.sfpmLogger)

      const sync = new WorkspaceSync({
        logger: this.sfpmLogger,
        namespace: sfpmConfig.namespace,
        projectDir,
        sfdcLoginUrl: sfpmConfig.sfdcLoginUrl,
        sourceApiVersion: flags['api-version'] ?? sfpmConfig.sourceApiVersion,
        sourceBehaviorOptions: sfpmConfig.sourceBehaviorOptions,
      })

      const result = await sync.run()

      spinner?.succeed('Workspace synced')

      if (isJson) {
        return result
      }

      // Display results
      this.log('')
      this.log(chalk.bold('  Packages synced:'))
      for (const pkg of result.packages) {
        this.log(`    ${chalk.cyan(pkg.name)} ${chalk.dim(`(${pkg.type})`)} ${chalk.dim(pkg.packageDir)}`)
      }

      if (result.packages.length > 0) {
        this.log('')
        this.log(`  ${chalk.dim('sfdx-project.json')} ${chalk.green('written')}`)
      }

      if (result.warnings.length > 0) {
        this.log('')
        this.log(chalk.yellow('  Warnings:'))
        for (const warning of result.warnings) {
          this.log(`    ${chalk.yellow('!')} ${warning}`)
        }
      }

      this.log('')
      return result
    } catch (error) {
      spinner?.fail('Sync failed')

      if (error instanceof Error) {
        this.error(error.message, {exit: 1})
      }

      throw error
    }
  }
}
