# High score board

A Cloudflare Worker, `menai-bass-scores`. Without it the game works, and shows only the catches on your own phone.

1. In the Cloudflare dashboard: **Workers & Pages > Create > Import a repository**, and choose `misc`.
2. Name: `menai-bass-scores` (it has to be this). Production branch: `main`. Under the build settings, **Root directory**: `menai-bass/server`. No build command. Deploy command: `npx wrangler deploy`.
3. Deploy, then open `https://menai-bass-scores.benselby2a.workers.dev/`. It should say `"ok":true`.

It then deploys itself whenever `main` changes. To be able to take a name off the board, add a secret called `ADMIN` in the Worker's settings, then:
`curl -X DELETE "https://menai-bass-scores.benselby2a.workers.dev/scores?name=Someone" -H "Authorization: Bearer <the secret>"`

A determined cheat can still send a believable weight. Weights, names and dates that can't be right are refused.
