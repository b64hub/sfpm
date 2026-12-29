import {
  beforeEach, describe, expect, it, vi,
} from 'vitest';

import {PoolStage} from '../../src/org/types.js';
import PoolFetcher from '../../src/pool/pool-fetcher.js';

// ============================================================================
// Test Helpers
// ============================================================================

function createMockOrgSource() {
  return {
    claimOrg: vi.fn(),
    getAvailableByTag: vi.fn(),
    getOrgsByTag: vi.fn(),
    getRecordIds: vi.fn(),
    setAlias: vi.fn(),
    setUserPassword: vi.fn(),
    updatePoolMetadata: vi.fn(),
  };
}

function createMockAuthenticator() {
  return {
    enableSourceTracking: vi.fn(),
    hasValidAuth: vi.fn().mockReturnValue(true),
    login: vi.fn().mockResolvedValue(undefined),
  };
}

function createScratchOrg(overrides?: Record<string, unknown>) {
  const username = (overrides?.username as string) ?? `org-${Math.random().toString(36).slice(2, 8)}@scratch.org`;
  return {
    auth: {
      authUrl: 'force://PlatformCLI::auth...',
      loginUrl: 'https://test.salesforce.com',
      password: 'pw-123',
      username,
      ...(overrides?.auth as Record<string, unknown>),
    },
    orgId: (overrides?.orgId as string) ?? '00D000000000001',
    orgType: (overrides?.orgType as string) ?? 'scratch',
    pool: {
      stage: PoolStage.Available,
      tag: 'test-pool',
      timestamp: Date.now(),
      ...(overrides?.pool as Record<string, unknown>),
    },
    recordId: (overrides?.recordId as string) ?? 'a00000000000001',
  };
}

// ============================================================================
// PoolFetcher Tests
// ============================================================================

