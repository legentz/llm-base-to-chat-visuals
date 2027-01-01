<script lang="ts">
	import { attempts, boxesNumber, checkers, solved } from '#lib/data/rlvr.js';

	const yes = (v: boolean) => (v ? 'yes' : 'no');
</script>

<div class="scroll">
	<table class="data-table">
		<thead>
			<tr>
				<th>Answer in the demo</th><th>Gives 408</th><th>Number in a box</th><th>Strict</th><th
					>Lax</th
				>
			</tr>
		</thead>
		<tbody>
			{#each attempts as a (a.id)}
				<tr>
					<td>{a.id}: {a.name.toLowerCase()}</td>
					<td>{yes(solved[a.id])}</td>
					<td>{yes(boxesNumber(a.text))}</td>
					<td>{checkers.strict(a.text)}</td>
					<td>{checkers.lax(a.text)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.scroll {
		overflow-x: auto;
	}
</style>
