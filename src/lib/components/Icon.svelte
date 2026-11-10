<script>
	let { name, size = 24 } = $props();
	const P = {
		home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
		calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
		dumbbell: 'M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12',
		chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
		user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
		plus: 'M12 5v14M5 12h14',
		check: 'M5 12l5 5L20 7',
		left: 'M15 6l-6 6 6 6',
		right: 'M9 6l6 6-6 6',
		edit: 'M4 20h4L19 9l-4-4L4 16v4z',
		trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
		play: 'M7 5l12 7-12 7z',
		timer: 'M12 8v5l3 2M9 2h6M12 22a8 8 0 100-16 8 8 0 000 16z',
		copy: 'M8 8h12v12H8zM4 16V4h12',
		up: 'M6 15l6-6 6 6',
		down: 'M6 9l6 6 6-6',
		x: 'M6 6l12 12M18 6L6 18',
		bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2',
		bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0',
		trophy: 'M8 4h8v5a4 4 0 01-8 0zM8 6H4a4 4 0 004 4M16 6h4a4 4 0 01-4 4M12 13v4M8 21h8M9 17h6',
		list: 'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1'
	};
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	<path d={P[name] || ''} />
</svg>
