import {resolveStrategy, WatcherStateStore} from '@b64hub/sfpm-core';
import {expect} from 'chai';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import type {JsonEnvelope} from '../../src/sfpm-command.js';

import BuildStatus from '../../src/commands/build/status.js';
import WatchCancel from '../../src/commands/watch/cancel.js';
import WatchClean from '../../src/commands/watch/clean.js';
import WatchStatus from '../../src/commands/watch/status.js';

async function captureStdout(fn: () => Promise<unknown>): Promise<string> {
  const chunks: string[] = [];
  const originalLog = console.log;
  const originalWrite = process.stdout.write.bind(process.stdout);

  console.log = (...args: unknown[]) => {
    chunks.push(`${args.map(String).join(' ')}\n`);
  };

  process.stdout.write = ((chunk: string | Uint8Array) => {
    chunks.push(typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8'));
    return true;
  }) as typeof process.stdout.write;

  try {
    await fn();
  } finally {
    console.log = originalLog;
    process.stdout.write = originalWrite;
  }

  return chunks.join('');
}

function parseSingleJson<T>(raw: string): JsonEnvelope<T> {
  const trimmed = raw.trim();
  expect(trimmed, 'stdout should not be empty').to.not.equal('');
  // JSON.parse throws if stdout contains two concatenated JSON documents.
  return JSON.parse(trimmed) as JsonEnvelope<T>;
}

describe('--json single-envelope output', () => {
  let tmpDir: string;
  let prevProjectDir: string | undefined;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sfpm-json-test-'));
    prevProjectDir = process.env.SFPM_PROJECT_DIR;
    process.env.SFPM_PROJECT_DIR = tmpDir;
  });

  afterEach(() => {
    if (prevProjectDir === undefined) {
      delete process.env.SFPM_PROJECT_DIR;
    } else {
      process.env.SFPM_PROJECT_DIR = prevProjectDir;
    }

    fs.rmSync(tmpDir, {force: true, recursive: true});
  });

  it('watch status --json emits a single JSON envelope when no watchers exist', async () => {
    const stdout = await captureStdout(() => WatchStatus.run(['--json']));
    const envelope = parseSingleJson<{watchers: unknown[]}>(stdout);

    expect(envelope.status).to.equal('success');
    expect(envelope.result).to.deep.equal({watchers: []});
  });

  it('watch status --json emits a single JSON envelope with watcher entries under result', async () => {
    const store = new WatcherStateStore(tmpDir);
    const id = await store.save({
      auth: {username: 'test@example.com'},
      createdAt: 1_700_000_000_000,
      jobType: 'build',
      payload: {},
      projectDir: tmpDir,
      updatedAt: 1_700_000_000_000,
      watcherStatus: 'polling',
    });

    const stdout = await captureStdout(() => WatchStatus.run(['--type', 'build', '--json']));
    const envelope = parseSingleJson<{watchers: Array<{id: string; watcherStatus: string}>}>(stdout);

    expect(envelope.status).to.equal('success');
    expect(envelope.result?.watchers).to.have.lengthOf(1);
    expect(envelope.result?.watchers[0].id).to.equal(id);
    expect(envelope.result?.watchers[0].watcherStatus).to.equal('polling');
  });

  it('watch status --poll --json emits a single JSON envelope and marks poll exceptions as failed', async () => {
    const store = new WatcherStateStore(tmpDir);
    await store.save({
      auth: {username: 'test@example.com'},
      createdAt: 1_700_000_000_000,
      jobType: 'deploy',
      payload: {deployId: '0Af000000000001'},
      projectDir: tmpDir,
      updatedAt: 1_700_000_000_000,
      watcherStatus: 'polling',
    });

    const strategy = resolveStrategy('deploy');
    const originalConnect = strategy.connect;
    strategy.connect = async () => {
      throw new Error('Auth expired');
    };

    try {
      const stdout = await captureStdout(() => WatchStatus.run(['--type', 'deploy', '--poll', '--json']));
      const envelope = parseSingleJson<{watchers: Array<{error: string; id: string; status: string; type: string}>}>(stdout);

      expect(envelope.status).to.equal('success');
      expect(envelope.result?.watchers).to.have.lengthOf(1);
      expect(envelope.result?.watchers[0].status).to.equal('failed');
      expect(envelope.result?.watchers[0].error).to.equal('Auth expired');
    } finally {
      strategy.connect = originalConnect;
    }
  });

  it('build status --json emits a single JSON envelope', async () => {
    const stdout = await captureStdout(() => BuildStatus.run(['--json']));
    const envelope = parseSingleJson<{watchers: unknown[]}>(stdout);

    expect(envelope.status).to.equal('success');
    expect(envelope.result).to.deep.equal({watchers: []});
  });

  it('watch clean --json emits a single JSON envelope with removed count', async () => {
    const stdout = await captureStdout(() => WatchClean.run(['--json']));
    const envelope = parseSingleJson<{removed: number}>(stdout);

    expect(envelope.status).to.equal('success');
    expect(envelope.result).to.deep.equal({removed: 0});
  });

  it('watch cancel --json emits a single JSON envelope with cancelled details', async () => {
    const store = new WatcherStateStore(tmpDir);
    const id = await store.save({
      auth: {username: 'test@example.com'},
      createdAt: 1_700_000_000_000,
      jobType: 'build',
      payload: {},
      projectDir: tmpDir,
      updatedAt: 1_700_000_000_000,
      watcherStatus: 'polling',
    });

    const stdout = await captureStdout(() => WatchCancel.run([id, '--json']));
    const envelope = parseSingleJson<{cancelled: boolean; id: string}>(stdout);

    expect(envelope.status).to.equal('success');
    expect(envelope.result).to.deep.include({cancelled: true, id});
  });
});
