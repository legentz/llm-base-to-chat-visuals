/**
 * Single source of truth for citations. Every <Cite id="…"> must point to an entry here
 * (enforced by references.spec.ts). Each entry was checked against its primary source;
 * keep `url` pointing to the canonical page (arXiv abs, official blog, HF model card).
 */
export interface Reference {
	id: string;
	authors: string;
	year: number;
	title: string;
	url: string;
	/** Immutable copy of the version we read, for pages that change (docs, source files, model cards). */
	snapshot?: string;
	venue?: string;
	/** Short label used inline, e.g. "Ouyang et al., 2022". */
	cite: string;
}

export const references: Reference[] = [
	{
		id: 'transformer-explainer',
		authors: 'Aeree Cho, Grace C. Kim, Alexander Karpekov, et al.',
		year: 2024,
		title: 'Transformer Explainer: Interactive Learning of Text-Generative Models',
		url: 'https://arxiv.org/abs/2408.04619',
		venue: 'IEEE VIS 2024 (poster)',
		cite: 'Cho et al., 2024'
	},
	{
		id: 'instructgpt',
		authors: 'Long Ouyang, Jeff Wu, Xu Jiang, et al.',
		year: 2022,
		title: 'Training language models to follow instructions with human feedback',
		url: 'https://arxiv.org/abs/2203.02155',
		venue: 'NeurIPS 2022',
		cite: 'Ouyang et al., 2022'
	},
	{
		id: 'hf-chat-templates',
		authors: 'Hugging Face',
		year: 2025,
		title: 'Chat templates (Transformers documentation)',
		url: 'https://huggingface.co/docs/transformers/main/en/chat_templating',
		snapshot:
			'https://github.com/huggingface/transformers/blob/v5.27.1/docs/source/en/chat_templating.md',
		cite: 'HF docs, Chat templates'
	},
	{
		id: 'urial',
		authors: 'Bill Yuchen Lin, Abhilasha Ravichander, Ximing Lu, et al.',
		year: 2023,
		title: 'The Unlocking Spell on Base LLMs: Rethinking Alignment via In-Context Learning',
		url: 'https://arxiv.org/abs/2312.01552',
		cite: 'Lin et al., 2023'
	},
	{
		id: 'llama3',
		authors: 'Aaron Grattafiori, Abhimanyu Dubey, Abhinav Jauhri, et al.',
		year: 2024,
		title: 'The Llama 3 Herd of Models',
		url: 'https://arxiv.org/abs/2407.21783',
		cite: 'Grattafiori et al., 2024'
	},
	{
		id: 'olmo2',
		authors: 'Team OLMo, Pete Walsh, Luca Soldaini, Dirk Groeneveld, et al.',
		year: 2024,
		title: '2 OLMo 2 Furious',
		url: 'https://arxiv.org/abs/2501.00656',
		cite: 'Team OLMo, 2024'
	},
	{
		id: 'olmo3',
		authors: 'Team Olmo',
		year: 2025,
		title: 'Olmo 3',
		url: 'https://arxiv.org/abs/2512.13961',
		cite: 'Team Olmo, 2025'
	},
	{
		id: 'qwen3',
		authors: 'An Yang, Anfeng Li, Baosong Yang, et al.',
		year: 2025,
		title: 'Qwen3 Technical Report',
		url: 'https://arxiv.org/abs/2505.09388',
		cite: 'Yang et al., 2025'
	},
	{
		id: 'qwen3-8b-card',
		authors: 'Qwen Team',
		year: 2025,
		title: 'Qwen3-8B model card',
		url: 'https://huggingface.co/Qwen/Qwen3-8B',
		snapshot:
			'https://huggingface.co/Qwen/Qwen3-8B/blob/b968826d9c46dd6066d109eabc6255188de91218/README.md',
		cite: 'Qwen3-8B card'
	},
	{
		id: 'qwen3-tokenizer',
		authors: 'Qwen Team',
		year: 2025,
		title: 'tokenizer_config.json of Qwen3-8B-Base',
		url: 'https://huggingface.co/Qwen/Qwen3-8B-Base/blob/main/tokenizer_config.json',
		snapshot:
			'https://huggingface.co/Qwen/Qwen3-8B-Base/blob/49e3418fbbbca6ecbdf9608b4d22e5a407081db4/tokenizer_config.json',
		cite: 'Qwen3-8B-Base tokenizer config'
	},
	{
		id: 'qwen3-8b-tokenizer',
		authors: 'Qwen Team',
		year: 2025,
		title: 'tokenizer_config.json of Qwen3-8B',
		url: 'https://huggingface.co/Qwen/Qwen3-8B/blob/main/tokenizer_config.json',
		snapshot:
			'https://huggingface.co/Qwen/Qwen3-8B/blob/b968826d9c46dd6066d109eabc6255188de91218/tokenizer_config.json',
		cite: 'Qwen3-8B tokenizer config'
	},
	{
		id: 'trl-qwen3-template',
		authors: 'Hugging Face',
		year: 2026,
		title: 'qwen3_training.jinja: TRL training template for Qwen3',
		url: 'https://github.com/huggingface/trl/blob/main/trl/chat_templates/qwen3_training.jinja',
		snapshot:
			'https://github.com/huggingface/trl/blob/v1.21.0/trl/chat_templates/qwen3_training.jinja',
		cite: 'TRL, Qwen3 training template'
	},
	{
		id: 'smollm3-base-card',
		authors: 'Hugging Face',
		year: 2025,
		title: 'SmolLM3-3B-Base model card',
		url: 'https://huggingface.co/HuggingFaceTB/SmolLM3-3B-Base',
		snapshot:
			'https://huggingface.co/HuggingFaceTB/SmolLM3-3B-Base/blob/d78a42f79198603e614095753484a04c10c2b940/README.md',
		cite: 'SmolLM3-3B-Base card'
	},
	{
		id: 'smollm3',
		authors: 'Elie Bakouch, et al. (Hugging Face)',
		year: 2025,
		title: 'SmolLM3: smol, multilingual, long-context reasoner',
		url: 'https://huggingface.co/blog/smollm3',
		cite: 'Bakouch et al., 2025'
	},
	{
		id: 'nucleus',
		authors: 'Ari Holtzman, Jan Buys, Li Du, Maxwell Forbes, Yejin Choi',
		year: 2019,
		title: 'The Curious Case of Neural Text Degeneration',
		url: 'https://arxiv.org/abs/1904.09751',
		venue: 'ICLR 2020',
		cite: 'Holtzman et al., 2019'
	},
	{
		id: 'minp',
		authors: 'Minh Nhat Nguyen, Andrew Baker, Clement Neo, Allen Roush, et al.',
		year: 2024,
		title: 'Turning Up the Heat: Min-p Sampling for Creative and Coherent LLM Outputs',
		url: 'https://arxiv.org/abs/2407.01082',
		venue: 'ICLR 2025',
		cite: 'Nguyen et al., 2024'
	},
	{
		id: 'lima',
		authors: 'Chunting Zhou, Pengfei Liu, Puxin Xu, et al.',
		year: 2023,
		title: 'LIMA: Less Is More for Alignment',
		url: 'https://arxiv.org/abs/2305.11206',
		venue: 'NeurIPS 2023',
		cite: 'Zhou et al., 2023'
	},
	{
		id: 'tulu3',
		authors: 'Nathan Lambert, Jacob Morrison, Valentina Pyatkin, Shengyi Huang, et al.',
		year: 2024,
		title: 'Tulu 3: Pushing Frontiers in Open Language Model Post-Training',
		url: 'https://arxiv.org/abs/2411.15124',
		cite: 'Lambert et al., 2024'
	},
	{
		id: 'flan',
		authors: 'Jason Wei, Maarten Bosma, Vincent Y. Zhao, Kelvin Guu, et al.',
		year: 2021,
		title: 'Finetuned Language Models Are Zero-Shot Learners',
		url: 'https://arxiv.org/abs/2109.01652',
		venue: 'ICLR 2022',
		cite: 'Wei et al., 2021'
	},
	{
		id: 'trl-sft',
		authors: 'Hugging Face',
		year: 2025,
		title: 'SFT Trainer (TRL documentation)',
		url: 'https://huggingface.co/docs/trl/sft_trainer',
		snapshot: 'https://huggingface.co/docs/trl/v1.21.0/sft_trainer',
		cite: 'TRL docs, SFT Trainer'
	},
	{
		id: 'smollm2',
		authors: 'Loubna Ben Allal, Anton Lozhkov, Elie Bakouch, et al.',
		year: 2025,
		title: 'SmolLM2: When Smol Goes Big — Data-Centric Training of a Small Language Model',
		url: 'https://arxiv.org/abs/2502.02737',
		cite: 'Ben Allal et al., 2025'
	},
	{
		id: 'lora',
		authors:
			'Edward J. Hu, Yelong Shen, Phillip Wallis, Zeyuan Allen-Zhu, Yuanzhi Li, Shean Wang, Lu Wang, Weizhu Chen',
		year: 2021,
		title: 'LoRA: Low-Rank Adaptation of Large Language Models',
		url: 'https://arxiv.org/abs/2106.09685',
		venue: 'ICLR 2022',
		cite: 'Hu et al., 2021'
	},
	{
		id: 'qlora',
		authors: 'Tim Dettmers, Artidoro Pagnoni, Ari Holtzman, Luke Zettlemoyer',
		year: 2023,
		title: 'QLoRA: Efficient Finetuning of Quantized LLMs',
		url: 'https://arxiv.org/abs/2305.14314',
		venue: 'NeurIPS 2023',
		cite: 'Dettmers et al., 2023'
	},
	{
		id: 'rslora',
		authors: 'Damjan Kalajdzievski',
		year: 2023,
		title: 'A Rank Stabilization Scaling Factor for Fine-Tuning with LoRA',
		url: 'https://arxiv.org/abs/2312.03732',
		cite: 'Kalajdzievski, 2023'
	},
	{
		id: 'dora',
		authors:
			'Shih-Yang Liu, Chien-Yi Wang, Hongxu Yin, Pavlo Molchanov, Yu-Chiang Frank Wang, Kwang-Ting Cheng, Min-Hung Chen',
		year: 2024,
		title: 'DoRA: Weight-Decomposed Low-Rank Adaptation',
		url: 'https://arxiv.org/abs/2402.09353',
		venue: 'ICML 2024',
		cite: 'Liu et al., 2024'
	},
	{
		id: 'lora-without-regret',
		authors: 'John Schulman and Thinking Machines Lab',
		year: 2025,
		title: 'LoRA Without Regret',
		url: 'https://thinkingmachines.ai/blog/lora/',
		venue: 'Thinking Machines Lab: Connectionism',
		cite: 'Schulman et al., 2025'
	},
	{
		id: 'peft-lora',
		authors: 'Hugging Face',
		year: 2025,
		title: 'LoRA (PEFT documentation)',
		url: 'https://huggingface.co/docs/peft/main/en/package_reference/lora',
		snapshot: 'https://huggingface.co/docs/peft/v0.22.0/package_reference/lora',
		cite: 'PEFT docs, LoRA'
	},
	{
		id: 'hf-model-cards',
		authors: 'Hugging Face',
		year: 2025,
		title: 'Model Cards: specifying a base model (Hub documentation)',
		url: 'https://huggingface.co/docs/hub/model-cards#specifying-a-base-model',
		cite: 'HF Hub docs, Model Cards'
	},
	{
		id: 'saxe-linear',
		authors: 'Andrew M. Saxe, James L. McClelland, Surya Ganguli',
		year: 2013,
		title: 'Exact solutions to the nonlinear dynamics of learning in deep linear neural networks',
		url: 'https://arxiv.org/abs/1312.6120',
		venue: 'ICLR 2014',
		cite: 'Saxe et al., 2013'
	},
	{
		id: 'peft-kbit',
		authors: 'Hugging Face',
		year: 2025,
		title: 'prepare_model_for_kbit_training (PEFT source, src/peft/utils/other.py)',
		url: 'https://github.com/huggingface/peft/blob/main/src/peft/utils/other.py',
		snapshot: 'https://github.com/huggingface/peft/blob/v0.22.0/src/peft/utils/other.py',
		cite: 'PEFT source, kbit training'
	},
	{
		id: 'lora-learns-less',
		authors: 'Dan Biderman, Jacob Portes, Jose Javier Gonzalez Ortiz, et al.',
		year: 2024,
		title: 'LoRA Learns Less and Forgets Less',
		url: 'https://arxiv.org/abs/2405.09673',
		venue: 'TMLR 2024',
		cite: 'Biderman et al., 2024'
	},
	{
		id: 'christiano-prefs',
		authors: 'Paul Christiano, Jan Leike, Tom B. Brown, Miljan Martic, Shane Legg, Dario Amodei',
		year: 2017,
		title: 'Deep Reinforcement Learning from Human Preferences',
		url: 'https://arxiv.org/abs/1706.03741',
		cite: 'Christiano et al., 2017'
	},
	{
		id: 'ziegler-prefs',
		authors:
			'Daniel M. Ziegler, Nisan Stiennon, Jeffrey Wu, Tom B. Brown, Alec Radford, Dario Amodei, Paul Christiano, Geoffrey Irving',
		year: 2019,
		title: 'Fine-Tuning Language Models from Human Preferences',
		url: 'https://arxiv.org/abs/1909.08593',
		cite: 'Ziegler et al., 2019'
	},
	{
		id: 'stiennon-summarize',
		authors:
			'Nisan Stiennon, Long Ouyang, Jeff Wu, Daniel M. Ziegler, Ryan Lowe, Chelsea Voss, Alec Radford, Dario Amodei, Paul Christiano',
		year: 2020,
		title: 'Learning to summarize from human feedback',
		url: 'https://arxiv.org/abs/2009.01325',
		venue: 'NeurIPS 2020',
		cite: 'Stiennon et al., 2020'
	},
	{
		id: 'ppo',
		authors: 'John Schulman, Filip Wolski, Prafulla Dhariwal, Alec Radford, Oleg Klimov',
		year: 2017,
		title: 'Proximal Policy Optimization Algorithms',
		url: 'https://arxiv.org/abs/1707.06347',
		cite: 'Schulman et al., 2017'
	},
	{
		id: 'gae',
		authors: 'John Schulman, Philipp Moritz, Sergey Levine, Michael Jordan, Pieter Abbeel',
		year: 2015,
		title: 'High-Dimensional Continuous Control Using Generalized Advantage Estimation',
		url: 'https://arxiv.org/abs/1506.02438',
		cite: 'Schulman et al., 2015'
	},
	{
		id: 'rlhf-details',
		authors:
			'Shengyi Huang, Michael Noukhovitch, Arian Hosseini, Kashif Rasul, Weixun Wang, Lewis Tunstall',
		year: 2024,
		title: 'The N+ Implementation Details of RLHF with PPO: A Case Study on TL;DR Summarization',
		url: 'https://arxiv.org/abs/2403.17031',
		cite: 'Huang et al., 2024'
	},
	{
		id: 'rm-overoptimization',
		authors: 'Leo Gao, John Schulman, Jacob Hilton',
		year: 2022,
		title: 'Scaling Laws for Reward Model Overoptimization',
		url: 'https://arxiv.org/abs/2210.10760',
		cite: 'Gao et al., 2022'
	},
	{
		id: 'rlhf-length',
		authors: 'Prasann Singhal, Tanya Goyal, Jiacheng Xu, Greg Durrett',
		year: 2023,
		title: 'A Long Way to Go: Investigating Length Correlations in RLHF',
		url: 'https://arxiv.org/abs/2310.03716',
		venue: 'COLM 2024',
		cite: 'Singhal et al., 2023'
	},
	{
		id: 'sycophancy',
		authors: 'Mrinank Sharma, Meg Tong, Tomasz Korbak, et al.',
		year: 2023,
		title: 'Towards Understanding Sycophancy in Language Models',
		url: 'https://arxiv.org/abs/2310.13548',
		cite: 'Sharma et al., 2023'
	},
	{
		id: 'constitutional-ai',
		authors: 'Yuntao Bai, Saurav Kadavath, Sandipan Kundu, Amanda Askell, et al.',
		year: 2022,
		title: 'Constitutional AI: Harmlessness from AI Feedback',
		url: 'https://arxiv.org/abs/2212.08073',
		cite: 'Bai et al., 2022'
	},
	{
		id: 'llama2',
		authors: 'Hugo Touvron, Louis Martin, Kevin Stone, et al.',
		year: 2023,
		title: 'Llama 2: Open Foundation and Fine-Tuned Chat Models',
		url: 'https://arxiv.org/abs/2307.09288',
		cite: 'Touvron et al., 2023'
	},
	{
		id: 'dpo',
		authors:
			'Rafael Rafailov, Archit Sharma, Eric Mitchell, Stefano Ermon, Christopher D. Manning, Chelsea Finn',
		year: 2023,
		title: 'Direct Preference Optimization: Your Language Model is Secretly a Reward Model',
		url: 'https://arxiv.org/abs/2305.18290',
		cite: 'Rafailov et al., 2023'
	},
	{
		id: 'deepseekmath',
		authors: 'Zhihong Shao, Peiyi Wang, Qihao Zhu, et al.',
		year: 2024,
		title: 'DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models',
		url: 'https://arxiv.org/abs/2402.03300',
		cite: 'Shao et al., 2024'
	},
	{
		id: 'trl-reward',
		authors: 'Hugging Face',
		year: 2026,
		title: 'Reward Trainer (TRL documentation)',
		url: 'https://huggingface.co/docs/trl/reward_trainer',
		snapshot: 'https://huggingface.co/docs/trl/v1.21.0/reward_trainer',
		cite: 'TRL docs, Reward Trainer'
	},
	{
		id: 'trl-ppo-removed',
		authors: 'Hugging Face',
		year: 2026,
		title: 'TRL v1.13.0 release notes (PPOTrainer removed)',
		url: 'https://github.com/huggingface/trl/releases/tag/v1.13.0',
		cite: 'TRL v1.13.0 release notes'
	},
	{
		id: 'ipo',
		authors: 'Mohammad Gheshlaghi Azar, Mark Rowland, Bilal Piot, et al.',
		year: 2023,
		title: 'A General Theoretical Paradigm to Understand Learning from Human Preferences',
		url: 'https://arxiv.org/abs/2310.12036',
		cite: 'Azar et al., 2023'
	},
	{
		id: 'kto',
		authors: 'Kawin Ethayarajh, Winnie Xu, Niklas Muennighoff, Dan Jurafsky, Douwe Kiela',
		year: 2024,
		title: 'KTO: Model Alignment as Prospect Theoretic Optimization',
		url: 'https://arxiv.org/abs/2402.01306',
		venue: 'ICML 2024',
		cite: 'Ethayarajh et al., 2024'
	},
	{
		id: 'orpo',
		authors: 'Jiwoo Hong, Noah Lee, James Thorne',
		year: 2024,
		title: 'ORPO: Monolithic Preference Optimization without Reference Model',
		url: 'https://arxiv.org/abs/2403.07691',
		cite: 'Hong et al., 2024'
	},
	{
		id: 'simpo',
		authors: 'Yu Meng, Mengzhou Xia, Danqi Chen',
		year: 2024,
		title: 'SimPO: Simple Preference Optimization with a Reference-Free Reward',
		url: 'https://arxiv.org/abs/2405.14734',
		venue: 'NeurIPS 2024',
		cite: 'Meng et al., 2024'
	},
	{
		id: 'dpo-length',
		authors: 'Ryan Park, Rafael Rafailov, Stefano Ermon, Chelsea Finn',
		year: 2024,
		title: 'Disentangling Length from Quality in Direct Preference Optimization',
		url: 'https://arxiv.org/abs/2403.19159',
		cite: 'Park et al., 2024'
	},
	{
		id: 'razin-displacement',
		authors: 'Noam Razin, Sadhika Malladi, Adithya Bhaskar, et al.',
		year: 2024,
		title: 'Unintentional Unalignment: Likelihood Displacement in Direct Preference Optimization',
		url: 'https://arxiv.org/abs/2410.08847',
		venue: 'ICLR 2025',
		cite: 'Razin et al., 2024'
	},
	{
		id: 'smaug',
		authors: 'Arka Pal, Deep Karkhanis, Samuel Dooley, et al.',
		year: 2024,
		title: 'Smaug: Fixing Failure Modes of Preference Optimisation with DPO-Positive',
		url: 'https://arxiv.org/abs/2402.13228',
		cite: 'Pal et al., 2024'
	},
	{
		id: 'dpo-vs-ppo',
		authors: 'Shusheng Xu, Wei Fu, Jiaxuan Gao, et al.',
		year: 2024,
		title: 'Is DPO Superior to PPO for LLM Alignment? A Comprehensive Study',
		url: 'https://arxiv.org/abs/2404.10719',
		cite: 'Xu et al., 2024'
	},
	{
		id: 'unpacking-dpo-ppo',
		authors: 'Hamish Ivison, Yizhong Wang, Jiacheng Liu, et al.',
		year: 2024,
		title:
			'Unpacking DPO and PPO: Disentangling Best Practices for Learning from Preference Feedback',
		url: 'https://arxiv.org/abs/2406.09279',
		venue: 'NeurIPS 2024',
		cite: 'Ivison et al., 2024'
	},
	{
		id: 'apo',
		authors: "Karel D'Oosterlinck, Winnie Xu, Chris Develder, et al.",
		year: 2024,
		title:
			'Anchored Preference Optimization and Contrastive Revisions: Addressing Underspecification in Alignment',
		url: 'https://arxiv.org/abs/2408.06266',
		cite: "D'Oosterlinck et al., 2024"
	},
	{
		id: 'delta-learning',
		authors: 'Scott Geng, Hamish Ivison, Chun-Liang Li, et al.',
		year: 2025,
		title: 'The Delta Learning Hypothesis: Preference Tuning on Weak Data can Yield Strong Gains',
		url: 'https://arxiv.org/abs/2507.06187',
		venue: 'COLM 2025',
		cite: 'Geng et al., 2025'
	},
	{
		id: 'trl-dpo',
		authors: 'Hugging Face',
		year: 2026,
		title: 'DPO Trainer (TRL documentation)',
		url: 'https://huggingface.co/docs/trl/dpo_trainer',
		snapshot: 'https://huggingface.co/docs/trl/v1.21.0/dpo_trainer',
		cite: 'TRL docs, DPO Trainer'
	},
	{
		id: 'deepseek-r1',
		authors: 'DeepSeek-AI, Daya Guo, Dejian Yang, et al.',
		year: 2025,
		title: 'DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning',
		url: 'https://arxiv.org/abs/2501.12948',
		venue: 'Nature 645 (2025)',
		cite: 'DeepSeek-AI, 2025'
	},
	{
		id: 'dr-grpo',
		authors: 'Zichen Liu, Changyu Chen, Wenjun Li, et al.',
		year: 2025,
		title: 'Understanding R1-Zero-Like Training: A Critical Perspective',
		url: 'https://arxiv.org/abs/2503.20783',
		venue: 'COLM 2025',
		cite: 'Liu et al., 2025'
	},
	{
		id: 'dapo',
		authors: 'Qiying Yu, Zheng Zhang, Ruofei Zhu, et al.',
		year: 2025,
		title: 'DAPO: An Open-Source LLM Reinforcement Learning System at Scale',
		url: 'https://arxiv.org/abs/2503.14476',
		cite: 'Yu et al., 2025'
	},
	{
		id: 'trl-grpo',
		authors: 'Hugging Face',
		year: 2026,
		title: 'GRPO Trainer (TRL documentation)',
		url: 'https://huggingface.co/docs/trl/grpo_trainer',
		snapshot: 'https://huggingface.co/docs/trl/v1.21.0/grpo_trainer',
		cite: 'TRL docs, GRPO Trainer'
	},
	{
		id: 'openai-cot-monitoring',
		authors: 'Bowen Baker, Joost Huizinga, Leo Gao, et al.',
		year: 2025,
		title: 'Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation',
		url: 'https://arxiv.org/abs/2503.11926',
		cite: 'Baker et al., 2025'
	},
	{
		id: 'mimo-v2-flash',
		authors: 'LLM-Core Xiaomi, Bangjun Xiao, et al.',
		year: 2026,
		title: 'MiMo-V2-Flash Technical Report',
		url: 'https://arxiv.org/abs/2601.02780',
		cite: 'Xiaomi, 2026'
	},
	{
		id: 'yue-rlvr',
		authors: 'Yang Yue, Zhiqi Chen, Rui Lu, et al.',
		year: 2025,
		title:
			'Does Reinforcement Learning Really Incentivize Reasoning Capacity in LLMs Beyond the Base Model?',
		url: 'https://arxiv.org/abs/2504.13837',
		venue: 'NeurIPS 2025',
		cite: 'Yue et al., 2025'
	},
	{
		id: 'prorl',
		authors: 'Mingjie Liu, Shizhe Diao, Ximing Lu, et al.',
		year: 2025,
		title:
			'ProRL: Prolonged Reinforcement Learning Expands Reasoning Boundaries in Large Language Models',
		url: 'https://arxiv.org/abs/2505.24864',
		cite: 'Liu et al., 2025 (ProRL)'
	},
	{
		id: 'spurious-rewards',
		authors: 'Rulin Shao, Shuyue Stella Li, Rui Xin, et al.',
		year: 2025,
		title: 'Spurious Rewards: Rethinking Training Signals in RLVR',
		url: 'https://arxiv.org/abs/2506.10947',
		cite: 'Shao et al., 2025'
	},
	{
		id: 'rl-memorization',
		authors: 'Mingqi Wu, Zhihao Zhang, Qiaole Dong, et al.',
		year: 2025,
		title:
			'Reasoning or Memorization? Unreliable Results of Reinforcement Learning Due to Data Contamination',
		url: 'https://arxiv.org/abs/2507.10532',
		venue: 'AAAI 2026',
		cite: 'Wu et al., 2025'
	},
	{
		id: 'hinton-kd',
		authors: 'Geoffrey Hinton, Oriol Vinyals, Jeff Dean',
		year: 2015,
		title: 'Distilling the Knowledge in a Neural Network',
		url: 'https://arxiv.org/abs/1503.02531',
		venue: 'NIPS 2014 Deep Learning Workshop',
		cite: 'Hinton et al., 2015'
	},
	{
		id: 'seqkd',
		authors: 'Yoon Kim, Alexander M. Rush',
		year: 2016,
		title: 'Sequence-Level Knowledge Distillation',
		url: 'https://arxiv.org/abs/1606.07947',
		venue: 'EMNLP 2016',
		cite: 'Kim & Rush, 2016'
	},
	{
		id: 'minillm',
		authors: 'Yuxian Gu, Li Dong, Furu Wei, Minlie Huang',
		year: 2023,
		title: 'MiniLLM: On-Policy Distillation of Large Language Models',
		url: 'https://arxiv.org/abs/2306.08543',
		venue: 'ICLR 2024',
		cite: 'Gu et al., 2023'
	},
	{
		id: 'gkd',
		authors: 'Rishabh Agarwal, Nino Vieillard, Yongchao Zhou, et al.',
		year: 2023,
		title: 'On-Policy Distillation of Language Models: Learning from Self-Generated Mistakes',
		url: 'https://arxiv.org/abs/2306.13649',
		venue: 'ICLR 2024',
		cite: 'Agarwal et al., 2023'
	},
	{
		id: 'tm-opd',
		authors: 'Kevin Lu, Thinking Machines Lab',
		year: 2025,
		title: 'On-Policy Distillation',
		url: 'https://thinkingmachines.ai/blog/on-policy-distillation/',
		venue: 'Thinking Machines Lab: Connectionism',
		cite: 'Lu et al., 2025'
	},
	{
		id: 'r1-0528-qwen3-8b',
		authors: 'DeepSeek-AI',
		year: 2025,
		title: 'DeepSeek-R1-0528-Qwen3-8B model card',
		url: 'https://huggingface.co/deepseek-ai/DeepSeek-R1-0528-Qwen3-8B',
		snapshot:
			'https://huggingface.co/deepseek-ai/DeepSeek-R1-0528-Qwen3-8B/blob/6e8885a6ff5c1dc5201574c8fd700323f23c25fa/README.md',
		cite: 'R1-0528-Qwen3-8B card'
	},
	{
		id: 'deepseek-r1-card',
		authors: 'DeepSeek-AI',
		year: 2025,
		title: 'DeepSeek-R1 model card',
		url: 'https://huggingface.co/deepseek-ai/DeepSeek-R1',
		snapshot:
			'https://huggingface.co/deepseek-ai/DeepSeek-R1/blob/56d4cbbb4d29f4355bab4b9a39ccb717a14ad5ad/README.md',
		cite: 'DeepSeek-R1 card'
	},
	{
		id: 'uld',
		authors: 'Nicolas Boizard, Kevin El Haddad, Céline Hudelot, Pierre Colombo',
		year: 2024,
		title: 'Towards Cross-Tokenizer Distillation: the Universal Logit Distillation Loss for LLMs',
		url: 'https://arxiv.org/abs/2402.12030',
		venue: 'TMLR',
		cite: 'Boizard et al., 2024'
	},
	{
		id: 'false-promise',
		authors: 'Arnav Gudibande, Eric Wallace, Charlie Snell, et al.',
		year: 2023,
		title: 'The False Promise of Imitating Proprietary LLMs',
		url: 'https://arxiv.org/abs/2305.15717',
		cite: 'Gudibande et al., 2023'
	},
	{
		id: 'subliminal',
		authors: 'Alex Cloud, Minh Le, James Chua, et al.',
		year: 2026,
		title: 'Language models transmit behavioural traits through hidden signals in data',
		url: 'https://www.nature.com/articles/s41586-026-10319-8',
		venue: 'Nature 652 (2026); preprint: arXiv 2507.14805',
		cite: 'Cloud et al., 2026'
	},
	{
		id: 'openai-terms',
		authors: 'OpenAI',
		year: 2026,
		title: 'Terms of Use (effective 1 January 2026)',
		url: 'https://openai.com/policies/row-terms-of-use/',
		cite: 'OpenAI Terms of Use'
	},
	{
		id: 'refusal-direction',
		authors: 'Andy Arditi, Oscar Obeso, Aaquib Syed, et al.',
		year: 2024,
		title: 'Refusal in Language Models Is Mediated by a Single Direction',
		url: 'https://arxiv.org/abs/2406.11717',
		venue: 'NeurIPS 2024',
		cite: 'Arditi et al., 2024'
	},
	{
		id: 'concept-cones',
		authors: 'Tom Wollschläger, Jannes Elstner, Simon Geisler, et al.',
		year: 2025,
		title:
			'The Geometry of Refusal in Large Language Models: Concept Cones and Representational Independence',
		url: 'https://arxiv.org/abs/2502.17420',
		venue: 'ICML 2025',
		cite: 'Wollschläger et al., 2025'
	},
	{
		id: 'harm-vs-refusal',
		authors: 'Jiachen Zhao, Jing Huang, Zhengxuan Wu, David Bau, Weiyan Shi',
		year: 2025,
		title: 'LLMs Encode Harmfulness and Refusal Separately',
		url: 'https://arxiv.org/abs/2507.11878',
		venue: 'NeurIPS 2025',
		cite: 'Zhao et al., 2025'
	},
	{
		id: 'more-than-direction',
		authors: 'Faaiz Joad, Majd Hawasly, Sabri Boughorbel, et al.',
		year: 2026,
		title: 'There Is More to Refusal in Large Language Models than a Single Direction',
		url: 'https://arxiv.org/abs/2602.02132',
		venue: 'EMNLP 2026',
		cite: 'Joad et al., 2026'
	},
	{
		id: 'abliteration-comparison',
		authors: 'Richard J. Young',
		year: 2025,
		title: 'Comparative Analysis of LLM Abliteration Methods: A Cross-Architecture Evaluation',
		url: 'https://arxiv.org/abs/2512.13655',
		cite: 'Young, 2025'
	},
	{
		id: 'extended-refusal',
		authors: 'Harethah Abu Shairah, Hasan Abed Al Kader Hammoud, Bernard Ghanem, George Turkiyyah',
		year: 2025,
		title: 'An Embarrassingly Simple Defense Against LLM Abliteration Attacks',
		url: 'https://arxiv.org/abs/2505.19056',
		cite: 'Abu Shairah et al., 2025'
	},
	{
		id: 'decoy-direction',
		authors: 'Aashiq Muhamed, Mona T. Diab, Virginia Smith',
		year: 2026,
		title: 'Decoy Direction Optimization: A Post-Hoc Defense Against LLM Abliteration',
		url: 'https://arxiv.org/abs/2609.16204',
		cite: 'Muhamed et al., 2026'
	},
	{
		id: 'model-soups',
		authors: 'Mitchell Wortsman, Gabriel Ilharco, Samir Yitzhak Gadre, et al.',
		year: 2022,
		title:
			'Model soups: averaging weights of multiple fine-tuned models improves accuracy without increasing inference time',
		url: 'https://arxiv.org/abs/2203.05482',
		venue: 'ICML 2022',
		cite: 'Wortsman et al., 2022'
	},
	{
		id: 'task-arithmetic',
		authors: 'Gabriel Ilharco, Marco Tulio Ribeiro, Mitchell Wortsman, et al.',
		year: 2022,
		title: 'Editing Models with Task Arithmetic',
		url: 'https://arxiv.org/abs/2212.04089',
		venue: 'ICLR 2023',
		cite: 'Ilharco et al., 2022'
	},
	{
		id: 'ties',
		authors: 'Prateek Yadav, Derek Tam, Leshem Choshen, Colin Raffel, Mohit Bansal',
		year: 2023,
		title: 'TIES-Merging: Resolving Interference When Merging Models',
		url: 'https://arxiv.org/abs/2306.01708',
		venue: 'NeurIPS 2023',
		cite: 'Yadav et al., 2023'
	},
	{
		id: 'dare',
		authors: 'Le Yu, Bowen Yu, Haiyang Yu, Fei Huang, Yongbin Li',
		year: 2023,
		title:
			'Language Models are Super Mario: Absorbing Abilities from Homologous Models as a Free Lunch',
		url: 'https://arxiv.org/abs/2311.03099',
		venue: 'ICML 2024',
		cite: 'Yu et al., 2023'
	},
	{
		id: 'mergekit',
		authors: 'Charles Goddard, Shamane Siriwardhana, Malikeh Ehghaghi, et al.',
		year: 2024,
		title: "Arcee's MergeKit: A Toolkit for Merging Large Language Models",
		url: 'https://arxiv.org/abs/2403.13257',
		venue: 'EMNLP 2024 Industry Track',
		cite: 'Goddard et al., 2024'
	},
	{
		id: 'mergekit-repo',
		authors: 'Arcee AI',
		year: 2026,
		title: 'mergekit: merge methods documentation and source',
		url: 'https://github.com/arcee-ai/mergekit/blob/main/docs/merge_methods.md',
		snapshot:
			'https://github.com/arcee-ai/mergekit/blob/add55c029182bbbc6f45b8867eee160ff0195bfe/docs/merge_methods.md',
		cite: 'mergekit docs'
	},
	{
		id: 'transfer-basin',
		authors: 'Behnam Neyshabur, Hanie Sedghi, Chiyuan Zhang',
		year: 2020,
		title: 'What is being transferred in transfer learning?',
		url: 'https://arxiv.org/abs/2008.11687',
		venue: 'NeurIPS 2020',
		cite: 'Neyshabur et al., 2020'
	},
	{
		id: 'warp',
		authors: 'Alexandre Ramé, Johan Ferret, Nino Vieillard, et al.',
		year: 2024,
		title: 'WARP: On the Benefits of Weight Averaged Rewarded Policies',
		url: 'https://arxiv.org/abs/2406.16768',
		cite: 'Ramé et al., 2024'
	},
	{
		id: 'cantonese-chat-vector',
		authors: 'hon9kon9ize',
		year: 2026,
		title: 'CantoneseLLM-v2.0-8B-Thinking-Chat-Vector-Merged model card',
		url: 'https://huggingface.co/hon9kon9ize/CantoneseLLM-v2.0-8B-Thinking-Chat-Vector-Merged',
		snapshot:
			'https://huggingface.co/hon9kon9ize/CantoneseLLM-v2.0-8B-Thinking-Chat-Vector-Merged/blob/61582e108d570a763aefc9fdcbf1e54545ce9c72/README.md',
		cite: 'CantoneseLLM card'
	},
	{
		id: 'hf-leaderboard-faq',
		authors: 'Hugging Face',
		year: 2024,
		title: 'Open LLM Leaderboard: FAQ',
		url: 'https://huggingface.co/docs/leaderboards/open_llm_leaderboard/faq',
		cite: 'HF leaderboard docs'
	},
	{
		id: 'qwen3-8b-base-card',
		authors: 'Qwen Team',
		year: 2025,
		title: 'Qwen3-8B-Base model card',
		url: 'https://huggingface.co/Qwen/Qwen3-8B-Base',
		snapshot:
			'https://huggingface.co/Qwen/Qwen3-8B-Base/blob/49e3418fbbbca6ecbdf9608b4d22e5a407081db4/README.md',
		cite: 'Qwen3-8B-Base card'
	},
	{
		id: 'qwen3-8b-gguf-card',
		authors: 'Qwen Team',
		year: 2025,
		title: 'Qwen3-8B-GGUF model card',
		url: 'https://huggingface.co/Qwen/Qwen3-8B-GGUF',
		snapshot:
			'https://huggingface.co/Qwen/Qwen3-8B-GGUF/blob/7c41481f57cb95916b40956ab2f0b139b296d974/README.md',
		cite: 'Qwen3-8B-GGUF card'
	},
	{
		id: 'qwen3guard',
		authors: 'Haiquan Zhao, Chenhan Yuan, Fei Huang, et al.',
		year: 2025,
		title: 'Qwen3Guard Technical Report',
		url: 'https://arxiv.org/abs/2510.14276',
		cite: 'Zhao et al., 2025 (Qwen3Guard)'
	},
	{
		id: 'qwen3guard-card',
		authors: 'Qwen Team',
		year: 2025,
		title: 'Qwen3Guard-Gen-8B model card',
		url: 'https://huggingface.co/Qwen/Qwen3Guard-Gen-8B',
		snapshot:
			'https://huggingface.co/Qwen/Qwen3Guard-Gen-8B/blob/4505cb1a6f1864f21f8b27f7daf1b9a1aab6edbb/README.md',
		cite: 'Qwen3Guard card'
	},
	{
		id: 'discoverllm-card',
		authors: 'KIXLAB',
		year: 2026,
		title: 'DiscoverLLM-creative-writing-Qwen3-8B model card',
		url: 'https://huggingface.co/kixlab/DiscoverLLM-creative-writing-Qwen3-8B',
		snapshot:
			'https://huggingface.co/kixlab/DiscoverLLM-creative-writing-Qwen3-8B/blob/2f4ca308567419871e5a08adc6f7429b987dea3c/README.md',
		cite: 'DiscoverLLM card'
	},
	{
		id: 'mergekit-105-card',
		authors: 'MergekitCloud',
		year: 2026,
		title: 'mergekit-105 repository',
		url: 'https://huggingface.co/MergekitCloud/mergekit-105',
		snapshot:
			'https://huggingface.co/MergekitCloud/mergekit-105/blob/749c6ef593445fe97f52db32e819e97483acb173/README.md',
		cite: 'mergekit-105'
	},
	{
		id: 'della',
		authors: 'Pala Tej Deep, Rishabh Bhardwaj, Soujanya Poria',
		year: 2024,
		title: 'DELLA-Merging: Reducing Interference in Model Merging through Magnitude-Based Sampling',
		url: 'https://arxiv.org/abs/2406.11617',
		cite: 'Deep et al., 2024'
	},
	{
		id: 'hf-downloads',
		authors: 'Hugging Face',
		year: 2026,
		title: 'Models Download Stats (Hub documentation)',
		url: 'https://huggingface.co/docs/hub/models-download-stats',
		cite: 'HF Hub docs, Download Stats'
	},
	{
		id: 'mergekit-slerp',
		authors: 'Arcee AI',
		year: 2026,
		title: 'mergekit: slerp.py (source code)',
		url: 'https://github.com/arcee-ai/mergekit/blob/main/mergekit/merge_methods/slerp.py',
		snapshot:
			'https://github.com/arcee-ai/mergekit/blob/add55c029182bbbc6f45b8867eee160ff0195bfe/mergekit/merge_methods/slerp.py',
		cite: 'mergekit source'
	},
	{
		id: 'openai-terms-eu',
		authors: 'OpenAI',
		year: 2026,
		title: 'Europe Terms of Use (updated 16 January 2026)',
		url: 'https://openai.com/policies/eu-terms-of-use/',
		cite: 'OpenAI Europe Terms of Use'
	},
	{
		id: 'trl-grpo-source',
		authors: 'Hugging Face',
		year: 2026,
		title: 'TRL v1.21.0: grpo_trainer.py (source code)',
		url: 'https://github.com/huggingface/trl/blob/v1.21.0/trl/trainer/grpo_trainer.py',
		cite: 'TRL source, GRPO'
	}
];

export const referenceById = new Map(references.map((r) => [r.id, r]));
