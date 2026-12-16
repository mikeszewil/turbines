export default {
	async fetch(request) {

		let response = await fetch("https://turbineswimclub.swimtopia.com/calendar_events.ics", {
			method: "GET"
		});

		// As long as the original response body is returned and the Content-Encoding header is
		// preserved, the same encoded data will be returned without needing to be compressed again.
		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers: response.headers,
		});
	},
};