<script lang="ts">
	import ChapterShell from '#lib/components/ChapterShell.svelte';
	import Cite from '#lib/components/Cite.svelte';
	import Tex from '#lib/components/Tex.svelte';
	import PackingDemo from './PackingDemo.svelte';
	import SftLab from './SftLab.svelte';
	import Fold from '#lib/components/Fold.svelte';
	import LabFold from '#lib/components/LabFold.svelte';
	import SftTour from './SftTour.svelte';

	let lab: LabFold;
</script>

<ChapterShell slug="sft">
	{#snippet hero()}
		<SftTour onlab={() => lab.open()} />
		<LabFold
			bind:this={lab}
			hint="Change template, mask and example, and watch what each token teaches."
		>
			<SftLab />
		</LabFold>
	{/snippet}

	<h2 id="same-loss-different-data">Same loss, different data</h2>
	<p>
		Supervised fine-tuning (SFT) uses exactly the pretraining objective, next-token cross-entropy.
		What defines it is <strong>the data</strong>: demonstrations of how we want the model to behave.
		Which tokens count in the loss is a separate choice. In the recipe shown here,
		<strong>a mask</strong>
		keeps only the assistant's tokens: the system and user turns are read, but only the demonstrated reply
		is scored, and the loss is averaged over the scored tokens.
	</p>
	<Fold>
		<Tex
			display
			expr={String.raw`\mathcal{L}_{\text{SFT}}(\theta) = -\frac{1}{\sum_t m_t}\sum_{t} m_t \,\log p_\theta(x_t \mid x_{<t}), \qquad x = (c, y)`}
		/>
		<p>
			Here c is the prompt with its template, y the demonstrated reply and x the two together: x<sub
				>t</sub
			>
			is the token at position t and x<sub>&lt;t</sub> all the tokens before it. The mask m<sub
				>t</sub
			>
			is 1 inside the assistant turn and 0 elsewhere. p<sub>θ</sub> is the probability the model gives
			to the right token.
		</p>
	</Fold>
	<p>
		In Hugging Face code the masked positions get the label <code>-100</code>, which PyTorch's
		cross-entropy ignores. In TRL the choice depends on the dataset and the settings. By default the
		loss covers the whole sequence for plain conversations, and only the completion for
		prompt–completion pairs. <code>assistant_only_loss=True</code> gives almost the mask shown here.
		With Qwen3, TRL also counts the line break after <code>&lt;|im_end|&gt;</code>, and it leaves
		out the empty think block if the example sets <code>enable_thinking=False</code>
		<Cite id="trl-qwen3-template" />. The option relies on
		<code>{'{% generation %}'}</code> markers in the chat template to know where assistant text
		starts and ends; TRL patches the templates of known families such as Qwen3 for you
		<Cite id="trl-sft" />. Turn the switch off in the lab: now the model would also be trained to
		<em>write the user's messages</em>, which is usually not the goal for an assistant. Even then 39
		of the 40 tokens in the default view count, not 40: the first one has nothing before it to be
		predicted from.
	</p>

	<h2 id="chat-templates-the-format-is-just-tokens">Chat templates: the format is just tokens</h2>
	<p>
		A chat model doesn't receive a list of messages. It receives one token sequence produced by a
		<strong>chat template</strong>, a Jinja snippet shipped with the tokenizer and applied by
		<code>tokenizer.apply_chat_template()</code>
		<Cite id="hf-chat-templates" />. Qwen3, SmolLM3 and Olmo 3 share the ChatML layout (<code
			>&lt;|im_start|&gt;role … &lt;|im_end|&gt;</code
		>), though SmolLM3 and Olmo 3 also inject default system text. Llama 3 uses header tokens and
		ends each turn with
		<code>&lt;|eot_id|&gt;</code>. Its 3.1 template always opens with a system turn containing
		“Cutting Knowledge Date: December 2023” and “Today Date: …” lines, even when you give no system
		message. The lab renders that too. At inference, <code>add_generation_prompt=True</code>
		appends the assistant header, so the model's next token starts the reply. Switch the lab to
		<em>Inference prompt</em> to see it.
	</p>
	<p>
		Qwen3 adds a <strong>thinking switch</strong>. With <code>enable_thinking=True</code> the model
		starts its reply with a reasoning trace inside <code>&lt;think&gt; … &lt;/think&gt;</code>. With
		<code>False</code>, the <em>generation prompt</em> gets a pre-filled empty think block, so the
		model skips straight to the answer. In training data, the final assistant turn always has a
		think block: filled for thinking samples, empty for non-thinking ones. Reasoning from earlier
		turns is dropped. The Qwen3 report calls the stage that teaches both behaviours
		<strong>thinking mode fusion</strong>. It is a continued SFT run, after reasoning RL, on a mix
		of thinking and non-thinking samples, with <code>/think</code> and <code>/no_think</code> flags
		in the prompt selecting the mode <Cite id="qwen3" />.
	</p>

	<h3 id="learning-to-stop">Learning to stop</h3>
	<p>
		The end-of-turn token (<code>&lt;|im_end|&gt;</code> or <code>&lt;|eot_id|&gt;</code>) is
		<em>inside</em> the trainable span. Ordinary documents don't contain that token, so the lab
		starts it near zero (look at the “does it stop?” bars at step 0). Those values are illustrative:
		a base model whose pretraining data included chat-formatted text can start higher. SFT pushes it
		close to 1, and that alone fixes the never-stopping behaviour from chapter 1. The stop token
		configured for generation has to agree with the template, too. Qwen3-8B-Base ships with
		<code>&lt;|endoftext|&gt;</code> as EOS, and the post-trained Qwen3-8B with
		<code>&lt;|im_end|&gt;</code>
		<Cite id="qwen3-tokenizer" />
		<Cite id="qwen3-8b-tokenizer" />. If generation watches for the wrong token, it runs past the
		point where training taught the model to stop. TRL's SFT trainer now takes care of this by
		adding the template's end-of-turn token to the trained model's stop tokens <Cite
			id="trl-sft"
		/>.
	</p>

	<h2 id="packing-dont-pay-for-padding">Packing: don't pay for padding</h2>
	<p>
		Conversations vary wildly in length. Padding each one to the longest in the batch wastes most of
		the compute on padding tokens. Modern recipes <strong>pack</strong> several examples into each
		fixed-length row and mask attention so examples can't see each other. In TRL, packing is off by
		default; when you turn it on, the default <code>bfd</code> strategy is best-fit decreasing <Cite
			id="trl-sft"
		/>. SmolLM3 trains SFT with BFD packing <Cite id="smollm3" />, and Olmo 3 packs SFT documents
		into 32K-token sequences
		<Cite id="olmo3" />.
	</p>
	<PackingDemo />
	<p>
		A related detail: how you <em>average</em> the loss. Within one batch, a mean over tokens treats
		them all alike. The trouble starts when the batch is split for gradient accumulation or across
		devices and each piece is averaged on its own: tokens in a piece with few trainable tokens then
		weigh more than tokens in a full one. Tülu 3 switched to a <strong>sum</strong> over tokens,
		which weights all of them equally, and adjusted the learning rate to match <Cite id="tulu3" />.
	</p>

	<h2 id="how-much-data-does-it-take">How much data does it take?</h2>
	<p>
		Opinions here have swung. InstructGPT's SFT step used about 13k training prompts, most written
		by labelers and the rest submitted to the API
		<Cite id="instructgpt" />, and FLAN showed that instruction-formatted versions of existing NLP
		datasets give zero-shot gains <Cite id="flan" />. LIMA fine-tuned a 65B model on only 1,000
		carefully chosen examples and proposed the <strong>superficial alignment hypothesis</strong>:
		the knowledge comes from pretraining, and alignment mostly selects a style and format
		<Cite id="lima" />.
	</p>
	<p>
		Later open recipes qualify that. Tülu 3 found that its models keep improving on average as more
		of its SFT mix is used, with large gains on math (GSM8K), although TruthfulQA got worse <Cite
			id="tulu3"
		/>. Reasoning models are SFT'd on long thinking traces at a scale LIMA never imagined: Olmo 3
		reports about 45B training tokens for its 7B Think SFT run <Cite id="olmo3" />. These studies
		differ in models, data and measures, so they do not give a general price for a skill. Side by
		side they say this: LIMA learned several response formats from a small curated set, and in Tülu
		3 using more of the SFT mix brought further gains on some tasks, especially math.
	</p>
	<table>
		<thead><tr><th>Recipe</th><th>SFT data</th><th>Notes</th></tr></thead>
		<tbody>
			<tr
				><td>InstructGPT <Cite id="instructgpt" /></td><td>~13k prompts</td><td
					>16 epochs; step 1 of SFT → reward model → PPO</td
				></tr
			>
			<tr
				><td>LIMA <Cite id="lima" /></td><td>1,000 examples</td><td
					>15 epochs on LLaMA-65B (checkpoint picked between epochs 5 and 10)</td
				></tr
			>
			<tr
				><td>Tülu 3 <Cite id="tulu3" /></td><td>large curated mix</td><td
					>2 epochs, LR 5e-6 (8B), sum loss; followed by DPO and RLVR</td
				></tr
			>
			<tr><td>SmolLM2 <Cite id="smollm2" /></td><td>SmolTalk</td><td>2 epochs</td></tr>
			<tr
				><td>SmolLM3 <Cite id="smollm3" /></td><td>1.8B tokens</td><td
					>4 epochs, BFD packing, then preference tuning and merging</td
				></tr
			>
			<tr
				><td>Olmo 3 Think 7B <Cite id="olmo3" /></td><td>~45B training tokens</td><td
					>2 epochs, packed 32K sequences</td
				></tr
			>
		</tbody>
	</table>

	<h2 id="what-changed-in-2025-2026">What changed in 2025–2026</h2>
	<ul>
		<li>
			<strong>Reasoning traces.</strong> SFT data now often includes long chain-of-thought,
			generated by a reasoning model and filtered. Qwen3, for example, rejection-samples it from its
			own earlier stage, and trains its smaller models by distillation from larger ones instead of
			running the full pipeline <Cite id="qwen3" />.
		</li>
		<li>
			<strong>Hybrid vs separate releases.</strong> Qwen3 puts thinking and non-thinking into one
			checkpoint. Olmo 3 ships separate Instruct and Think models <Cite id="olmo3" />.
		</li>
		<li>
			<strong>Chat data before SFT.</strong> Instruction-like data now appears in mid-training, and
			recipes disagree on the format. Olmo 3 holds the chat special tokens back until SFT (chapter
			1) <Cite id="olmo3" />, while SmolLM3 already used the ChatML template in its reasoning
			mid-training <Cite id="smollm3" />.
		</li>
		<li>
			<strong>Merging checkpoints.</strong> Olmo 3's final thinking SFT checkpoint is a weighted
			merge of two runs with different learning rates <Cite id="olmo3" />. SmolLM3 averages its
			preference-tuned checkpoints and mixes in 10% of a mid-training one to recover long-context
			performance <Cite id="smollm3" />. The merging chapter returns to this.
		</li>
	</ul>

	<h2 id="where-sft-stops">Where SFT stops</h2>
	<p>
		SFT teaches the model to <em>imitate</em> demonstrations, one token at a time. The loss rewards
		matching the demonstrated tokens, mistakes included. A demonstration alone gives no explicit
		ranking of two candidate answers, so nothing says <em>which one people would prefer</em>. It
		also inherits the limits of whoever wrote the demonstrations. The next stages fix this with
		comparisons (reward models and RLHF, DPO) and with rewards a program can check (RLVR).
		Fine-tuning also doesn't have to touch every weight: LoRA, next, trains a small low-rank update
		instead.
	</p>
</ChapterShell>

<style>
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
		display: block;
		overflow-x: auto;
	}
	th,
	td {
		text-align: left;
		padding: 6px 8px;
		border-bottom: 1px solid var(--line);
		vertical-align: top;
	}
</style>
