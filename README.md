# Scale-of-Everything

## Run Scale Lab

From the project folder, run `node scale-lab/serve.mjs` and open [Scale Lab](http://127.0.0.1:4173/). Run the tests with `node --test scale-lab/*.test.mjs`.

## Bondlight

The Atom assistant has built-in diagrams and reaction animations. With internet access it can also look up 2D structures in PubChem and pull short material descriptions from Wikipedia. Try “What’s inside seawater?”, “Show me a molecule of grass”, or “Give me some cool reactions with plants”.

For model-backed answers, set `BONDLIGHT_OPENAI_API_KEY` in the server environment before starting the local preview. `BONDLIGHT_OPENAI_MODEL` optionally overrides the default `gpt-5.4-mini`. The key belongs on the server. Keep it out of `scale-lab/dist` and Git. [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)

For the Vercel project, use `scale-lab` as the root directory and `dist` as the output directory. The optional model route is off on hosted builds by default. Enable it with a server-side key and `BONDLIGHT_ENABLE_HOSTED_MODEL=1` on a deployment where you control access and usage costs. [Vercel Node.js runtime](https://vercel.com/docs/functions/runtimes/node-js)
