/**
 * Chapter 10: nine real repositories around Qwen3-8B. Facts come from their model cards, the Hub
 * metadata (API, read on 1 January 2027) and the cited reports: docs/research/case-study.md.
 * `hub` is what the Hub records; `docs` is what the card or paper says was done.
 */
export interface FamilyEdge {
	from: string;
	/** In which view the edge exists. An edge only in `docs` is missing from the Hub metadata. */
	in: 'both' | 'docs';
}

export interface FamilyNode {
	id: string;
	/** Name on screen. */
	name: string;
	/** Reference id of the model card; undefined when we deliberately do not link it. */
	card?: string;
	/** Relation to its parents as the Hub shows it; null = no parent declared. */
	hub: string | null;
	/** Declared parents that are not drawn as nodes. */
	hubExtra?: string;
	/** The operation according to the documents. */
	docs: string;
	color: string;
	/** Chapter that explains the operation. */
	chapter: string;
	/** Further chapters that explain part of it. */
	alsoIn?: string[];
	parents: FamilyEdge[];
	licence: string;
	known: string;
	unknown: string;
	/** When two models are involved: whose weights it starts from, and who wrote the examples. */
	roles?: { weights: string; examples: string };
	/** Further reference ids for `known`. */
	cites: string[];
	/** Position in the wide layout, in percent of the canvas. */
	x: number;
	y: number;
}

export const family: FamilyNode[] = [
	{
		id: 'base',
		name: 'Qwen3-8B-Base',
		card: 'qwen3-8b-base-card',
		hub: null,
		docs: 'pretrained',
		color: 'var(--c-base)',
		chapter: 'base-vs-instruct',
		parents: [],
		licence: 'Apache 2.0',
		known:
			'Pretrained on 36 trillion tokens in 119 languages and dialects. The card lists its training stage as “Pretraining”.',
		unknown: 'Exactly which data.',
		cites: [],
		x: 50,
		y: 10
	},
	{
		id: 'chat',
		name: 'Qwen3-8B',
		card: 'qwen3-8b-card',
		hub: 'finetune',
		docs: 'distilled from larger Qwen3 models',
		color: 'var(--c-instruct)',
		chapter: 'distillation',
		parents: [{ from: 'base', in: 'both' }],
		licence: 'Apache 2.0',
		known:
			'The technical report says the smaller models learned first from text written by larger ones, then by matching their probabilities on their own answers. The card only says “Pretraining & Post-training”.',
		unknown: 'Which teacher was used for the 8B model, and how much data.',
		cites: ['qwen3'],
		x: 50,
		y: 48
	},
	{
		id: 'deepseek',
		name: 'DeepSeek-R1-0528-Qwen3-8B',
		card: 'r1-0528-qwen3-8b',
		hub: null,
		docs: 'distilled from DeepSeek-R1-0528',
		color: 'var(--c-instruct)',
		chapter: 'distillation',
		parents: [{ from: 'base', in: 'docs' }],
		licence: 'MIT',
		known:
			'The card says the chain-of-thought of DeepSeek-R1-0528 was distilled to post-train Qwen3-8B-Base.',
		unknown: 'The training method, the amount of data and the prompts.',
		roles: { weights: 'Qwen3-8B-Base', examples: 'DeepSeek-R1-0528, through its chain-of-thought' },
		cites: [],
		x: 86,
		y: 48
	},
	{
		id: 'cantonese',
		name: 'CantoneseLLM v2 (chat-vector merge)',
		card: 'cantonese-chat-vector',
		hub: 'merge',
		docs: 'continued pretraining + chat vector',
		color: 'var(--c-ref)',
		chapter: 'merging',
		parents: [
			{ from: 'base', in: 'both' },
			{ from: 'chat', in: 'both' }
		],
		licence: 'Apache 2.0',
		known:
			'Qwen3-8B-Base was pretrained further on 784 million tokens of Cantonese and Hong Kong text. Then the difference between Qwen3-8B and its base was added. The authors call it an intermediate checkpoint.',
		unknown: 'How it does in independent tests.',
		cites: [],
		x: 14,
		y: 48
	},
	{
		id: 'gguf',
		name: 'Qwen3-8B-GGUF',
		card: 'qwen3-8b-gguf-card',
		hub: 'quantized',
		docs: 'stored at lower precision',
		color: 'var(--c-masked)',
		chapter: 'lora',
		parents: [{ from: 'chat', in: 'both' }],
		licence: 'Apache 2.0',
		known:
			'The official release in the GGUF file format, in several precisions, from Q4_K_M to Q8_0. Fewer bits per weight make smaller files, as with the 4-bit weights of QLoRA.',
		unknown: 'How much quality each precision costs for this model.',
		cites: [],
		x: 10,
		y: 88
	},
	{
		id: 'lora',
		name: 'DiscoverLLM creative writing',
		card: 'discoverllm-card',
		hub: 'adapter',
		docs: 'LoRA adapter trained with GRPO',
		color: 'var(--c-lora)',
		chapter: 'lora',
		alsoIn: ['rlvr'],
		parents: [{ from: 'chat', in: 'both' }],
		licence: 'Apache 2.0',
		known:
			'A research adapter of rank 32, with α = 64. The card names the training method, “GRPO (offline) via TRL”, and the dataset. It is not a full model: you need Qwen3-8B to use it.',
		unknown: 'Whether others have reproduced it.',
		cites: [],
		x: 30,
		y: 88
	},
	{
		id: 'guard',
		name: 'Qwen3Guard-Gen-8B',
		card: 'qwen3guard-card',
		hub: 'finetune',
		docs: 'SFT for one task',
		color: 'var(--c-instruct)',
		chapter: 'sft',
		parents: [{ from: 'chat', in: 'both' }],
		licence: 'Apache 2.0',
		known:
			'A safety classifier. The Qwen3Guard-Gen models were trained with SFT. The dataset has 1.19 million prompts and responses labelled for safety.',
		unknown: 'The settings used for this particular size (we did not find them).',
		cites: ['qwen3guard'],
		x: 50,
		y: 88
	},
	{
		id: 'abliterated',
		name: 'an abliterated version',
		hub: 'finetune',
		docs: 'refusal direction edited out',
		color: 'var(--c-direction)',
		chapter: 'abliteration',
		parents: [{ from: 'chat', in: 'both' }],
		licence: 'Apache 2.0',
		known:
			'A community model, which we do not name or link. Its card describes a variant of the weight edit of chapter 8 and calls the result experimental. The Hub nevertheless files it under “finetune”. Without a link you cannot check this entry, licence included: it rests on our reading of the card.',
		unknown: 'The prompts and settings used, and what the edit cost in other abilities.',
		cites: [],
		x: 70,
		y: 88
	},
	{
		id: 'mergekit',
		name: 'mergekit-105',
		card: 'mergekit-105-card',
		hub: 'merge',
		hubExtra: ', plus qwen3-8b-code-reasoning (not drawn here)',
		docs: 'merge of fine-tuned models',
		color: 'var(--c-ref)',
		chapter: 'merging',
		parents: [
			{ from: 'chat', in: 'both' },
			{ from: 'deepseek', in: 'both' }
		],
		licence: 'none declared',
		known:
			'Its configuration file names the method, Linear DELLA, a relative of DARE, and the weights. It combines the DeepSeek model with a code-reasoning model that declares no parent itself.',
		unknown: 'Why it was made, and any evaluation.',
		cites: ['della'],
		x: 90,
		y: 88
	}
];

export const nodeById = new Map(family.map((n) => [n.id, n]));
