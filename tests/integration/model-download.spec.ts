import { test, expect } from '@playwright/test';

test('Cancel requests download interruption and restores the previous model choice', async ({ page }, testInfo) => {
  let finishSelection!: () => void;
  const pendingSelection = new Promise<void>(resolve => { finishSelection = resolve; });
  let cancellationRequested = false;
  await page.route('**/api/rpc', async route => {
    const method = JSON.parse(route.request().postData() || '{}').method;
    if (method === 'set_model_size') {
      await pendingSelection;
      await route.fulfill({json: {success: false, cancelled: true, modelSize: 'base', error: 'Model download cancelled.'}});
    } else if (method === 'cancel_model_download') {
      cancellationRequested = true;
      finishSelection();
      await route.fulfill({json: {success: true, cancelling: true}});
    } else await route.continue();
  });
  await page.goto('/');
  await page.getByText('Advanced settings', {exact: true}).click();
  await page.getByRole('button', {name: /Model: Whisper · Base/}).click();
  await page.getByRole('button', {name: /Medium/}).click();
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'downloading'}));
  await expect(page.getByRole('button', {name: 'Cancel download'})).toBeVisible();
  await page.screenshot({path: testInfo.outputPath('cancel-download-ui.png')});
  await page.getByRole('button', {name: 'Cancel download'}).click();
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle'}));
  await expect(page.getByRole('button', {name: /Small/})).toBeEnabled();
  await expect(page.getByRole('button', {name: /Base/})).toContainText('✓');
  expect(cancellationRequested).toBe(true);
});

test('Cancel on a restored enabled startup load clears the cancelling state', async ({ page }) => {
  let finishLoad!: () => void;
  const pendingLoad = new Promise<void>(resolve => { finishLoad = resolve; });
  let finishCancel!: () => void;
  const pendingCancel = new Promise<void>(resolve => { finishCancel = resolve; });
  let reportCancel!: () => void;
  const cancelSeen = new Promise<void>(resolve => { reportCancel = resolve; });
  await page.route('**/api/rpc', async route => {
    const method = JSON.parse(route.request().postData() || '{}').method;
    if (method === 'get_button_config') {
      await route.fulfill({json: {success: true, config: {enabled: true, modelSize: 'medium'}}});
    } else if (method === 'load_model') {
      await pendingLoad;
      await route.fulfill({json: {success: false, cancelled: true, error: 'Model download cancelled.'}});
    } else if (method === 'cancel_model_download') {
      reportCancel();
      await pendingCancel;
      await route.fulfill({json: {success: true, cancelling: true}});
    } else await route.continue();
  });
  await page.goto('/');
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'downloading'}));
  await page.getByRole('button', {name: 'Cancel download'}).click();
  await cancelSeen;
  await expect(page.getByRole('button', {name: 'Cancelling model download...'})).toBeVisible();
  finishCancel();
  finishLoad();
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle'}));
  await expect(page.getByRole('button', {name: 'Cancelling model download...'})).toHaveCount(0);
  // A later download must present an active Cancel control, not a stuck old request.
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'downloading'}));
  await expect(page.getByRole('button', {name: 'Cancel download'})).toBeEnabled();
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle'}));
});

test('an in-flight model download stays visible and blocks test dictation', async ({ page }) => {
  let finishSelection!: () => void;
  const pendingSelection = new Promise<void>(resolve => { finishSelection = resolve; });
  await page.route('**/api/rpc', async route => {
    if (JSON.parse(route.request().postData() || '{}').method !== 'set_model_size') {
      await route.continue();
      return;
    }
    await pendingSelection;
    await route.fulfill({json: {success: true, modelSize: 'medium', reloaded: true}});
  });
  await page.goto('/');
  await page.getByText('Advanced settings', { exact: true }).click();
  await page.getByRole('button', { name: /Model: Whisper · Base/ }).click();
  await page.getByRole('button', { name: /Medium/ }).click();
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'downloading'}));
  await expect(page.getByRole('status').filter({hasText: 'Downloading transcription model'})).toBeVisible();
  await expect(page.getByRole('button', {name: /Small/})).toBeDisabled();
  await page.getByRole('button', {name: 'Back'}).click();
  await page.getByRole('button', {name: 'Back'}).click();
  await expect(page.getByRole('button', {name: /Test Dictation/})).toBeDisabled();
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle', modelSize: 'medium'}));
  finishSelection();
  await expect(page.getByText('Downloading transcription model')).toHaveCount(0);
  await expect(page.getByText('Advanced settings', {exact: true})).toBeVisible();
  await page.getByText('Advanced settings', {exact: true}).click();
  await expect(page.getByRole('button', {name: /Model: Whisper · Medium/})).toBeVisible();
});


