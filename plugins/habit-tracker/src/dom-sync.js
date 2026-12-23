const JOURNAL_PROPERTIES_SELECTOR = '.page-props-pills, .page-props-inline-button, .page-props-view-trigger, .tht-journal-trigger';

function containsJournalProperties(node) {
	return Boolean(
		node?.nodeType === 1 && (
			node.matches?.(JOURNAL_PROPERTIES_SELECTOR) ||
			node.querySelector?.(JOURNAL_PROPERTIES_SELECTOR)
		)
	);
}

/** Detect Journal property-bar DOM changes that can detach the Tracker trigger. */
export function shouldSyncTrackerForMutation(mutation) {
	const target = mutation?.target?.nodeType === 1 ? mutation.target : mutation?.target?.parentElement;
	if (target?.closest?.(JOURNAL_PROPERTIES_SELECTOR)) return true;
	for (const node of [...(mutation?.addedNodes || []), ...(mutation?.removedNodes || [])]) {
		if (containsJournalProperties(node)) return true;
	}
	return false;
}

/** Local Journal edits can rebuild the property bar without a useful child-list mutation. */
export function shouldSyncTrackerForRecordUpdate(record, isJournalRecord) {
	return typeof isJournalRecord === 'function' && isJournalRecord(record);
}
