/** @sitoanorma/embed: registra <sa-embed> all'import (solo nel browser). */
import { defineEmbed } from './element.ts';

export { defineEmbed, TAG, type DefineOptions, type LoadReason } from './element.ts';
export { embedUrl, PROVIDERS, SERVICE_IDS, PROVIDER_NAMES, isProvider, type Provider, type EmbedOptions } from './url.ts';
export type { SaEmbedAttributes } from './jsx.ts';

defineEmbed();