describe('PoolFetcher', () => {
  let orgSource: ReturnType<typeof createMockOrgSource>;
  let authenticator: ReturnType<typeof createMockAuthenticator>;

  beforeEach(() => {
    orgSource = createMockOrgSource();
    authenticator = createMockAuthenticator();
  });

  // ==========================================================================
  // fetch (single org)
  // ==========================================================================

  describe('fetch', () => {
    it('should claim the first available org', async () => {
      const org = createScratchOrg({username: 'claimed@scratch.org'});
      orgSource.getAvailableByTag.mockResolvedValue([org]);
      orgSource.claimOrg.mockResolvedValue(true);

      const fetcher = new PoolFetcher(orgSource as any);

      const result = await fetcher.fetch('test-pool');

      expect(orgSource.claimOrg).toHaveBeenCalledWith('a00000000000001');
      expect(result.auth.username).toBe('claimed@scratch.org');
      expect(result.pool?.stage).toBe(PoolStage.Assigned);
    });

    it('should skip orgs that fail claiming and try next', async () => {
      const org1 = createScratchOrg({recordId: 'r1', username: 'taken@scratch.org'});
      const org2 = createScratchOrg({recordId: 'r2', username: 'available@scratch.org'});
      orgSource.getAvailableByTag.mockResolvedValue([org1, org2]);
      orgSource.claimOrg
      .mockResolvedValueOnce(false) // org1 already claimed
      .mockResolvedValueOnce(true); // org2 succeeds

      const fetcher = new PoolFetcher(orgSource as any);

      const result = await fetcher.fetch('test-pool');

      expect(orgSource.claimOrg).toHaveBeenCalledTimes(2);
      expect(result.auth.username).toBe('available@scratch.org');
    });

    it('should throw when no orgs are available in pool', async () => {
      orgSource.getAvailableByTag.mockResolvedValue([]);

      const fetcher = new PoolFetcher(orgSource as any);

      await expect(fetcher.fetch('empty-pool')).rejects.toThrow('No orgs available for pool "empty-pool"');
    });

    it('should throw when all claim attempts fail', async () => {
      const org = createScratchOrg();
      orgSource.getAvailableByTag.mockResolvedValue([org]);
      orgSource.claimOrg.mockResolvedValue(false);

      const fetcher = new PoolFetcher(orgSource as any);

      await expect(fetcher.fetch('test-pool')).rejects.toThrow('No org could be claimed');
    });

    it('should run postClaimActions after claiming', async () => {
      const org = createScratchOrg();
      orgSource.getAvailableByTag.mockResolvedValue([org]);
      orgSource.claimOrg.mockResolvedValue(true);

      const fetcher = new PoolFetcher(orgSource as any);

      await fetcher.fetch('test-pool', {
        postClaimActions: [
          (o) => authenticator.login(o),
        ],
      });

      expect(authenticator.login).toHaveBeenCalledWith(expect.objectContaining({
        auth: expect.objectContaining({username: org.auth.username}),
      }));
    });

    it('should run multiple postClaimActions in order', async () => {
      const org = createScratchOrg();
      orgSource.getAvailableByTag.mockResolvedValue([org]);
      orgSource.claimOrg.mockResolvedValue(true);

      const fetcher = new PoolFetcher(orgSource as any);

      await fetcher.fetch('test-pool', {
        postClaimActions: [
          (o) => authenticator.login(o),
          (o) => authenticator.enableSourceTracking(o),
        ],
      });

      expect(authenticator.login).toHaveBeenCalledWith(expect.objectContaining({auth: expect.objectContaining({username: org.auth.username})}));
      expect(authenticator.enableSourceTracking).toHaveBeenCalledWith(expect.objectContaining({auth: expect.objectContaining({username: org.auth.username})}));
    });

    it('should propagate a post-claim action failure instead of returning silently', async () => {
      const org = createScratchOrg();
      orgSource.getAvailableByTag.mockResolvedValue([org]);
      orgSource.claimOrg.mockResolvedValue(true);

      authenticator.login.mockRejectedValue(new Error('Auth URL login failed'));

      const fetcher = new PoolFetcher(orgSource as any);

      await expect(fetcher.fetch('test-pool', {
        postClaimActions: [
          (o) => authenticator.login(o),
        ],
      })).rejects.toThrow('Auth URL login failed');
    });

    it('should run only the share action when sending to user', async () => {
      const org = createScratchOrg();
      orgSource.getAvailableByTag.mockResolvedValue([org]);
      orgSource.claimOrg.mockResolvedValue(true);

      const shareAction = vi.fn().mockResolvedValue(undefined);

      const fetcher = new PoolFetcher(orgSource as any);

      await fetcher.fetch('test-pool', {postClaimActions: [shareAction]});

      expect(shareAction).toHaveBeenCalledWith(
        expect.objectContaining({auth: expect.objectContaining({username: org.auth.username})}),
      );
      expect(authenticator.login).not.toHaveBeenCalled();
    });

    it('should pass myPool flag to orgSource', async () => {
      orgSource.getAvailableByTag.mockResolvedValue([]);

      const fetcher = new PoolFetcher(orgSource as any);

      await expect(fetcher.fetch('test-pool', {myPool: true})).rejects.toThrow();

      expect(orgSource.getAvailableByTag).toHaveBeenCalledWith('test-pool', true);
    });

    it('should emit fetch events', async () => {
      const org = createScratchOrg();
      orgSource.getAvailableByTag.mockResolvedValue([org]);
      orgSource.claimOrg.mockResolvedValue(true);

      const fetcher = new PoolFetcher(orgSource as any);

      const events: string[] = [];
      fetcher.bus.on('pool:fetch:start', () => events.push('start'));
      fetcher.bus.on('pool:fetch:claimed', () => events.push('claimed'));
      fetcher.bus.on('pool:fetch:complete', () => events.push('complete'));

      await fetcher.fetch('test-pool');

      expect(events).toEqual(['start', 'claimed', 'complete']);
    });
  });

  // ==========================================================================
  // fetchAll (multiple orgs)
  // ==========================================================================

  describe('fetchAll', () => {
    it('should return all available orgs without claiming', async () => {
      const org1 = createScratchOrg({username: 'a@scratch.org'});
      const org2 = createScratchOrg({username: 'b@scratch.org'});
      orgSource.getAvailableByTag.mockResolvedValue([org1, org2]);

      const fetcher = new PoolFetcher(orgSource as any);

      const result = await fetcher.fetchAll('test-pool');

      expect(orgSource.claimOrg).not.toHaveBeenCalled();
      expect(result).toHaveLength(2);
    });

    it('should apply limit to returned orgs', async () => {
      const orgs = Array.from({length: 10}, (_, i) =>
        createScratchOrg({username: `org${i}@scratch.org`}));
      orgSource.getAvailableByTag.mockResolvedValue(orgs);

      const fetcher = new PoolFetcher(orgSource as any);

      const result = await fetcher.fetchAll('test-pool', {limit: 3});

      expect(result).toHaveLength(3);
    });

    it('should assign sequential aliases', async () => {
      const org1 = createScratchOrg();
      const org2 = createScratchOrg();
      orgSource.getAvailableByTag.mockResolvedValue([org1, org2]);

      const fetcher = new PoolFetcher(orgSource as any);

      const result = await fetcher.fetchAll('test-pool');

      expect(result[0].auth.alias).toBe('test-pool-1');
      expect(result[1].auth.alias).toBe('test-pool-2');
    });

    it('should assign uppercased, hyphen-free aliases for sandboxes', async () => {
      const org1 = createScratchOrg({orgType: 'sandbox'});
      const org2 = createScratchOrg({orgType: 'sandbox'});
      orgSource.getAvailableByTag.mockResolvedValue([org1, org2]);

      const fetcher = new PoolFetcher(orgSource as any);

      const result = await fetcher.fetchAll('dev-pool');

      expect(result[0].auth.alias).toBe('DEVPOOL1');
      expect(result[1].auth.alias).toBe('DEVPOOL2');
    });

    it('should return all available orgs', async () => {
      const org = createScratchOrg();
      orgSource.getAvailableByTag.mockResolvedValue([org]);

      const fetcher = new PoolFetcher(orgSource as any);

      const result = await fetcher.fetchAll('test-pool');

      expect(result).toHaveLength(1);
    });

    it('should throw when no orgs are available', async () => {
      orgSource.getAvailableByTag.mockResolvedValue([]);

      const fetcher = new PoolFetcher(orgSource as any);

      await expect(fetcher.fetchAll('empty-pool')).rejects.toThrow('No orgs available for pool "empty-pool"');
    });

    it('should emit start and complete events', async () => {
      const org = createScratchOrg();
      orgSource.getAvailableByTag.mockResolvedValue([org]);

      const fetcher = new PoolFetcher(orgSource as any);

      const events: string[] = [];
      fetcher.bus.on('pool:fetch:start', () => events.push('start'));
      fetcher.bus.on('pool:fetch:complete', () => events.push('complete'));

      await fetcher.fetchAll('test-pool');

      expect(events).toEqual(['start', 'complete']);
    });
  });
});
