// Static human-friendly cause lists for chat failures (browser-canceled, no model
// selected, connection trouble) fed to ErrorCard.
export function browserCanceledHints(): string[] {
  return [
    "The browser itself canceled this request (our Stop button was not involved).",
    "Chrome blocks requests to local network addresses by default: look for the popup asking to allow localhost/127.0.0.1 access and click Allow - if you missed it, click the shield/site-settings icon in the address bar and allow local network access.",
    "The page itself must be served over http://localhost:... (npm run dev or npm run preview) - opening dist/index.html as a file:// page also gets blocked.",
    "An extension (ad/tracker blocker) can also cancel requests to localhost.",
  ];
}

export function noModelHints(): string[] {
  return ["No model picked yet - connect to your LLM server first (see the address card or the toast)."];
}