test('TinyASR is visible as a multilingual model and offers its language packs', async ({ page }) => {
  await page.route('**/api/rpc', async route => {
    const method = JSON.parse(route.request().postData() || '{}').method;
    if (method === 'get_button_config') {
      await route.fulfill({json: {success: true, config: {enabled: false, modelSize: 'tinyasr-en', transcriptionLanguage: 'fr'}}});
    } else await route.continue();
  });
  await page.goto('/');
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle', modelSize: 'tinyasr-en'}));
  await expect(page.getByRole('button', {name: 'Language: Français'})).toBeEnabled();
  await expect(page.getByText('TinyASR downloads the model for the selected language and falls back to English for languages without a pack. Auto Detect picks the language from what you say and downloads its pack when needed.')).toBeVisible();
  await page.getByText('Advanced settings', {exact: true}).click();
  await page.getByRole('button', {name: /Model: TinyASR/}).click();
  await expect(page.getByRole('button', {name: /TinyASR/})).toContainText('✓');
  await expect(page.getByRole('button', {name: /Multilingual/})).toContainText('✓');
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle', modelSize: 'base'}));
  await page.getByRole('button', {name: 'Back'}).click();
  await page.getByRole('button', {name: 'Back'}).click();
  await expect(page.getByRole('button', {name: 'Language: Français'})).toBeEnabled();
});

test('choosing a model type applies its default variant', async ({ page }) => {
  const requested: unknown[] = [];
  await page.route('**/api/rpc', async route => {
    const body = JSON.parse(route.request().postData() || '{}');
    if (body.method === 'set_model_size') {
      if (Array.isArray(body.args)) requested.push(...body.args);
      await route.fulfill({json: {success: true, modelSize: 'parakeet-v3'}});
    } else await route.continue();
  });
  await page.goto('/');
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle', modelSize: 'base'}));
  await page.getByText('Advanced settings', {exact: true}).click();
  await page.getByRole('button', {name: /Model: /}).click();
  await page.getByRole('button', {name: 'Parakeet', exact: true}).click();
  // Tapping the type must request the type's default variant...
  await expect.poll(() => requested, {timeout: 10000}).toEqual(['parakeet-v3']);
  // ...and once the backend reports it active, the type and its default are
  // selected without a second variant tap.
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle', modelSize: 'parakeet-v3'}));
  await expect(page.getByRole('button', {name: /Parakeet/})).toContainText('✓');
  await expect(page.getByRole('button', {name: /V3/})).toContainText('✓');
  await expect(page.getByRole('button', {name: /Ultra · More accurate/})).toBeVisible();
});


test('Parakeet shows automatic language detection instead of a saved Whisper language', async ({ page }) => {
  await page.route('**/api/rpc', async route => {
    const method = JSON.parse(route.request().postData() || '{}').method;
    if (method === 'get_button_config') {
      await route.fulfill({json: {success: true, config: {enabled: false, modelSize: 'parakeet-v3', transcriptionLanguage: 'en'}}});
    } else await route.continue();
  });
  await page.goto('/');
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle', modelSize: 'parakeet-v3'}));
  await expect(page.getByRole('button', {name: 'Language: Auto Detect'})).toBeDisabled();
  await expect(page.getByText('Parakeet automatically detects the spoken language.')).toBeVisible();
  await page.evaluate(() => (window as any).fixture.control('model_download', {stage: 'idle', modelSize: 'base'}));
  await expect(page.getByRole('button', {name: 'Language: English'})).toBeEnabled();
});
