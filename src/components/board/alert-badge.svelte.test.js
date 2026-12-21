import { render, cleanup } from '@testing-library/svelte';
import { describe, test, expect, afterEach, beforeEach, vi } from 'vitest';
import AlertBadge from './alert-badge.svelte';

let mockLocale = 'en';

vi.mock('$lib/paraglide/runtime.js', async (importOriginal) => {
	const actual = await importOriginal();
	return {
		...actual,
		getLocale: () => mockLocale
	};
});

vi.mock('$lib/formatters.js', async (importOriginal) => ({
	...(await importOriginal()),
	translate: vi.fn((text) => Promise.resolve(`translated: ${text}`))
}));

beforeEach(() => {
	mockLocale = 'en';
});

afterEach(() => {
	cleanup();
});

function makeSituation(overrides = {}) {
	return {
		summary: { value: 'Service disruption on Route 30' },
		severity: 'severe',
		activeWindows: [],
		...overrides
	};
}

describe('AlertBadge severity', () => {
	test('maps severe severity to alert tone', () => {
		const { container } = render(AlertBadge, {
			props: { situation: makeSituation() }
		});

		expect(container.querySelector('.alert-alert')).not.toBeNull();
	});

	test('maps slight severity to info tone', () => {
		const { container } = render(AlertBadge, {
			props: {
				situation: makeSituation({ severity: 'slight' })
			}
		});

		expect(container.querySelector('.alert-info')).not.toBeNull();
	});

	test('maps normal severity to advisory tone', () => {
		const { container } = render(AlertBadge, {
			props: {
				situation: makeSituation({ severity: 'normal' })
			}
		});

		expect(container.querySelector('.alert-advisory')).not.toBeNull();
	});

	test('uses advisory tone for unknown severity', () => {
		const { container } = render(AlertBadge, {
			props: {
				situation: makeSituation({ severity: 'unknown-value' })
			}
		});

		expect(container.querySelector('.alert-advisory')).not.toBeNull();
	});
});

describe('AlertBadge content', () => {
	test('renders the original headline in English', () => {
		const { container } = render(AlertBadge, {
			props: { situation: makeSituation() }
		});

		expect(container.textContent).toContain('Service disruption on Route 30');
	});

	test('renders service advisory label', () => {
		const { container } = render(AlertBadge, {
			props: { situation: makeSituation() }
		});

		expect(container.textContent).toContain('SERVICE ADVISORY');
	});

	test('renders the translated headline for another locale', async () => {
		mockLocale = 'es';

		const { container } = render(AlertBadge, {
			props: { situation: makeSituation() }
		});

		await vi.waitFor(() => {
			expect(container.textContent).toContain('translated: Service disruption on Route 30');
		});
	});

	test('falls back to the original headline when translation fails', async () => {
		const { translate } = await import('$lib/formatters.js');
		const translateMock = vi.mocked(translate);

		translateMock.mockRejectedValueOnce(new Error('Translation unavailable'));

		mockLocale = 'es';

		const { container } = render(AlertBadge, {
			props: { situation: makeSituation() }
		});

		await vi.waitFor(() => {
			expect(translateMock).toHaveBeenCalledWith('Service disruption on Route 30', 'es');
		});

		await vi.waitFor(() => {
			expect(container.textContent).toContain('Service disruption on Route 30');
			expect(container.textContent).not.toContain('translated: Service disruption on Route 30');
		});
	});
});
