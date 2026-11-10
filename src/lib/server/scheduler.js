import { checkReminders } from './push.js';
import { maybeBackup } from './backup.js';

let started = false;

export function startScheduler() {
	if (started) return;
	started = true;
	const tick = async () => {
		try {
			await checkReminders();
		} catch (e) {
			console.error('[scheduler]', e);
		}
	};
	setInterval(tick, 60_000);
	setInterval(maybeBackup, 60 * 60_000);
	setTimeout(tick, 5_000);
	setTimeout(maybeBackup, 30_000);
}
