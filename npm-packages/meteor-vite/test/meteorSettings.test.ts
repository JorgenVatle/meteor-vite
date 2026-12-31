import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ settings: {} as Record<string, any> }));

vi.mock('meteor/meteor', () => ({
    Meteor: {
        get settings() {
            return state.settings;
        },
    },
}));

const loadSettings = async () => {
    vi.resetModules();
    return await import('@/internals/lib/meteorSettings');
};

describe('meteorSettings', () => {
    beforeEach(() => {
        (globalThis as any).__VITE_ASSETS_DIR__ = '/vite-assets';
        (globalThis as any).__VITE_DYNAMIC_ASSET_BOILERPLATE__ = false;
        vi.stubEnv('MODE', 'production');
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        delete (globalThis as any).__VITE_ASSETS_DIR__;
        delete (globalThis as any).__VITE_DYNAMIC_ASSET_BOILERPLATE__;
    });

    it('keeps the Vite runtime env when the app has vite package settings', async () => {
        state.settings = {
            packages: {
                vite: { base: '/overridden/' },
            },
        };

        const { meteorSettings } = await loadSettings();

        expect(meteorSettings.env.MODE).toBe('production');
        expect(state.settings.packages.vite.env.MODE).toBe('production');
        expect(state.settings.packages.vite.base).toBe('/overridden/');
        expect(state.settings.packages.vite.assetsDir).toBe('/vite-assets');
    });

    it('keeps other package settings alongside the merged vite settings', async () => {
        state.settings = {
            packages: {
                accounts: { forbiddenClientCreation: true },
                vite: { base: '/app/' },
            },
        };

        await loadSettings();

        expect(state.settings.packages.accounts).toEqual({ forbiddenClientCreation: true });
        expect(state.settings.packages.vite.env.MODE).toBe('production');
        expect(state.settings.packages.vite.base).toBe('/app/');
    });

    it('creates the packages settings when Meteor.settings.packages is absent', async () => {
        state.settings = {};

        await loadSettings();

        expect(state.settings.packages.vite.env.MODE).toBe('production');
        expect(state.settings.packages.vite.assetsDir).toBe('/vite-assets');
    });
});
