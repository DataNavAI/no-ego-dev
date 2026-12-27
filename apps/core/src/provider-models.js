const discoveryPaths = {
  openai: '/models',
  openrouter: '/models/user',
};

export function supportsModelDiscovery(provider) {
  return typeof provider === 'string' && Object.hasOwn(discoveryPaths, provider);
}

export function modelDiscoveryPath(provider) {
  return discoveryPaths[provider];
}

export function providerModelIds(provider, payload, validModel) {
  if (!Array.isArray(payload?.data)) throw new Error('Invalid provider model list');
  const models = new Set();
  for (const row of payload.data) {
    if (!validModel(row?.id)) continue;
    const output = row.architecture?.output_modalities;
    if (Array.isArray(output) && !output.includes('text')) continue;
    if (provider === 'openai' &&
        /(?:^|-)(?:embedding|moderation|whisper|tts|transcribe|realtime|image|audio|sora)(?:-|$)/i.test(row.id)) continue;
    models.add(row.id);
  }
  return [...models];
}
