import { describe, it, expect } from 'vitest';
import { navLinks } from './constants';

describe('Navigation Constants', () => {
    it('should define primary navigation links', () => {
        expect(navLinks).toBeDefined();
        expect(Array.isArray(navLinks)).toBe(true);
        expect(navLinks.length).toBeGreaterThan(0);

        const paths = navLinks.map(link => link.path);
        expect(paths).toContain('/');
        expect(paths).toContain('/register-patient');
        expect(paths).toContain('/billing');
        expect(paths).toContain('/master-settings');
        expect(paths).toContain('/platform-admin');
    });

    it('each navigation link should have name, path, and icon', () => {
        for (const link of navLinks) {
            expect(link.name).toBeTruthy();
            expect(link.path).toBeTruthy();
            expect(link.icon).toBeTruthy();
        }
    });
});
