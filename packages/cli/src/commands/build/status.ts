import {Command, Flags} from '@oclif/core';

import SfpmCommand from '../../sfpm-command.js';
import WatchStatus from '../watch/status.js';

/**
 * Thin alias for `watch status --type=build`.
 */
export default class BuildStatus extends Command {
  static override baseFlags = SfpmCommand.baseFlags;
  static override description = 'check the status of async build watchers';
  static override examples = [
    '<%= config.bin %> build status',
    '<%= config.bin %> build status --json',
    '<%= config.bin %> build status --poll',
  ];
  static override flags = {
    poll: Flags.boolean({description: 'poll Salesforce directly for current status'}),
  };

  public async run(): Promise<unknown> {
    const {flags} = await this.parse(BuildStatus);
    const args = ['--type', 'build'];
    if (flags.json) args.push('--json');
    if (flags.plain) args.push('--plain');
    if (flags['log-level']) args.push('--log-level', flags['log-level']);
    if (flags.poll) args.push('--poll');
    return WatchStatus.run(args);
  }
}
